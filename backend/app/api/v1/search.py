from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models import Conversation, Message, User
from app.models.document import Document
from app.models.memory import UserMemory
from app.models.note import Note
from app.models.prompt_template import PromptTemplate

router = APIRouter(prefix="/search", tags=["search"])


class SearchResultItem(BaseModel):
    id: str
    type: str  # conversation | document | memory | note | prompt | tool
    title: str
    snippet: str
    target_id: str | int


class GlobalSearchResponse(BaseModel):
    query: str
    results: list[SearchResultItem]
    total: int


@router.get("", response_model=GlobalSearchResponse)
def search_global(
    q: str = Query("", min_length=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> GlobalSearchResponse:
    clean_query = q.strip().lower()
    if not clean_query:
        return GlobalSearchResponse(query=q, results=[], total=0)

    results: list[SearchResultItem] = []

    # 1. Search Conversations
    conversations = (
        db.query(Conversation)
        .filter(Conversation.user_id == current_user.id, Conversation.archived_at.is_(None))
        .all()
    )
    for c in conversations:
        title = (c.title or "").lower()
        if clean_query in title:
            results.append(
                SearchResultItem(
                    id=f"conv-{c.id}",
                    type="conversation",
                    title=c.title or "Conversation",
                    snippet="Conversation topic",
                    target_id=c.id,
                )
            )

    # 2. Search Messages
    messages = (
        db.query(Message, Conversation)
        .join(Conversation, Message.conversation_id == Conversation.id)
        .filter(Conversation.user_id == current_user.id, Conversation.archived_at.is_(None))
        .all()
    )
    for msg, conv in messages:
        msg_content = msg.content or ""
        if clean_query in msg_content.lower():
            snippet_text = msg_content[:80] + ("..." if len(msg_content) > 80 else "")
            results.append(
                SearchResultItem(
                    id=f"msg-{msg.id}",
                    type="conversation",
                    title=conv.title or "Conversation",
                    snippet=f"{msg.role.capitalize()}: {snippet_text}",
                    target_id=conv.id,
                )
            )
            if len(results) >= 15:
                break

    # 3. Search Documents
    documents = db.query(Document).filter(Document.user_id == current_user.id).all()
    for doc in documents:
        doc_filename = (doc.filename or "").lower()
        doc_text = (doc.content_text or "").lower()
        if clean_query in doc_filename or clean_query in doc_text:
            results.append(
                SearchResultItem(
                    id=f"doc-{doc.id}",
                    type="document",
                    title=doc.filename or "Document",
                    snippet=f"{(doc.file_type or 'DOC').upper()} Document • {((doc.filesize or 0) / 1024):.1f} KB",
                    target_id=doc.id,
                )
            )

    # 4. Search Memories
    memories = db.query(UserMemory).filter(UserMemory.user_id == current_user.id).all()
    for mem in memories:
        mem_key = (mem.key or "").lower()
        mem_val = (mem.value or "").lower()
        if clean_query in mem_key or clean_query in mem_val:
            results.append(
                SearchResultItem(
                    id=f"mem-{mem.id}",
                    type="memory",
                    title=f"Memory: {mem.key}",
                    snippet=(mem.value or "")[:80],
                    target_id=mem.id,
                )
            )

    # 5. Search Notes
    notes = db.query(Note).filter(Note.user_id == current_user.id).all()
    for n in notes:
        n_title = (n.title or "").lower()
        n_content = (n.content or "").lower()
        n_cat = (n.category or "").lower()
        if clean_query in n_title or clean_query in n_content or clean_query in n_cat:
            snippet_text = (n.content or "")[:80] + ("..." if len(n.content or "") > 80 else "")
            results.append(
                SearchResultItem(
                    id=f"note-{n.id}",
                    type="note",
                    title=f"Note: {n.title}",
                    snippet=f"[{n.category}] {snippet_text}",
                    target_id=n.id,
                )
            )

    # 6. Search Prompts
    prompts = db.query(PromptTemplate).filter(PromptTemplate.user_id == current_user.id).all()
    for p in prompts:
        p_title = (p.title or "").lower()
        p_text = (p.prompt_text or "").lower()
        p_cat = (p.category or "").lower()
        if clean_query in p_title or clean_query in p_text or clean_query in p_cat:
            snippet_text = (p.prompt_text or "")[:80] + ("..." if len(p.prompt_text or "") > 80 else "")
            results.append(
                SearchResultItem(
                    id=f"prompt-{p.id}",
                    type="prompt",
                    title=f"Prompt: {p.title}",
                    snippet=f"[{p.category}] {snippet_text}",
                    target_id=p.id,
                )
            )

    return GlobalSearchResponse(query=q, results=results[:25], total=len(results))
