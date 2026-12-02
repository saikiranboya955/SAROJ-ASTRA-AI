import asyncio
import json
import queue
import threading
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import SessionLocal, get_db
from app.models import User
from app.models.document import Document, DocumentChunk
from app.services.rag_service import rag_service

router = APIRouter(prefix="/documents", tags=["documents"])


class DocumentResponse(BaseModel):
    id: int
    filename: str
    file_type: str
    filesize: int
    chunk_count: int = 0
    char_count: int = 0
    page_count: int = 1
    processing_status: str = "indexed"
    extraction_status: str = "completed"
    processing_error: str | None = None
    embedding_model: str | None = None
    created_at: str

    model_config = {"from_attributes": True}


class DocumentListResponse(BaseModel):
    documents: list[DocumentResponse]
    total: int


class DocumentAskRequest(BaseModel):
    question: str = Field(..., min_length=1)


class DocumentAskResponse(BaseModel):
    document_id: int
    filename: str
    question: str
    answer: str
    total_pages: int | None = None
    retrieved_pages: list[int] | None = None


class DocumentSummarizeResponse(BaseModel):
    document_id: int
    filename: str
    file_type: str
    filesize: int
    summary: str


def _serialize_doc(db: Session, doc: Document) -> DocumentResponse:
    chunk_cnt = db.query(DocumentChunk).filter(DocumentChunk.document_id == doc.id).count()
    page_cnt = rag_service.get_document_page_count(db, doc)
    return DocumentResponse(
        id=doc.id,
        filename=doc.filename,
        file_type=doc.file_type,
        filesize=doc.filesize,
        chunk_count=chunk_cnt,
        char_count=len(doc.content_text) if doc.content_text else 0,
        page_count=page_cnt,
        processing_status=doc.processing_status or "indexed",
        extraction_status=doc.extraction_status or "completed",
        processing_error=doc.processing_error,
        embedding_model=doc.embedding_model,
        created_at=doc.created_at.isoformat(),
    )


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentResponse:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename missing")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty")

    try:
        doc = rag_service.ingest_document(
            db, user=current_user, filename=file.filename, raw_bytes=raw_bytes
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to ingest document: {exc}")

    return _serialize_doc(db, doc)


@router.post("/upload-stream")
async def upload_document_stream(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename missing")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty")

    filename = file.filename
    progress_queue: queue.Queue[dict | None] = queue.Queue()
    progress_queue.put({"stage": "uploading", "progress": 8, "current_page": 0, "total_pages": 0, "message": "Uploading document..."})

    def _on_progress(stage: str, current_page: int, total_pages: int, message: str) -> None:
        pct = 15
        if stage == "extracting":
            pct = 18
        elif stage == "processing_pages":
            pct = 20 + int((current_page / max(1, total_pages)) * 45)
        elif stage == "chunking":
            pct = 72
        elif stage == "embedding":
            pct = 86
        elif stage == "ready":
            pct = 100
        progress_queue.put(
            {
                "stage": stage,
                "progress": pct,
                "current_page": current_page,
                "total_pages": total_pages,
                "message": message,
            }
        )

    user_id = current_user.id

    def _run_ingest() -> None:
        thread_db = SessionLocal()
        try:
            thread_user = thread_db.query(User).filter(User.id == user_id).first()
            if not thread_user:
                raise ValueError("Authenticated user not found.")
            doc = rag_service.ingest_document(
                thread_db,
                user=thread_user,
                filename=filename,
                raw_bytes=raw_bytes,
                progress_callback=_on_progress,
            )
            serialized = _serialize_doc(thread_db, doc).model_dump()
            progress_queue.put(
                {
                    "stage": "ready",
                    "progress": 100,
                    "current_page": serialized["page_count"],
                    "total_pages": serialized["page_count"],
                    "message": "Document ready",
                    "document": serialized,
                }
            )
        except Exception as exc:
            progress_queue.put({"stage": "error", "progress": 0, "message": str(exc)})
        finally:
            thread_db.close()
            progress_queue.put(None)

    threading.Thread(target=_run_ingest, daemon=True).start()

    async def _event_generator():
        while True:
            try:
                item = progress_queue.get_nowait()
            except queue.Empty:
                await asyncio.sleep(0.04)
                continue
            if item is None:
                break
            yield json.dumps(item) + "\n"

    return StreamingResponse(_event_generator(), media_type="application/x-ndjson")


@router.get("", response_model=DocumentListResponse)
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentListResponse:
    docs = (
        db.query(Document)
        .filter(Document.user_id == current_user.id)
        .order_by(Document.created_at.desc())
        .all()
    )
    items = [_serialize_doc(db, d) for d in docs]
    return DocumentListResponse(documents=items, total=len(items))


@router.post("/{document_id}/ask", response_model=DocumentAskResponse)
def ask_document(
    document_id: int,
    payload: DocumentAskRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentAskResponse:
    try:
        res = rag_service.ask_document(db, user=current_user, document_id=document_id, question=payload.question)
        return DocumentAskResponse(**res)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to query document: {exc}")


@router.post("/{document_id}/summarize", response_model=DocumentSummarizeResponse)
def summarize_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentSummarizeResponse:
    try:
        res = rag_service.summarize_document(db, user=current_user, document_id=document_id)
        return DocumentSummarizeResponse(**res)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to summarize document: {exc}")


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    db.delete(doc)
    db.commit()
