"""Seeds demo accounts, a starter knowledge base, and sample tickets.

Everything here is idempotent: restarting the server never duplicates data.
"""

from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.knowledge import KnowledgeDocument
from app.models.ticket import Conversation, Message, Ticket, TicketRating
from app.models.user import User

DEMO_PASSWORD = "Password@123"

DEMO_USERS = [
    ("Aarav Admin", "admin@supporthub.dev", "admin"),
    ("Priya Agent", "agent@supporthub.dev", "agent"),
    ("Rahul Customer", "customer@supporthub.dev", "customer"),
]

# ---------------------------------------------------------------- knowledge ---

KNOWLEDGE_BASE = [
    {
        "title": "How to reset your password",
        "category": "account",
        "tags": "password,reset,forgot,login,account,access",
        "content": (
            "Open the login page and click 'Forgot password'. Enter the email address on your "
            "account and we'll send a reset link within 2 minutes. The link expires after 30 "
            "minutes; if it expires, request a new one. If the email doesn't arrive, check your "
            "spam folder and confirm the address is the one you registered with. Passwords must "
            "be at least 8 characters. After 5 failed attempts the account locks for 15 minutes "
            "for security."
        ),
    },
    {
        "title": "Refund policy and timelines",
        "category": "billing",
        "tags": "refund,return,money,payment,billing,cancel,charged",
        "content": (
            "You can request a refund within 30 days of purchase if the service hasn't been used. "
            "Approved refunds are returned to the original payment method in 5–7 business days "
            "(10 days for international cards). To start a refund, reply to your invoice email or "
            "raise a Billing ticket with the order ID. Subscription renewals are refundable within "
            "48 hours of the charge. Processing fees are non-refundable."
        ),
    },
    {
        "title": "Why was I charged twice?",
        "category": "billing",
        "tags": "charged,twice,double,duplicate,payment,pending,billing",
        "content": (
            "A duplicate charge is usually a pending authorisation, not a real payment. When a "
            "payment fails and is retried, banks often show both attempts as pending. Pending "
            "authorisations drop off automatically within 3–5 business days and no money leaves "
            "your account. If both charges have actually settled, send us the invoice IDs and we "
            "refund the duplicate immediately."
        ),
    },
    {
        "title": "Track your order and delivery times",
        "category": "orders",
        "tags": "order,delivery,shipping,tracking,courier,late,delayed,package",
        "content": (
            "Every order confirmation email contains a tracking link. Standard delivery takes 3–5 "
            "business days, express takes 1–2. If tracking hasn't updated in 48 hours, the parcel is "
            "usually still in transit between hubs. If the estimated delivery date has passed by more "
            "than 2 days, we treat it as a lost parcel: choose a free replacement or a full refund."
        ),
    },
    {
        "title": "Cancel or change an order",
        "category": "orders",
        "tags": "cancel,change,address,order,modify,shipping",
        "content": (
            "Orders can be cancelled or edited free of charge until they are marked 'Packed'. After "
            "that, the parcel has left the warehouse and you should refuse delivery or start a return "
            "once it arrives. To change a delivery address, update it in the order page before the "
            "Packed status appears."
        ),
    },
    {
        "title": "App keeps crashing or won't load",
        "category": "technical",
        "tags": "app,crash,error,loading,stuck,technical,bug,not working,blank",
        "content": (
            "First, force-close the app and reopen it. If it still crashes, update to the latest "
            "version, then clear the cache (Settings → Apps → SupportHub → Storage → Clear cache). "
            "A blank white screen is almost always a cache issue. If the problem continues, try the "
            "web version at app.supporthub.dev and tell us your device model, OS version and app "
            "version so we can reproduce it."
        ),
    },
    {
        "title": "Payment methods we accept",
        "category": "billing",
        "tags": "payment,card,upi,netbanking,invoice,gst,billing,methods",
        "content": (
            "We accept Visa, Mastercard, American Express, UPI, and net banking. Invoices are "
            "generated automatically and emailed after each successful payment. Business customers "
            "can add a GSTIN in Billing → Company details to get GST invoices. We never store full "
            "card numbers; payments are handled by our PCI-DSS compliant provider."
        ),
    },
    {
        "title": "Change your email address on the account",
        "category": "account",
        "tags": "email,change,account,profile,verify,update",
        "content": (
            "Go to Profile → Account settings → Email and enter the new address. We send a "
            "verification link to the new email; the change only takes effect once you click it. "
            "Both old and new addresses receive a security notification. If you no longer have "
            "access to the old email, contact support to verify your identity first."
        ),
    },
    {
        "title": "Two-factor authentication and locked accounts",
        "category": "account",
        "tags": "2fa,two factor,otp,locked,login,security,access",
        "content": (
            "Enable 2FA in Profile → Security. We support authenticator apps and email OTP. If you "
            "lose your authenticator, use one of the 10 backup codes you saved when enabling 2FA. "
            "Accounts lock after 5 failed logins for 15 minutes. Support cannot bypass 2FA — identity "
            "verification with a government ID is required to reset it."
        ),
    },
    {
        "title": "Contacting a human agent",
        "category": "general",
        "tags": "human,agent,talk,support,contact,escalate,person",
        "content": (
            "You can reach a human agent any time from the AI chat by clicking 'Talk to a human'. "
            "That creates a ticket with the full chat transcript so you never repeat yourself. "
            "Agents reply within 2 hours on business days (9am–7pm IST) and within 12 hours "
            "otherwise. Urgent issues like account lockouts or duplicate charges are prioritised."
        ),
    },
]

