"""Add production persistence for conversations, documents, memory, and tools.

Revision ID: 003
Revises: 002
"""

from alembic import op
import sqlalchemy as sa


revision = "003"
down_revision = "002"
branch_labels = None
depends_on = None


def _columns(bind, table_name: str) -> set[str]:
    return {column["name"] for column in sa.inspect(bind).get_columns(table_name)}


def _indexes(bind, table_name: str) -> set[str]:
    return {index["name"] for index in sa.inspect(bind).get_indexes(table_name)}


def _add_missing_columns(table_name: str, columns: list[sa.Column]) -> None:
    bind = op.get_bind()
    existing = _columns(bind, table_name)
    for column in columns:
        if column.name not in existing:
            op.add_column(table_name, column)


def upgrade() -> None:
    bind = op.get_bind()
    tables = set(sa.inspect(bind).get_table_names())

    if "documents" not in tables:
        op.create_table(
            "documents",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("filename", sa.String(length=255), nullable=False),
            sa.Column("file_type", sa.String(length=50), nullable=False),
            sa.Column("content_type", sa.String(length=255), nullable=True),
            sa.Column("filesize", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("content_text", sa.Text(), nullable=False),
            sa.Column("processing_status", sa.String(length=50), nullable=False, server_default="indexed"),
            sa.Column("extraction_status", sa.String(length=50), nullable=False, server_default="completed"),
            sa.Column("processing_error", sa.Text(), nullable=True),
            sa.Column("chunk_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("embedding_model", sa.String(length=255), nullable=True),
            sa.Column("indexed_at", sa.DateTime(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        )
        op.create_index("ix_documents_user_id", "documents", ["user_id"])
    else:
        _add_missing_columns(
            "documents",
            [
                sa.Column("content_type", sa.String(length=255), nullable=True),
                sa.Column("processing_status", sa.String(length=50), nullable=False, server_default="indexed"),
                sa.Column("extraction_status", sa.String(length=50), nullable=False, server_default="completed"),
                sa.Column("processing_error", sa.Text(), nullable=True),
                sa.Column("chunk_count", sa.Integer(), nullable=False, server_default="0"),
                sa.Column("embedding_model", sa.String(length=255), nullable=True),
                sa.Column("indexed_at", sa.DateTime(), nullable=True),
                sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
            ],
        )

    if "document_chunks" not in tables:
        op.create_table(
            "document_chunks",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("document_id", sa.Integer(), nullable=False),
            sa.Column("chunk_index", sa.Integer(), nullable=False),
            sa.Column("content_chunk", sa.Text(), nullable=False),
            sa.Column("metadata_json", sa.Text(), nullable=True),
            sa.Column("embedding_json", sa.Text(), nullable=True),
            sa.Column("embedding_model", sa.String(length=255), nullable=True),
            sa.Column("token_count", sa.Integer(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
            sa.ForeignKeyConstraint(["document_id"], ["documents.id"], ondelete="CASCADE"),
        )
        op.create_index("ix_document_chunks_document_id", "document_chunks", ["document_id"])
    else:
        _add_missing_columns(
            "document_chunks",
            [
                sa.Column("metadata_json", sa.Text(), nullable=True),
                sa.Column("embedding_json", sa.Text(), nullable=True),
                sa.Column("embedding_model", sa.String(length=255), nullable=True),
                sa.Column("token_count", sa.Integer(), nullable=True),
            ],
        )

    if "user_memories" not in tables:
        op.create_table(
            "user_memories",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("key", sa.String(length=255), nullable=False),
            sa.Column("value", sa.Text(), nullable=False),
            sa.Column("category", sa.String(length=50), nullable=False, server_default="fact"),
            sa.Column("importance", sa.Float(), nullable=False, server_default="0.5"),
            sa.Column("source_conversation_id", sa.Integer(), nullable=True),
            sa.Column("source_message_id", sa.Integer(), nullable=True),
            sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
            sa.Column("deleted_at", sa.DateTime(), nullable=True),
            sa.Column("last_used_at", sa.DateTime(), nullable=True),
            sa.Column("metadata_json", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["source_conversation_id"], ["conversations.id"], ondelete="SET NULL"),
            sa.ForeignKeyConstraint(["source_message_id"], ["messages.id"], ondelete="SET NULL"),
        )
        op.create_index("ix_user_memories_user_id", "user_memories", ["user_id"])
    else:
        _add_missing_columns(
            "user_memories",
            [
                sa.Column("category", sa.String(length=50), nullable=False, server_default="fact"),
                sa.Column("importance", sa.Float(), nullable=False, server_default="0.5"),
                sa.Column("source_conversation_id", sa.Integer(), nullable=True),
                sa.Column("source_message_id", sa.Integer(), nullable=True),
                sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
                sa.Column("deleted_at", sa.DateTime(), nullable=True),
                sa.Column("last_used_at", sa.DateTime(), nullable=True),
                sa.Column("metadata_json", sa.Text(), nullable=True),
            ],
        )

    _add_missing_columns(
        "conversations",
        [
            sa.Column("provider", sa.String(length=50), nullable=True),
            sa.Column("model", sa.String(length=255), nullable=True),
            sa.Column("metadata_json", sa.Text(), nullable=True),
        ],
    )
    _add_missing_columns(
        "messages",
        [
            sa.Column("provider", sa.String(length=50), nullable=True),
            sa.Column("model", sa.String(length=255), nullable=True),
            sa.Column("input_tokens", sa.Integer(), nullable=True),
            sa.Column("output_tokens", sa.Integer(), nullable=True),
            sa.Column("total_tokens", sa.Integer(), nullable=True),
        ],
    )

    if "tool_executions" not in tables:
        op.create_table(
            "tool_executions",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("conversation_id", sa.Integer(), nullable=True),
            sa.Column("tool_name", sa.String(length=100), nullable=False),
            sa.Column("input_json", sa.Text(), nullable=False),
            sa.Column("output_json", sa.Text(), nullable=True),
            sa.Column("status", sa.String(length=30), nullable=False),
            sa.Column("error", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
            sa.Column("completed_at", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["conversation_id"], ["conversations.id"], ondelete="SET NULL"),
        )
        op.create_index("ix_tool_executions_user_id", "tool_executions", ["user_id"])
        op.create_index("ix_tool_executions_conversation_id", "tool_executions", ["conversation_id"])
        op.create_index("ix_tool_executions_tool_name", "tool_executions", ["tool_name"])

    tables = set(sa.inspect(bind).get_table_names())
    if "documents" in tables and "ix_documents_processing_status" not in _indexes(bind, "documents"):
        op.create_index("ix_documents_processing_status", "documents", ["processing_status"])
    if "user_memories" in tables and "ix_user_memories_active" not in _indexes(bind, "user_memories"):
        op.create_index("ix_user_memories_active", "user_memories", ["user_id", "is_active"])


def downgrade() -> None:
    # This migration enriches existing user data in place. Reversing it safely
    # would require dropping persisted platform data, so downgrade is a no-op.
    pass
