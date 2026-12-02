"""Add github_id column to users table for GitHub OAuth.

Revision ID: 005
Revises: 004
"""

from alembic import op
import sqlalchemy as sa


revision = "005"
down_revision = "004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    columns = {col["name"] for col in sa.inspect(bind).get_columns("users")}

    if "github_id" not in columns:
        op.add_column("users", sa.Column("github_id", sa.String(length=255), nullable=True))
        try:
            op.create_index("ix_users_github_id", "users", ["github_id"], unique=True)
        except Exception:
            pass


def downgrade() -> None:
    bind = op.get_bind()
    columns = {col["name"] for col in sa.inspect(bind).get_columns("users")}
    if "github_id" in columns:
        op.drop_column("users", "github_id")
