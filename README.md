# SarojAstra AI

An AI-native productivity workspace combining local AI, online intelligence, RAG, memory, agents, document intelligence, multimodal capabilities, and productivity tools.

## Vision

SarojAstra AI is a next-generation AI assistant and productivity workspace. The central experience is a ChatGPT-style conversational interface backed by an intelligent orchestration system that routes requests to the right capabilities — local LLMs, RAG, web search, memory, agents, and more.

**Core principle: Powerful online. Capable offline.**

The system is designed to operate in both online and offline environments, gracefully degrading when external services are unavailable and never fabricating live information when offline.

## Technology Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 18+, TypeScript, Vite, Tailwind CSS, motion/react, lucide-react |
| Backend | Python, FastAPI, Pydantic, SQLAlchemy |
| Database | SQLite (development), PostgreSQL (production) |
| Local AI | Ollama, Llama, Qwen, Mistral (planned) |
| Vector DB | FAISS, ChromaDB (planned) |
| Auth | JWT, Google OAuth (planned) |

## Repository Structure

```
SarojAstraAI/
├── frontend/          # React/Vite visual foundation and future chat UI
├── backend/           # FastAPI application and AI service architecture
├── docs/              # Architecture, API, database, AI, and deployment docs
├── tests/             # Root-level integration tests (future)
├── .gitignore
├── README.md
└── docker-compose.yml
```

## Development Phases

| Phase | Status | Description |
|-------|--------|-------------|
| 1 | **Current** | Project foundation and structure |
| 2 | Planned | Authentication |
| 3 | Planned | Core AI Chat |
| 4 | Planned | Ollama / Local LLM |
| 5 | Planned | Streaming |
| 6 | Planned | RAG |
| 7 | Planned | Memory |
| 8 | Planned | Web Search |
| 9 | Planned | AI Tools |
| 10 | Planned | Voice + Vision + OCR |
| 11 | Planned | AI Agents |
| 12–17 | Planned | UI refinement, testing, deployment, docs, research, viva |

## Current Project Status

**PHASE 1: Project foundation only.**

- Frontend visual foundation preserved from source ZIP (landing page, components, styling)
- Backend FastAPI skeleton with health endpoint
- Architectural locations for all planned AI modules (no implementations yet)
- Documentation and project structure in place

No AI features, authentication, RAG, or chat functionality are implemented yet.

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server runs at `http://localhost:5173` by default.

## Backend Setup

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # then edit values as needed

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Health check: `GET http://localhost:8000/api/v1/health`

Expected response:

```json
{
  "status": "healthy",
  "service": "SarojAstra AI",
  "version": "0.1.0"
}
```

## License

Private — final-year major project.
