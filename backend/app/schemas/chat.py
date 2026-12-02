from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class ConversationCreate(BaseModel):
    title: str = Field(default="New conversation", max_length=255)


class ConversationUpdate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)


class ConversationResponse(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime
    archived_at: datetime | None = None

    @classmethod
    def from_conversation(cls, conversation):
        if isinstance(conversation, dict):
            return cls(
                id=conversation["id"],
                title=conversation["title"],
                created_at=conversation["created_at"],
                updated_at=conversation["updated_at"],
                archived_at=conversation.get("archived_at"),
            )
        return cls(
            id=conversation.id,
            title=conversation.title,
            created_at=conversation.created_at,
            updated_at=conversation.updated_at,
            archived_at=conversation.archived_at,
        )


class ConversationListResponse(BaseModel):
    conversations: list[ConversationResponse]
    total: int


class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=32000)
    use_web_search: bool = False
    use_memory: bool = False
    use_rag: bool = False
    preferred_model: str | None = None

    @field_validator("content")
    @classmethod
    def strip_content(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Message content cannot be empty")
        return stripped


class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    role: str
    content: str
    metadata: dict | None = None
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_message(cls, message):
        if isinstance(message, dict):
            return cls(
                id=message["id"],
                conversation_id=message["conversation_id"],
                role=message["role"],
                content=message["content"],
                metadata=message.get("metadata"),
                created_at=message["created_at"],
                updated_at=message["updated_at"],
            )
        return cls(
            id=message.id,
            conversation_id=message.conversation_id,
            role=message.role,
            content=message.content,
            metadata=message.parsed_metadata if hasattr(message, 'parsed_metadata') else None,
            created_at=message.created_at,
            updated_at=message.updated_at,
        )


class MessageListResponse(BaseModel):
    messages: list[MessageResponse]
    total: int


class ChatResponse(BaseModel):
    user_message: MessageResponse
    assistant_message: MessageResponse | None = None
    ai_status: str
    ai_message: str | None = None