# ---------------------------------------------------------------- demo data ---

DEMO_TICKETS = [
    {
        "subject": "Refund not received after 8 days",
        "description": (
            "I was told my refund would arrive in 5-7 business days but it has been 8 days and "
            "nothing is showing on my card. This is really frustrating, please help."
        ),
        "category": "billing",
        "priority": "high",
        "sentiment": "negative",
        "status": "resolved",
        "rating": (4, "Refund came through the next day after this ticket. Thanks for the quick follow-up."),
        "thread": [
            ("customer", "Rahul Customer", "I was told my refund would arrive in 5-7 business days but it has been 8 days and nothing is showing on my card."),
            ("agent", "Priya Agent", "Hi Rahul, sorry about the wait. I can see the refund was approved on the 3rd and released by our payment provider. It should reflect within one more business day."),
            ("customer", "Rahul Customer", "Ah, it just showed up. Thank you!"),
            ("agent", "Priya Agent", "Glad it's sorted. I'll close this ticket — reply here if anything else comes up."),
        ],
    },
    {
        "subject": "App crashes on the orders screen",
        "description": (
            "Whenever I open the orders tab the app closes itself. I'm on Android 14. "
            "It started after the last update."
        ),
        "category": "technical",
        "priority": "medium",
        "sentiment": "neutral",
        "status": "in_progress",
        "rating": None,
        "thread": [
            ("customer", "Rahul Customer", "Whenever I open the orders tab the app closes itself. Android 14, started after the last update."),
            ("agent", "Priya Agent", "Thanks for the details — I've reproduced this on Android 14 and raised it with the mobile team. A fix is planned for the next release this week."),
        ],
    },
    {
        "subject": "Need an invoice with my GSTIN",
        "description": (
            "Could you send me a GST invoice for my last payment? I need it for company "
            "reimbursement."
        ),
        "category": "billing",
        "priority": "low",
        "sentiment": "neutral",
        "status": "open",
        "rating": None,
        "thread": [
            ("customer", "Rahul Customer", "Could you send me a GST invoice for my last payment? I need it for reimbursement."),
        ],
    },
]


