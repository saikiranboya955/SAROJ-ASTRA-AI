from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models import User
from app.services.notes_service import notes_service

router = APIRouter(prefix="/notes", tags=["notes"])


class NoteCreateRequest(BaseModel):
    title: str = Field(default="Untitled Note", max_length=255)
    content: str = Field(default="")
    category: str = Field(default="General", max_length=100)
    tags_json: str | None = None
    is_pinned: bool = False


class NoteUpdateRequest(BaseModel):
    title: str | None = Field(default=None, max_length=255)
    content: str | None = None
    category: str | None = Field(default=None, max_length=100)
    tags_json: str | None = None
    is_pinned: bool | None = None


class NoteResponse(BaseModel):
    id: int
    title: str
    content: str
    category: str
    tags_json: str | None = None
    is_pinned: bool
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}


class NoteListResponse(BaseModel):
    notes: list[NoteResponse]
    total: int


@router.post("", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
def create_note(
    payload: NoteCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> NoteResponse:
    note = notes_service.create_note(
        db,
        user=current_user,
        title=payload.title,
        content=payload.content,
        category=payload.category,
        tags_json=payload.tags_json,
        is_pinned=payload.is_pinned,
    )
    return NoteResponse(
        id=note.id,
        title=note.title,
        content=note.content,
        category=note.category,
        tags_json=note.tags_json,
        is_pinned=note.is_pinned,
        created_at=note.created_at.isoformat(),
        updated_at=note.updated_at.isoformat(),
    )


@router.get("", response_model=NoteListResponse)
def list_notes(
    category: str | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> NoteListResponse:
    notes = notes_service.list_notes(db, user=current_user, category=category)
    items = [
        NoteResponse(
            id=n.id,
            title=n.title,
            content=n.content,
            category=n.category,
            tags_json=n.tags_json,
            is_pinned=n.is_pinned,
            created_at=n.created_at.isoformat(),
            updated_at=n.updated_at.isoformat(),
        )
        for n in notes
    ]
    return NoteListResponse(notes=items, total=len(items))


@router.get("/{note_id}", response_model=NoteResponse)
def get_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> NoteResponse:
    note = notes_service.get_note(db, user=current_user, note_id=note_id)
    if not note:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")
    return NoteResponse(
        id=note.id,
        title=note.title,
        content=note.content,
        category=note.category,
        tags_json=note.tags_json,
        is_pinned=note.is_pinned,
        created_at=note.created_at.isoformat(),
        updated_at=note.updated_at.isoformat(),
    )


@router.patch("/{note_id}", response_model=NoteResponse)
def update_note(
    note_id: int,
    payload: NoteUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> NoteResponse:
    note = notes_service.update_note(
        db,
        user=current_user,
        note_id=note_id,
        title=payload.title,
        content=payload.content,
        category=payload.category,
        tags_json=payload.tags_json,
        is_pinned=payload.is_pinned,
    )
    if not note:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")
    return NoteResponse(
        id=note.id,
        title=note.title,
        content=note.content,
        category=note.category,
        tags_json=note.tags_json,
        is_pinned=note.is_pinned,
        created_at=note.created_at.isoformat(),
        updated_at=note.updated_at.isoformat(),
    )


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    deleted = notes_service.delete_note(db, user=current_user, note_id=note_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")
