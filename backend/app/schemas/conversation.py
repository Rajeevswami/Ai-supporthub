from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.ticket import MessageOut, TicketSummary


class ConversationCreate(BaseModel):
    first_message: str | None = Field(default=None, max_length=3000)


class ChatMessageIn(BaseModel):
    content: str = Field(min_length=1, max_length=3000)


class SourceRef(BaseModel):
    id: int
    title: str


class ConversationSummary(BaseModel):
    id: int
    reference: str
    title: str
    created_at: datetime
    updated_at: datetime
    message_count: int = 0
    last_message: str | None = None
    escalated_ticket_id: int | None = None


class ConversationDetail(ConversationSummary):
    messages: list[MessageOut] = []


class ChatReply(BaseModel):
    message: MessageOut
    answer: str
    sources: list[SourceRef] = []
    confidence: str = "low"
    used_llm: bool = False
    escalate_suggested: bool = False
    conversation: ConversationSummary


class EscalateResponse(BaseModel):
    ticket: TicketSummary
    message: MessageOut
