import json
from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.base import Base


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String(255), nullable=False)
    file_type = Column(String(50), nullable=False)
    content_type = Column(String(255), nullable=True)
    filesize = Column(Integer, nullable=False, default=0)
    content_text = Column(Text, nullable=False)
    processing_status = Column(String(50), nullable=False, default="indexed")
    extraction_status = Column(String(50), nullable=False, default="completed")
    processing_error = Column(Text, nullable=True)
    chunk_count = Column(Integer, nullable=False, default=0)
    embedding_model = Column(String(255), nullable=True)
    indexed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    user = relationship("User", backref="documents")
    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id", ondelete="CASCADE"), nullable=False, index=True)
    chunk_index = Column(Integer, nullable=False)
    content_chunk = Column(Text, nullable=False)
    metadata_json = Column(Text, nullable=True)
    embedding_json = Column(Text, nullable=True)
    embedding_model = Column(String(255), nullable=True)
    token_count = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    document = relationship("Document", back_populates="chunks")

    @property
    def parsed_embedding(self) -> list[float] | None:
        if not self.embedding_json:
            return None
        try:
            data = json.loads(self.embedding_json)
        except json.JSONDecodeError:
            return None
        return data if isinstance(data, list) else None
