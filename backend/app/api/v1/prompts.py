from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models import User
from app.services.prompt_service import prompt_service

router = APIRouter(prefix="/prompts", tags=["prompts"])


class PromptCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    prompt_text: str = Field(..., min_length=1)
    description: str | None = Field(default=None, max_length=500)
    category: str = Field(default="General", max_length=100)
    is_favorite: bool = False


class PromptUpdateRequest(BaseModel):
    title: str | None = Field(default=None, max_length=255)
    prompt_text: str | None = None
    description: str | None = Field(default=None, max_length=500)
    category: str | None = Field(default=None, max_length=100)
    is_favorite: bool | None = None


class PromptResponse(BaseModel):
    id: int
    title: str
    description: str | None = None
    prompt_text: str
    category: str
    is_favorite: bool
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}


class PromptListResponse(BaseModel):
    prompts: list[PromptResponse]
    total: int


@router.post("", response_model=PromptResponse, status_code=status.HTTP_201_CREATED)
def create_prompt(
    payload: PromptCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PromptResponse:
    template = prompt_service.create_prompt(
        db,
        user=current_user,
        title=payload.title,
        prompt_text=payload.prompt_text,
        description=payload.description,
        category=payload.category,
        is_favorite=payload.is_favorite,
    )
    return PromptResponse(
        id=template.id,
        title=template.title,
        description=template.description,
        prompt_text=template.prompt_text,
        category=template.category,
        is_favorite=template.is_favorite,
        created_at=template.created_at.isoformat(),
        updated_at=template.updated_at.isoformat(),
    )


@router.get("", response_model=PromptListResponse)
def list_prompts(
    category: str | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PromptListResponse:
    prompts = prompt_service.list_prompts(db, user=current_user, category=category)
    items = [
        PromptResponse(
            id=p.id,
            title=p.title,
            description=p.description,
            prompt_text=p.prompt_text,
            category=p.category,
            is_favorite=p.is_favorite,
            created_at=p.created_at.isoformat(),
            updated_at=p.updated_at.isoformat(),
        )
        for p in prompts
    ]
    return PromptListResponse(prompts=items, total=len(items))


@router.get("/{prompt_id}", response_model=PromptResponse)
def get_prompt(
    prompt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PromptResponse:
    template = prompt_service.get_prompt(db, user=current_user, prompt_id=prompt_id)
    if not template:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt not found")
    return PromptResponse(
        id=template.id,
        title=template.title,
        description=template.description,
        prompt_text=template.prompt_text,
        category=template.category,
        is_favorite=template.is_favorite,
        created_at=template.created_at.isoformat(),
        updated_at=template.updated_at.isoformat(),
    )


@router.patch("/{prompt_id}", response_model=PromptResponse)
def update_prompt(
    prompt_id: int,
    payload: PromptUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PromptResponse:
    template = prompt_service.update_prompt(
        db,
        user=current_user,
        prompt_id=prompt_id,
        title=payload.title,
        description=payload.description,
        prompt_text=payload.prompt_text,
        category=payload.category,
        is_favorite=payload.is_favorite,
    )
    if not template:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt not found")
    return PromptResponse(
        id=template.id,
        title=template.title,
        description=template.description,
        prompt_text=template.prompt_text,
        category=template.category,
        is_favorite=template.is_favorite,
        created_at=template.created_at.isoformat(),
        updated_at=template.updated_at.isoformat(),
    )


@router.delete("/{prompt_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_prompt(
    prompt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    deleted = prompt_service.delete_prompt(db, user=current_user, prompt_id=prompt_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt not found")
