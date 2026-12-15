from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

TicketStatus = Literal["open", "in_progress", "resolved", "closed"]
Priority = Literal["low", "medium", "high"]
Category = Literal["general", "billing", "account", "orders", "technical"]


class TicketCreate(BaseModel):
    subject: str = Field(min_length=4, max_length=200)
    description: str = Field(min_length=10, max_length=5000)


class MessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=5000)


class MessageOut(BaseModel):
    id: int
    sender_role: Literal["customer", "agent", "ai", "system"]
    sender_name: str
    content: str
    created_at: datetime


class RatingCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=1000)


class RatingOut(BaseModel):
    rating: int
    comment: str | None = None
    created_at: datetime


class TicketSummary(BaseModel):
    id: int
    reference: str
    subject: str
    category: str
    priority: str
    status: str
    sentiment: str
    created_at: datetime
    updated_at: datetime
    resolved_at: datetime | None = None
    message_count: int = 0
    rating: int | None = None
    assigned_agent_name: str | None = None
    customer_name: str | None = None


class TicketDetail(TicketSummary):
    description: str
    messages: list[MessageOut] = []


class StatusUpdate(BaseModel):
    status: TicketStatus


class TicketStats(BaseModel):
    total: int
    open: int
    in_progress: int
    resolved: int
    average_rating: float | None = None
    ratings_count: int = 0
