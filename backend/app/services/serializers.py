"""Turn ORM objects into API payloads (keeps route handlers readable)."""

from app.models.ticket import Conversation, Message, Ticket


def message_out(message: Message) -> dict:
    return {
        "id": message.id,
        "sender_role": message.sender_role,
        "sender_name": message.sender_name,
        "content": message.content,
        "created_at": message.created_at,
    }


def ticket_summary(ticket: Ticket, customer_name: str | None = None, agent_name: str | None = None) -> dict:
    return {
        "id": ticket.id,
        "reference": ticket.reference,
        "subject": ticket.subject,
        "category": ticket.category,
        "priority": ticket.priority,
        "status": ticket.status,
        "sentiment": ticket.sentiment,
        "created_at": ticket.created_at,
        "updated_at": ticket.updated_at,
        "resolved_at": ticket.resolved_at,
        "message_count": len(ticket.messages),
        "rating": ticket.rating.rating if ticket.rating else None,
        "assigned_agent_name": agent_name,
        "customer_name": customer_name,
    }


def ticket_detail(ticket: Ticket, customer_name: str | None = None, agent_name: str | None = None) -> dict:
    data = ticket_summary(ticket, customer_name=customer_name, agent_name=agent_name)
    data["description"] = ticket.description
    data["messages"] = [message_out(m) for m in ticket.messages]
    return data


def conversation_summary(conversation: Conversation) -> dict:
    last = conversation.messages[-1].content if conversation.messages else None
    return {
        "id": conversation.id,
        "reference": conversation.reference,
        "title": conversation.title,
        "created_at": conversation.created_at,
        "updated_at": conversation.updated_at,
        "message_count": len(conversation.messages),
        "last_message": (last[:120] + "…") if last and len(last) > 120 else last,
        "escalated_ticket_id": conversation.escalated_ticket_id,
    }


def conversation_detail(conversation: Conversation) -> dict:
    data = conversation_summary(conversation)
    data["messages"] = [message_out(m) for m in conversation.messages]
    return data
