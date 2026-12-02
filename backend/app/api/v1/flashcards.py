from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models import User
from app.services.flashcards_service import flashcards_service

router = APIRouter(prefix="/flashcards", tags=["flashcards"])


class FlashcardCreateRequest(BaseModel):
    question: str = Field(..., min_length=1)
    answer: str = Field(..., min_length=1)
    category: str = Field(default="General", max_length=100)
    difficulty: str = Field(default="Medium", max_length=30)


class FlashcardUpdateRequest(BaseModel):
    question: str | None = Field(default=None, min_length=1)
    answer: str | None = Field(default=None, min_length=1)
    category: str | None = Field(default=None, max_length=100)
    difficulty: str | None = Field(default=None, max_length=30)


class FlashcardGenerateRequest(BaseModel):
    source_text: str = Field(..., min_length=10)
    topic: str = Field(default="General", max_length=100)
    count: int = Field(default=5, ge=1, le=20)


class FlashcardResponse(BaseModel):
    id: int
    question: str
    answer: str
    category: str
    difficulty: str
    source_type: str
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}


class FlashcardListResponse(BaseModel):
    flashcards: list[FlashcardResponse]
    total: int


@router.post("", response_model=FlashcardResponse, status_code=status.HTTP_201_CREATED)
def create_flashcard(
    payload: FlashcardCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FlashcardResponse:
    card = flashcards_service.create_flashcard(
        db,
        user=current_user,
        question=payload.question,
        answer=payload.answer,
        category=payload.category,
        difficulty=payload.difficulty,
        source_type="manual",
    )
    return FlashcardResponse(
        id=card.id,
        question=card.question,
        answer=card.answer,
        category=card.category,
        difficulty=card.difficulty,
        source_type=card.source_type,
        created_at=card.created_at.isoformat(),
        updated_at=card.updated_at.isoformat(),
    )


@router.get("", response_model=FlashcardListResponse)
def list_flashcards(
    category: str | None = Query(None),
    difficulty: str | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FlashcardListResponse:
    cards = flashcards_service.list_flashcards(
        db, user=current_user, category=category, difficulty=difficulty
    )
    items = [
        FlashcardResponse(
            id=c.id,
            question=c.question,
            answer=c.answer,
            category=c.category,
            difficulty=c.difficulty,
            source_type=c.source_type,
            created_at=c.created_at.isoformat(),
            updated_at=c.updated_at.isoformat(),
        )
        for c in cards
    ]
    return FlashcardListResponse(flashcards=items, total=len(items))


@router.post("/generate", response_model=FlashcardListResponse)
def generate_flashcards(
    payload: FlashcardGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FlashcardListResponse:
    cards = flashcards_service.generate_flashcards(
        db,
        user=current_user,
        source_text=payload.source_text,
        topic=payload.topic,
        count=payload.count,
    )
    items = [
        FlashcardResponse(
            id=c.id,
            question=c.question,
            answer=c.answer,
            category=c.category,
            difficulty=c.difficulty,
            source_type=c.source_type,
            created_at=c.created_at.isoformat(),
            updated_at=c.updated_at.isoformat(),
        )
        for c in cards
    ]
    return FlashcardListResponse(flashcards=items, total=len(items))


@router.get("/{card_id}", response_model=FlashcardResponse)
def get_flashcard(
    card_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FlashcardResponse:
    card = flashcards_service.get_flashcard(db, user=current_user, card_id=card_id)
    if not card:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Flashcard not found")
    return FlashcardResponse(
        id=card.id,
        question=card.question,
        answer=card.answer,
        category=card.category,
        difficulty=card.difficulty,
        source_type=card.source_type,
        created_at=card.created_at.isoformat(),
        updated_at=card.updated_at.isoformat(),
    )


@router.patch("/{card_id}", response_model=FlashcardResponse)
def update_flashcard(
    card_id: int,
    payload: FlashcardUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FlashcardResponse:
    card = flashcards_service.update_flashcard(
        db,
        user=current_user,
        card_id=card_id,
        question=payload.question,
        answer=payload.answer,
        category=payload.category,
        difficulty=payload.difficulty,
    )
    if not card:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Flashcard not found")
    return FlashcardResponse(
        id=card.id,
        question=card.question,
        answer=card.answer,
        category=card.category,
        difficulty=card.difficulty,
        source_type=card.source_type,
        created_at=card.created_at.isoformat(),
        updated_at=card.updated_at.isoformat(),
    )


@router.delete("/{card_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_flashcard(
    card_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    deleted = flashcards_service.delete_flashcard(db, user=current_user, card_id=card_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Flashcard not found")
