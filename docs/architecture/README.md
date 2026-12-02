# Architecture Overview

SarojAstra AI follows a modular client-server design separating the React workspace UI from FastAPI orchestration, persistence, and AI provider routing.

## Runtime Components

- **Frontend (`frontend/`)**: React 18 SPA bundled with Vite. Handles public landing/docs pages, cookie-based authentication flows, light/dark semantic CSS tokens, SSE stream consumption for chat, NDJSON upload progress for RAG documents, and dedicated views for workspace tools.
- **Backend API (`backend/app/api/v1/`)**: Versioned FastAPI routers enforcing JWT cookie authentication (`get_current_user`) and strict `user_id` scoping across every database query.
- **AI Orchestration (`backend/app/ai/`, `backend/app/services/ai_service.py`)**: `ModelRouter` classifies task types and constructs a fallback chain across configured online cloud providers (Groq, Gemini, OpenRouter, OpenAI, Hugging Face, custom) before falling back to local Ollama.
- **Document RAG (`backend/app/services/rag_service.py`)**: Extracts all pages (`pypdf`, `python-docx`), splits into overlapping page-aware chunks, stores chunk embeddings (`gemini-embedding-001` or `local-ngram-hash-v1`), and ranks evidence with hybrid vector + lexical scoring and page citations.
- **Persistence (`backend/app/models/`, `backend/alembic/`)**: SQLAlchemy ORM models managed via Alembic migrations (SQLite default for development; PostgreSQL-compatible via `DATABASE_URL`).
