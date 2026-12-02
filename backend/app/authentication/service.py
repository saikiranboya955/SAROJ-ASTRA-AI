import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

from app.authentication.password import hash_password, verify_password
from app.core.config import get_settings
from app.models import User
from app.models.password_reset import PasswordResetToken


def _utcnow() -> datetime:
    """Return a naive UTC timestamp for the existing SQLite-compatible schema."""
    return datetime.now(UTC).replace(tzinfo=None)


class AuthService:
    def register_user(self, db: Session, *, name: str, email: str, password: str) -> User:
        existing = db.query(User).filter(User.email == email.lower()).first()
        if existing:
            raise ValueError("Email already registered")

        user = User(
            name=name,
            email=email.lower(),
            password_hash=hash_password(password),
            provider="email",
            is_verified=False,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def authenticate_user(self, db: Session, *, email: str, password: str) -> User | None:
        user = db.query(User).filter(User.email == email.lower()).first()
        if not user or not user.password_hash:
            return None
        if not verify_password(password, user.password_hash):
            return None
        return user

    def get_or_create_google_user(self, db: Session, *, google_id: str, email: str, name: str) -> User:
        user = db.query(User).filter(User.google_id == google_id).first()
        if user:
            return user

        existing_email = db.query(User).filter(User.email == email.lower()).first()
        if existing_email:
            existing_email.google_id = google_id
            existing_email.provider = "google"
            existing_email.is_verified = True
            db.commit()
            db.refresh(existing_email)
            return existing_email

        user = User(
            name=name,
            email=email.lower(),
            google_id=google_id,
            provider="google",
            is_verified=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def get_or_create_github_user(self, db: Session, *, github_id: str, email: str, name: str) -> User:
        user = db.query(User).filter(User.github_id == github_id).first()
        if user:
            return user

        existing_email = db.query(User).filter(User.email == email.lower()).first()
        if existing_email:
            existing_email.github_id = github_id
            existing_email.provider = "github"
            existing_email.is_verified = True
            db.commit()
            db.refresh(existing_email)
            return existing_email

        user = User(
            name=name,
            email=email.lower(),
            github_id=github_id,
            provider="github",
            is_verified=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def create_password_reset_token(self, db: Session, *, user: User) -> str:
        raw_token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
        now = _utcnow()

        # A fresh request supersedes any older unused link for this account.
        db.query(PasswordResetToken).filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at.is_(None),
        ).update({PasswordResetToken.used_at: now}, synchronize_session=False)

        reset_token = PasswordResetToken(
            user_id=user.id,
            token_hash=token_hash,
            expires_at=now + timedelta(minutes=get_settings().password_reset_token_expire_minutes),
        )
        db.add(reset_token)
        db.commit()
        return raw_token

    def reset_password_with_token(self, db: Session, *, raw_token: str, new_password: str) -> bool:
        token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
        now = _utcnow()
        reset_token = (
            db.query(PasswordResetToken)
            .filter(
                PasswordResetToken.token_hash == token_hash,
                PasswordResetToken.used_at.is_(None),
                PasswordResetToken.expires_at > now,
            )
            .first()
        )

        if not reset_token:
            return False

        user = db.query(User).filter(User.id == reset_token.user_id).first()
        # Google-only accounts intentionally have no local password and cannot
        # be converted into password accounts through a reset link.
        if not user or not user.password_hash:
            return False

        user.password_hash = hash_password(new_password)
        # Invalidate the consumed token and any other still-active token for
        # this user in the same transaction.
        db.query(PasswordResetToken).filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at.is_(None),
        ).update({PasswordResetToken.used_at: now}, synchronize_session=False)
        db.commit()
        return True

    def invalidate_password_reset_token(self, db: Session, *, raw_token: str) -> None:
        token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
        db.query(PasswordResetToken).filter(
            PasswordResetToken.token_hash == token_hash,
            PasswordResetToken.used_at.is_(None),
        ).update({PasswordResetToken.used_at: _utcnow()}, synchronize_session=False)
        db.commit()


auth_service = AuthService()
