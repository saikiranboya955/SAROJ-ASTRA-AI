# SarojAstra AI — Backend

FastAPI backend for SarojAstra AI.

## Phase 1 Status

Foundation only. The health endpoint is the sole implemented API route.

## Run

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS / Linux

pip install -r requirements.txt
cp .env.example .env

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/health` | Service health check |

Interactive docs (development): `http://localhost:8000/docs`

## Module Structure

| Module | Purpose | Status |
|--------|---------|--------|
| `app/core/` | Config, logging, security | Foundation |
| `app/database/` | SQLAlchemy setup | Foundation |
| `app/authentication/` | JWT, OAuth | Planned (Phase 2) |
| `app/llm/` | Model router, providers | Planned (Phase 4) |
| `app/rag/` | Document RAG pipeline | Planned (Phase 6) |
| `app/memory/` | Conversation & long-term memory | Planned (Phase 7) |
| `app/web_search/` | Online web search | Planned (Phase 8) |
| `app/agents/` | AI agents | Planned (Phase 11) |
| `app/tools/` | Productivity tools | Planned (Phase 9) |
