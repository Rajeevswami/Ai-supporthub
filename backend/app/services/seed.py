"""Creates demo accounts on first run so the login page is usable immediately."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import User

DEMO_PASSWORD = "Password@123"

DEMO_USERS = [
    ("Aarav Admin", "admin@supporthub.dev", "admin"),
    ("Priya Agent", "agent@supporthub.dev", "agent"),
    ("Rahul Customer", "customer@supporthub.dev", "customer"),
]


def seed_demo_users(db: Session) -> list[str]:
    """Insert demo accounts that don't exist yet. Returns the emails created."""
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
