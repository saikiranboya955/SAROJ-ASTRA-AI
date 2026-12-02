from sqlalchemy.orm import Session

from app.models import User
from app.models.note import Note


class NotesService:
    """User-isolated service for managing persistent notes."""

    def create_note(
        self,
        db: Session,
        *,
        user: User,
        title: str = "Untitled Note",
        content: str = "",
        category: str = "General",
        tags_json: str | None = None,
        is_pinned: bool = False,
    ) -> Note:
        note = Note(
            user_id=user.id,
            title=title.strip() or "Untitled Note",
            content=content,
            category=category.strip() or "General",
            tags_json=tags_json,
            is_pinned=is_pinned,
        )
        db.add(note)
        db.commit()
        db.refresh(note)
        return note

    def list_notes(self, db: Session, *, user: User, category: str | None = None) -> list[Note]:
        query = db.query(Note).filter(Note.user_id == user.id)
        if category and category.lower() != "all":
            query = query.filter(Note.category.ilike(category))
        return query.order_by(Note.is_pinned.desc(), Note.updated_at.desc()).all()

    def get_note(self, db: Session, *, user: User, note_id: int) -> Note | None:
        return (
            db.query(Note)
            .filter(Note.id == note_id, Note.user_id == user.id)
            .first()
        )

    def update_note(
        self,
        db: Session,
        *,
        user: User,
        note_id: int,
        title: str | None = None,
        content: str | None = None,
        category: str | None = None,
        tags_json: str | None = None,
        is_pinned: bool | None = None,
    ) -> Note | None:
        note = self.get_note(db, user=user, note_id=note_id)
        if not note:
            return None

        if title is not None:
            note.title = title.strip() or "Untitled Note"
        if content is not None:
            note.content = content
        if category is not None:
            note.category = category.strip() or "General"
        if tags_json is not None:
            note.tags_json = tags_json
        if is_pinned is not None:
            note.is_pinned = is_pinned

        db.commit()
        db.refresh(note)
        return note

    def delete_note(self, db: Session, *, user: User, note_id: int) -> bool:
        note = self.get_note(db, user=user, note_id=note_id)
        if not note:
            return False
        db.delete(note)
        db.commit()
        return True


notes_service = NotesService()
