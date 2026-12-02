from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models import User
from app.schemas.chat import (
    ChatResponse,
    ConversationCreate,
    ConversationListResponse,
    ConversationResponse,
    ConversationUpdate,
    MessageCreate,
    MessageListResponse,
    MessageResponse,
)
from app.services.chat_service import chat_service

router = APIRouter(prefix="/conversations", tags=["conversations"])


@router.post("", response_model=ConversationResponse, status_code=status.HTTP_201_CREATED)
def create_conversation(
    payload: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationResponse:
    conversation = chat_service.create_conversation(db, user=current_user, title=payload.title)
    return ConversationResponse.from_conversation(conversation)


@router.get("", response_model=ConversationListResponse)
def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationListResponse:
    conversations = chat_service.list_conversations(db, user=current_user)
    items = [ConversationResponse.from_conversation(c) for c in conversations]
    return ConversationListResponse(conversations=items, total=len(items))


@router.get("/{conversation_id}", response_model=ConversationResponse)
def get_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationResponse:
    conversation = chat_service.get_conversation(db, user=current_user, conversation_id=conversation_id)
    if not conversation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    return ConversationResponse.from_conversation(conversation)


@router.patch("/{conversation_id}", response_model=ConversationResponse)
def update_conversation(
    conversation_id: int,
    payload: ConversationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationResponse:
    conversation = chat_service.update_conversation(
        db, user=current_user, conversation_id=conversation_id, title=payload.title
    )
    if not conversation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    return ConversationResponse.from_conversation(conversation)


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    deleted = chat_service.delete_conversation(db, user=current_user, conversation_id=conversation_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")


@router.get("/{conversation_id}/messages", response_model=MessageListResponse)
def list_messages(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MessageListResponse:
    messages = chat_service.list_messages(db, user=current_user, conversation_id=conversation_id)
    if messages is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    items = [MessageResponse.from_message(m) for m in messages]
    return MessageListResponse(messages=items, total=len(items))


@router.post("/{conversation_id}/messages", response_model=ChatResponse)
def send_message(
    conversation_id: int,
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatResponse:
    result = chat_service.send_message(
        db,
        user=current_user,
        conversation_id=conversation_id,
        content=payload.content,
        use_web_search=payload.use_web_search,
        use_memory=payload.use_memory,
        use_rag=payload.use_rag,
        preferred_model=payload.preferred_model,
    )
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    return ChatResponse(
        user_message=MessageResponse.from_message(result["user_message"]),
        assistant_message=(
            MessageResponse.from_message(result["assistant_message"]) if result["assistant_message"] else None
        ),
        ai_status=result["ai_status"],
        ai_message=result["ai_message"],
    )


@router.post("/{conversation_id}/messages/stream")
def send_message_stream(
    conversation_id: int,
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Real-time SSE token stream for progressive response rendering."""
    stream_gen = chat_service.send_message_stream(
        db,
        user=current_user,
        conversation_id=conversation_id,
        content=payload.content,
        use_web_search=payload.use_web_search,
        use_memory=payload.use_memory,
        use_rag=payload.use_rag,
        preferred_model=payload.preferred_model,
    )
    return StreamingResponse(stream_gen, media_type="text/event-stream")
