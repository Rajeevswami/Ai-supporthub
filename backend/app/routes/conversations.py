from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai import assistant
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.ticket import Conversation, Message, Ticket
from app.models.user import User
from app.schemas.conversation import (
    ChatMessageIn,
    ChatReply,
    ConversationCreate,
    ConversationDetail,
    ConversationSummary,
    EscalateResponse,
)
from app.services.serializers import (
    conversation_detail,
    conversation_summary,
    message_out,
    ticket_summary,
)

router = APIRouter(prefix="/conversations", tags=["AI Assistant"])


def _get_conversation_or_404(db: Session, conversation_id: int, user: User) -> Conversation:
    conversation = db.get(Conversation, conversation_id)
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    if user.role == "customer" and conversation.customer_id != user.id:
        raise HTTPException(status_code=403, detail="You don't have access to this conversation.")
    return conversation


def _ai_reply(db: Session, conversation: Conversation, user: User, content: str) -> ChatReply:
    """Store the customer message, generate an AI answer, store that too."""
    content = content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="Message can't be empty.")

    # 1. Customer message
    db.add(
        Message(
            conversation_id=conversation.id,
            sender_role="customer",
            sender_id=user.id,
            sender_name=user.full_name,
            content=content,
        )
    )

    # 2. First message becomes the conversation title
    if conversation.title == "New conversation":
        conversation.title = content[:60] + ("…" if len(content) > 60 else "")

    # 3. Generate the answer from the knowledge base (or local LLM)
    history = [
        {"sender_role": m.sender_role, "content": m.content} for m in conversation.messages
    ]
    result = assistant.answer(db, content, history=history)

    ai_message = Message(
        conversation_id=conversation.id,
        sender_role="ai",
        sender_name="SupportHub AI",
        content=result["answer"],
    )
    db.add(ai_message)

    conversation.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(ai_message)
    db.refresh(conversation)

    return {
        "message": message_out(ai_message),
        "answer": result["answer"],
        "sources": result["sources"],
        "confidence": result["confidence"],
        "used_llm": result["used_llm"],
        "escalate_suggested": result["escalate_suggested"],
        "conversation": conversation_summary(conversation),
    }


# ----------------------------------------------------------------- create ---

@router.post("", response_model=ChatReply, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=ChatReply, status_code=status.HTTP_201_CREATED, include_in_schema=False)
def start_conversation(
    payload: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start an AI chat. Sending a first message immediately gets an answer."""
    conversation = Conversation(customer_id=current_user.id, title="New conversation")
    db.add(conversation)
    db.commit()
    db.refresh(conversation)

    if payload.first_message:
        return _ai_reply(db, conversation, current_user, payload.first_message)

    greeting = Message(
        conversation_id=conversation.id,
        sender_role="ai",
        sender_name="SupportHub AI",
        content=(
            "Hi! 👋 I'm the SupportHub AI assistant. Ask me about orders, billing, "
            "account access or technical issues — I answer from our knowledge base. "
            "If I can't help, I'll hand you to a human agent."
        ),
    )
    db.add(greeting)
    db.commit()
    db.refresh(greeting)
    db.refresh(conversation)

    return {
        "message": message_out(greeting),
        "answer": greeting.content,
        "sources": [],
        "confidence": "high",
        "used_llm": False,
        "escalate_suggested": False,
        "conversation": conversation_summary(conversation),
    }


# ------------------------------------------------------------------- list ---

@router.get("", response_model=list[ConversationSummary])
@router.get("/", response_model=list[ConversationSummary], include_in_schema=False)
def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Chat history, newest first."""
    query = select(Conversation).order_by(Conversation.updated_at.desc())
    if current_user.role == "customer":
        query = query.where(Conversation.customer_id == current_user.id)
    return [conversation_summary(c) for c in db.scalars(query).all()]


# ----------------------------------------------------------------- detail ---

@router.get("/{conversation_id}", response_model=ConversationDetail)
def get_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conversation = _get_conversation_or_404(db, conversation_id, current_user)
    return conversation_detail(conversation)


# --------------------------------------------------------------- messages ---

@router.post("/{conversation_id}/messages", response_model=ChatReply)
def send_message(
    conversation_id: int,
    payload: ChatMessageIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conversation = _get_conversation_or_404(db, conversation_id, current_user)
    if conversation.escalated_ticket_id:
        raise HTTPException(
            status_code=400,
            detail="This conversation was handed to a human agent. Please continue in the ticket.",
        )
    return _ai_reply(db, conversation, current_user, payload.content)


# --------------------------------------------------------------- escalate ---

@router.post("/{conversation_id}/escalate", response_model=EscalateResponse, status_code=status.HTTP_201_CREATED)
def escalate(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Human handover: turn the conversation into a ticket with an AI summary."""
    conversation = _get_conversation_or_404(db, conversation_id, current_user)
    if conversation.escalated_ticket_id:
        raise HTTPException(status_code=400, detail="This conversation has already been escalated.")

    history = [
        {"sender_role": m.sender_role, "content": m.content} for m in conversation.messages
    ]
    customer_messages = [m["content"] for m in history if m["sender_role"] == "customer"]
    if not customer_messages:
        raise HTTPException(status_code=400, detail="Send a message before asking for a human agent.")

    combined = " ".join(customer_messages)
    analysis = assistant.analyze(combined)
    summary = assistant.summarize_conversation(history)

    ticket = Ticket(
        customer_id=conversation.customer_id,
        subject=(conversation.title or "Escalated chat")[:200],
        description=(
            f"Escalated from AI chat {conversation.reference}.\n\n{summary}"
        ),
        category=analysis["category"],
        priority=analysis["priority"],
        sentiment=analysis["sentiment"],
        status="open",
    )
    db.add(ticket)
    db.flush()

    # Copy the transcript into the ticket so the agent has full context
    db.add(
        Message(
            ticket_id=ticket.id,
            sender_role="customer",
            sender_id=current_user.id,
            sender_name=current_user.full_name,
            content=customer_messages[0][:2000],
        )
    )
    system_message = Message(
        ticket_id=ticket.id,
        sender_role="system",
        sender_name="AI handover",
        content=(
            f"Handed over from AI chat {conversation.reference}.\n\n{summary}"
        ),
    )
    db.add(system_message)

    conversation.escalated_ticket_id = ticket.id
    db.commit()
    db.refresh(ticket)
    db.refresh(system_message)

    return {
        "ticket": ticket_summary(ticket, customer_name=current_user.full_name),
        "message": message_out(system_message),
    }


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conversation = _get_conversation_or_404(db, conversation_id, current_user)
    db.delete(conversation)
    db.commit()
    return None
