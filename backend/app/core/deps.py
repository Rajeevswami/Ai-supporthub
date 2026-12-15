import logging

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_token_detailed
from app.models.user import User

logger = logging.getLogger("supporthub.auth")

bearer_scheme = HTTPBearer(auto_error=False)


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Resolve the logged-in user from the Bearer token.

    Each failure mode logs a distinct line and returns a distinct message, so a
    "login is broken" report can be traced to its actual cause:

      no header      -> the browser never sent a token (blocked storage, stale tab)
      invalid token  -> signed with a different SECRET_KEY (e.g. env changed)
      expired token  -> session simply ran out
      unknown user   -> token is older than the database it points at
    """
    path = f"{request.method} {request.url.path}"

    if credentials is None or not credentials.credentials:
        logger.warning(
            "AUTH FAILED (no token sent) %s — client sent no Authorization header", path
        )
        raise _unauthorized("Not signed in. Please sign in again.")

    payload, reason = decode_token_detailed(credentials.credentials)

    if payload is None:
        logger.warning("AUTH FAILED (%s token) %s", reason, path)
        if reason == "expired":
            raise _unauthorized("Your session expired. Please sign in again.")
        raise _unauthorized("Invalid session. Please sign in again.")

    subject = payload.get("sub")
    try:
        user_id = int(subject)
    except (TypeError, ValueError):
        logger.warning("AUTH FAILED (bad subject %r) %s", subject, path)
        raise _unauthorized("Invalid session. Please sign in again.")

    user = db.get(User, user_id)
    if user is None:
        logger.warning("AUTH FAILED (unknown user id=%s) %s", user_id, path)
        raise _unauthorized(
            "Your account is no longer available. Please sign in again or create a new account."
        )

    if not user.is_active:
        logger.warning("AUTH FAILED (deactivated user id=%s) %s", user_id, path)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Contact an administrator.",
        )

    return user


def require_roles(*roles: str):
    """Dependency factory for role-based access control."""

    def _checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"This action requires one of these roles: {', '.join(roles)}",
            )
        return user

    return _checker


require_admin = require_roles("admin")
require_staff = require_roles("admin", "agent")
