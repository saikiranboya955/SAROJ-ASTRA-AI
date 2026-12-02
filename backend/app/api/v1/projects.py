import json
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models import Conversation, Note, User
from app.models.document import Document
from app.models.project import Project

router = APIRouter(prefix="/projects", tags=["projects"])


class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = None
    color: str | None = "purple"
    icon: str | None = "folder"


class ProjectUpdateRequest(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=255)
    description: str | None = None
    color: str | None = None
    icon: str | None = None


class AttachItemRequest(BaseModel):
    item_type: str = Field(..., pattern="^(conversation|document|note)$")
    item_id: int


class ProjectResponse(BaseModel):
    id: int
    name: str
    description: str | None = None
    color: str | None = "purple"
    icon: str | None = "folder"
    conversation_count: int = 0
    document_count: int = 0
    note_count: int = 0
    created_at: str
    updated_at: str


class ProjectDetailResponse(ProjectResponse):
    conversations: list[dict[str, Any]] = []
    documents: list[dict[str, Any]] = []
    notes: list[dict[str, Any]] = []


def _format_project(p: Project) -> dict[str, Any]:
    meta = p.parsed_metadata
    conv_ids = meta.get("conversation_ids", [])
    doc_ids = meta.get("document_ids", [])
    note_ids = meta.get("note_ids", [])
    return {
        "id": p.id,
        "name": p.name,
        "description": p.description,
        "color": p.color or "purple",
        "icon": p.icon or "folder",
        "conversation_count": len(conv_ids),
        "document_count": len(doc_ids),
        "note_count": len(note_ids),
        "created_at": p.created_at.isoformat() if p.created_at else "",
        "updated_at": p.updated_at.isoformat() if p.updated_at else "",
    }


@router.get("", response_model=dict[str, Any])
def list_projects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, Any]:
    projects = (
        db.query(Project)
        .filter(Project.user_id == current_user.id)
        .order_by(Project.updated_at.desc())
        .all()
    )
    return {
        "projects": [_format_project(p) for p in projects],
        "total": len(projects),
    }


@router.post("", response_model=dict[str, Any], status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, Any]:
    project = Project(
        user_id=current_user.id,
        name=payload.name.strip(),
        description=payload.description.strip() if payload.description else None,
        color=payload.color or "purple",
        icon=payload.icon or "folder",
        metadata_json=json.dumps({"conversation_ids": [], "document_ids": [], "note_ids": []}),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _format_project(project)


@router.get("/{project_id}", response_model=dict[str, Any])
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, Any]:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    meta = project.parsed_metadata
    conv_ids = meta.get("conversation_ids", [])
    doc_ids = meta.get("document_ids", [])
    note_ids = meta.get("note_ids", [])

    attached_convs = []
    if conv_ids:
        convs = db.query(Conversation).filter(Conversation.id.in_(conv_ids), Conversation.user_id == current_user.id).all()
        attached_convs = [{"id": c.id, "title": c.title, "updated_at": c.updated_at.isoformat() if c.updated_at else ""} for c in convs]

    attached_docs = []
    if doc_ids:
        docs = db.query(Document).filter(Document.id.in_(doc_ids), Document.user_id == current_user.id).all()
        attached_docs = [{"id": d.id, "filename": d.filename, "file_type": d.file_type, "filesize": d.filesize} for d in docs]

    attached_notes = []
    if note_ids:
        notes = db.query(Note).filter(Note.id.in_(note_ids), Note.user_id == current_user.id).all()
        attached_notes = [{"id": n.id, "title": n.title, "category": n.category} for n in notes]

    res = _format_project(project)
    res["conversations"] = attached_convs
    res["documents"] = attached_docs
    res["notes"] = attached_notes
    return res


@router.patch("/{project_id}", response_model=dict[str, Any])
def update_project(
    project_id: int,
    payload: ProjectUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, Any]:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    if payload.name is not None:
        project.name = payload.name.strip()
    if payload.description is not None:
        project.description = payload.description.strip() if payload.description else None
    if payload.color is not None:
        project.color = payload.color
    if payload.icon is not None:
        project.icon = payload.icon

    db.commit()
    db.refresh(project)
    return _format_project(project)


@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, str]:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    db.delete(project)
    db.commit()
    return {"message": "Project deleted successfully"}


@router.post("/{project_id}/attach", response_model=dict[str, Any])
def attach_item(
    project_id: int,
    payload: AttachItemRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, Any]:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    meta = project.parsed_metadata
    key = f"{payload.item_type}_ids"
    current_list: list[int] = meta.get(key, [])

    if payload.item_id not in current_list:
        current_list.append(payload.item_id)
        meta[key] = current_list
        project.metadata_json = json.dumps(meta)
        db.commit()
        db.refresh(project)

    return _format_project(project)


@router.post("/{project_id}/detach", response_model=dict[str, Any])
def detach_item(
    project_id: int,
    payload: AttachItemRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, Any]:
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    meta = project.parsed_metadata
    key = f"{payload.item_type}_ids"
    current_list: list[int] = meta.get(key, [])

    if payload.item_id in current_list:
        current_list.remove(payload.item_id)
        meta[key] = current_list
        project.metadata_json = json.dumps(meta)
        db.commit()
        db.refresh(project)

    return _format_project(project)
