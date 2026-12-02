from sqlalchemy.orm import Session

from app.models import User
from app.models.memory import UserMemory


class MemoryService:
    """User-scoped persistent memory service."""

    def add_memory(self, db: Session, *, user: User, key: str, value: str) -> UserMemory:
        existing = (
            db.query(UserMemory)
            .filter(UserMemory.user_id == user.id, UserMemory.key == key.strip())
            .first()
        )
        if existing:
            existing.value = value.strip()
            db.commit()
            db.refresh(existing)
            return existing

        mem = UserMemory(user_id=user.id, key=key.strip(), value=value.strip())
        db.add(mem)
        db.commit()
        db.refresh(mem)
        return mem

    def list_memories(self, db: Session, *, user: User) -> list[UserMemory]:
        return (
            db.query(UserMemory)
            .filter(UserMemory.user_id == user.id)
            .order_by(UserMemory.updated_at.desc())
            .all()
        )

    def delete_memory(self, db: Session, *, user: User, memory_id: int) -> bool:
        mem = (
            db.query(UserMemory)
            .filter(UserMemory.id == memory_id, UserMemory.user_id == user.id)
            .first()
        )
        if not mem:
            return False
        db.delete(mem)
        db.commit()
        return True

    def format_memory_context(self, db: Session, *, user: User) -> str:
        mems = self.list_memories(db, user=user)
        if not mems:
            return ""

        context = "\n=== USER PERSISTENT PREFERENCES & MEMORY ===\n"
        for m in mems:
            context += f"- {m.key}: {m.value}\n"
        return context


memory_service = MemoryService()