def seed_demo_users(db: Session) -> list[str]:
    created: list[str] = []
    for full_name, email, role in DEMO_USERS:
        exists = db.scalar(select(User).where(func.lower(User.email) == email))
        if exists:
            continue
        db.add(
            User(
                full_name=full_name,
                email=email,
                hashed_password=hash_password(DEMO_PASSWORD),
                role=role,
            )
        )
        created.append(email)

    if created:
        db.commit()
    return created


def seed_knowledge_base(db: Session) -> int:
    """Insert the starter articles once."""
    existing = db.scalar(select(func.count()).select_from(KnowledgeDocument)) or 0
    if existing:
        return 0

    for article in KNOWLEDGE_BASE:
        db.add(
            KnowledgeDocument(
                title=article["title"],
                content=article["content"],
                category=article["category"],
                tags=article["tags"],
                is_published=True,
            )
        )
    db.commit()
    return len(KNOWLEDGE_BASE)


def seed_demo_tickets(db: Session) -> int:
    """Give the demo customer some history so the panel isn't empty."""
    existing = db.scalar(select(func.count()).select_from(Ticket)) or 0
    if existing:
        return 0

    customer = db.scalar(select(User).where(User.email == "customer@supporthub.dev"))
    agent = db.scalar(select(User).where(User.email == "agent@supporthub.dev"))
    if not customer or not agent:
        return 0

    now = datetime.now(timezone.utc)

    for index, spec in enumerate(DEMO_TICKETS):
        created_at = now - timedelta(days=6 - index * 2, hours=3)
        ticket = Ticket(
            customer_id=customer.id,
            assigned_agent_id=agent.id if spec["status"] != "open" else None,
            subject=spec["subject"],
            description=spec["description"],
            category=spec["category"],
            priority=spec["priority"],
            sentiment=spec["sentiment"],
            status=spec["status"],
            created_at=created_at,
            updated_at=created_at + timedelta(hours=2),
            resolved_at=(created_at + timedelta(hours=2)) if spec["status"] == "resolved" else None,
        )
        db.add(ticket)
        db.flush()

        for offset, (role, name, content) in enumerate(spec["thread"]):
            db.add(
                Message(
                    ticket_id=ticket.id,
                    sender_role=role,
                    sender_id=customer.id if role == "customer" else agent.id,
                    sender_name=name,
                    content=content,
                    created_at=created_at + timedelta(minutes=20 * offset),
                )
            )

        if spec["rating"]:
            stars, comment = spec["rating"]
            db.add(
                TicketRating(
                    ticket_id=ticket.id,
                    customer_id=customer.id,
                    rating=stars,
                    comment=comment,
                    created_at=created_at + timedelta(hours=3),
                )
            )

    # A sample AI conversation in the history
    conversation = Conversation(
        customer_id=customer.id,
        title="Where is my order?",
        created_at=now - timedelta(days=2),
        updated_at=now - timedelta(days=2),
    )
    db.add(conversation)
    db.flush()
    db.add_all(
        [
            Message(
                conversation_id=conversation.id,
                sender_role="customer",
                sender_id=customer.id,
                sender_name=customer.full_name,
                content="Where is my order? It was supposed to arrive on Monday.",
                created_at=now - timedelta(days=2, minutes=-1),
            ),
            Message(
                conversation_id=conversation.id,
                sender_role="ai",
                sender_name="SupportHub AI",
                content=(
                    "**Track your order and delivery times**\n\nEvery order confirmation email "
                    "contains a tracking link. Standard delivery takes 3–5 business days, express "
                    "takes 1–2. If tracking hasn't updated in 48 hours, the parcel is usually still "
                    "in transit between hubs."
                ),
                created_at=now - timedelta(days=2),
            ),
        ]
    )

    db.commit()
    return len(DEMO_TICKETS)


def seed_all(db: Session) -> dict:
    users = seed_demo_users(db)
    articles = seed_knowledge_base(db)
    tickets = seed_demo_tickets(db)
    return {"users": users, "articles": articles, "tickets": tickets}
