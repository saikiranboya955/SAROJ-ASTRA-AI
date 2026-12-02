# Alembic Migrations

Database migrations for SarojAstra AI.

## Setup

Migrations use Alembic with SQLAlchemy models in `backend/app/models/`.

## Commands

```bash
cd backend
.venv\Scripts\activate

# Generate a new migration after model changes
alembic revision --autogenerate -m "describe change"

# Apply migrations
alembic upgrade head

# Rollback one step
alembic downgrade -1
```

## Development Note

Phase 2/3 also call `Base.metadata.create_all()` on startup for convenience during local development. Use Alembic for production schema management.
