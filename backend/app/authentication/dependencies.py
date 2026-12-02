from fastapi import Cookie, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.authentication.jwt import ACCESS_TOKEN_COOKIE, decode_access_token
from app.database.database import get_db
from app.models import User

http_bearer = HTTPBearer(auto_error=False)


def get_token_from_request(
    access_token: str | None = Cookie(default=None, alias=ACCESS_TOKEN_COOKIE),
    auth_credentials: HTTPAuthorizationCredentials | None = Depends(http_bearer),
) -> str | None:
    if access_token:
        return access_token
    if auth_credentials and auth_credentials.credentials:
        return auth_credentials.credentials
    return None


def get_current_user(
    db: Session = Depends(get_db),
    token: str | None = Depends(get_token_from_request),
) -> User:
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

    user = db.get(User, int(payload["sub"]))
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is inactive")

    return user


def get_current_user_optional(
    db: Session = Depends(get_db),
    token: str | None = Depends(get_token_from_request),
) -> User | None:
    if not token:
        return None
    try:
        return get_current_user(db=db, token=token)
    except HTTPException:
        return None
