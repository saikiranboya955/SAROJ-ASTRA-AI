from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models import User
from app.services.memory_service import memory_service

router = APIRouter(prefix="/memory", tags=["memory"])


class MemoryCreateRequest(BaseModel):
    key: str = Field(..., min_length=1, max_length=255)
    value: str = Field(..., min_length=1)


class MemoryResponse(BaseModel):
    id: int
    key: str
    value: str
    created_at: str

    model_config = {"from_attributes": True}


class MemoryListResponse(BaseModel):
    memories: list[MemoryResponse]
    total: int


@router.post("", response_model=MemoryResponse, status_code=status.HTTP_201_CREATED)
def create_memory(
    payload: MemoryCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MemoryResponse:
    mem = memory_service.add_memory(db, user=current_user, key=payload.key, value=payload.value)
    return MemoryResponse(
        id=mem.id,
        key=mem.key,
        value=mem.value,
        created_at=mem.created_at.isoformat(),
    )


@router.get("", response_model=MemoryListResponse)
def list_memories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MemoryListResponse:
    mems = memory_service.list_memories(db, user=current_user)
    items = [
        MemoryResponse(
            id=m.id,
            key=m.key,
            value=m.value,
            created_at=m.created_at.isoformat(),
        )
        for m in mems
    ]
    return MemoryListResponse(memories=items, total=len(items))


@router.delete("/{memory_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_memory(
    memory_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    deleted = memory_service.delete_memory(db, user=current_user, memory_id=memory_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Memory item not found")
