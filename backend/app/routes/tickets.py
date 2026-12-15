from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.ai import assistant
from app.core.database import get_db
from app.core.deps import get_current_user, require_staff
from app.models.ticket import Message, Ticket, TicketRating
from app.models.user import User
from app.schemas.ticket import (
    MessageCreate,
    MessageOut,
    RatingCreate,
    RatingOut,
    StatusUpdate,
    TicketCreate,
    TicketDetail,
    TicketStats,
    TicketSummary,
)
from app.services.serializers import message_out, ticket_detail, ticket_summary

router = APIRouter(prefix="/tickets", tags=["Tickets"])


def _display_name(db: Session, user_id: int | None) -> str | None:
    if not user_id:
        return None
    user = db.get(User, user_id)
    return user.full_name if user else None


def _get_ticket_or_404(db: Session, ticket_id: int) -> Ticket:
    ticket = db.get(Ticket, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found.")
    return ticket


def _authorize(ticket: Ticket, user: User) -> None:
    """Customers may only touch their own tickets; staff may touch any."""
    if user.role in ("agent", "admin"):
        return
    if ticket.customer_id != user.id:
        raise HTTPException(status_code=403, detail="You don't have access to this ticket.")


def _detail_payload(db: Session, ticket: Ticket) -> dict:
    return ticket_detail(
        ticket,
        customer_name=_display_name(db, ticket.customer_id),
        agent_name=_display_name(db, ticket.assigned_agent_id),
    )


# ------------------------------------------------------------------ stats ---

@router.get("/stats/summary", response_model=TicketStats)
def ticket_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Counters for the customer dashboard header."""
    query = select(Ticket)
    if current_user.role == "customer":
        query = query.where(Ticket.customer_id == current_user.id)
    tickets = db.scalars(query).all()

    ratings = [t.rating.rating for t in tickets if t.rating]
    return {
        "total": len(tickets),
        "open": sum(1 for t in tickets if t.status == "open"),
        "in_progress": sum(1 for t in tickets if t.status == "in_progress"),
        "resolved": sum(1 for t in tickets if t.status in ("resolved", "closed")),
        "average_rating": round(sum(ratings) / len(ratings), 2) if ratings else None,
        "ratings_count": len(ratings),
    }


# ----------------------------------------------------------------- create ---

@router.post("", response_model=TicketDetail, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=TicketDetail, status_code=status.HTTP_201_CREATED, include_in_schema=False)
def create_ticket(
    payload: TicketCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a ticket. Category, priority and sentiment are filled by the AI."""
    analysis = assistant.analyze(f"{payload.subject}. {payload.description}")

    ticket = Ticket(
        customer_id=current_user.id,
        subject=payload.subject.strip(),
        description=payload.description.strip(),
        category=analysis["category"],
        priority=analysis["priority"],
        sentiment=analysis["sentiment"],
        status="open",
    )
    db.add(ticket)
    db.flush()  # so we have an id for the reference

    db.add(
        Message(
            ticket_id=ticket.id,
            sender_role="customer",
            sender_id=current_user.id,
            sender_name=current_user.full_name,
            content=payload.description.strip(),
        )
    )
    db.add(
        Message(
            ticket_id=ticket.id,
            sender_role="system",
            sender_name="AI triage",
            content=(
                f"Ticket created. Category: {analysis['category']} · "
                f"Priority: {analysis['priority']} · "
                f"Customer sentiment: {analysis['sentiment']}."
            ),
        )
    )

    db.commit()
    db.refresh(ticket)
    return _detail_payload(db, ticket)


# ------------------------------------------------------------------- list ---

@router.get("", response_model=list[TicketSummary])
@router.get("/", response_model=list[TicketSummary], include_in_schema=False)
def list_tickets(
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """The customer's own tickets, or every ticket for agents/admins."""
    query = select(Ticket).order_by(Ticket.updated_at.desc())
    if current_user.role == "customer":
        query = query.where(Ticket.customer_id == current_user.id)
    if status_filter:
        query = query.where(Ticket.status == status_filter)

    tickets = db.scalars(query).all()
    return [
        ticket_summary(
            t,
            customer_name=_display_name(db, t.customer_id),
            agent_name=_display_name(db, t.assigned_agent_id),
        )
        for t in tickets
    ]


# ----------------------------------------------------------------- detail ---

@router.get("/{ticket_id}", response_model=TicketDetail)
def get_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = _get_ticket_or_404(db, ticket_id)
    _authorize(ticket, current_user)
    return _detail_payload(db, ticket)


# --------------------------------------------------------------- messages ---

@router.post("/{ticket_id}/messages", response_model=MessageOut, status_code=status.HTTP_201_CREATED)
def add_message(
    ticket_id: int,
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Post a reply into the ticket thread."""
    ticket = _get_ticket_or_404(db, ticket_id)
    _authorize(ticket, current_user)

    if ticket.status == "closed":
        raise HTTPException(status_code=400, detail="This ticket is closed. Please create a new one.")

    sender_role = "customer" if current_user.role == "customer" else "agent"
    message = Message(
        ticket_id=ticket.id,
        sender_role=sender_role,
        sender_id=current_user.id,
        sender_name=current_user.full_name,
        content=payload.content.strip(),
    )
    db.add(message)

    # A staff reply moves the ticket forward and assigns it to them
    if sender_role == "agent":
        if ticket.status == "open":
            ticket.status = "in_progress"
        if ticket.assigned_agent_id is None:
            ticket.assigned_agent_id = current_user.id
    ticket.updated_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(message)
    return message_out(message)


# ----------------------------------------------------------------- status ---

@router.patch("/{ticket_id}/status", response_model=TicketDetail)
def update_status(
    ticket_id: int,
    payload: StatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Agents and admins move a ticket through its lifecycle."""
    ticket = _get_ticket_or_404(db, ticket_id)

    ticket.status = payload.status
    if payload.status in ("resolved", "closed"):
        ticket.resolved_at = datetime.now(timezone.utc)
    else:
        ticket.resolved_at = None

    if ticket.assigned_agent_id is None:
        ticket.assigned_agent_id = current_user.id

    db.add(
        Message(
            ticket_id=ticket.id,
            sender_role="system",
            sender_name="System",
            content=f"{current_user.full_name} marked this ticket as {payload.status.replace('_', ' ')}.",
        )
    )
    db.commit()
    db.refresh(ticket)
    return _detail_payload(db, ticket)


# ---------------------------------------------------------------- ratings ---

@router.post("/{ticket_id}/rating", response_model=RatingOut)
def rate_ticket(
    ticket_id: int,
    payload: RatingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Leave (or update) a 1–5 rating once the ticket is resolved."""
    ticket = _get_ticket_or_404(db, ticket_id)

    if ticket.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only rate your own tickets.")
    if not ticket.is_resolved:
        raise HTTPException(
            status_code=400,
            detail="You can rate this ticket once it has been resolved.",
        )

    existing = db.scalar(select(TicketRating).where(TicketRating.ticket_id == ticket.id))
    if existing:
        existing.rating = payload.rating
        existing.comment = payload.comment
        rating = existing
    else:
        rating = TicketRating(
            ticket_id=ticket.id,
            customer_id=current_user.id,
            rating=payload.rating,
            comment=payload.comment,
        )
        db.add(rating)

    db.commit()
    db.refresh(rating)
    return {"rating": rating.rating, "comment": rating.comment, "created_at": rating.created_at}


@router.get("/{ticket_id}/rating", response_model=RatingOut | None)
def get_rating(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = _get_ticket_or_404(db, ticket_id)
    _authorize(ticket, current_user)
    rating = db.scalar(select(TicketRating).where(TicketRating.ticket_id == ticket.id))
    if not rating:
        return None
    return {"rating": rating.rating, "comment": rating.comment, "created_at": rating.created_at}


@router.delete("/{ticket_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Customers can withdraw a ticket that hasn't been worked on yet."""
    ticket = _get_ticket_or_404(db, ticket_id)
    if ticket.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only delete your own tickets.")
    if ticket.status not in ("open",):
        raise HTTPException(status_code=400, detail="Only open tickets can be deleted.")

    db.delete(ticket)
    db.commit()
    return None
