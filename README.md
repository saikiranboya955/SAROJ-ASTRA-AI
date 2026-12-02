# SarojAstra AI

An AI-native productivity workspace combining streaming conversational AI, full-document Retrieval-Augmented Generation (RAG), live web grounding, persistent user memory, and specialized engineering, data, and career tools in a single web application.

Built with a React + TypeScript frontend and a FastAPI + SQLAlchemy backend, SarojAstra AI supports hybrid cloud inference (Groq, Google Gemini, OpenRouter, OpenAI, Hugging Face, Together AI, or custom OpenAI-compatible endpoints) alongside local offline execution via Ollama.

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Project Objectives](#project-objectives)
3. [Key Features](#key-features)
4. [Technology Stack](#technology-stack)
5. [System Architecture](#system-architecture)
6. [Application Workflow](#application-workflow)
7. [RAG Workflow](#rag-workflow)
8. [AI Provider Integration & Online/Local Inference](#ai-provider-integration--onlinelocal-inference)
9. [Project Directory Structure](#project-directory-structure)
10. [Prerequisites](#prerequisites)
11. [Local Setup (Windows PowerShell)](#local-setup-windows-powershell)
12. [Environment Configuration](#environment-configuration)
13. [Startup Commands](#startup-commands)
14. [API Documentation](#api-documentation)
15. [Database Setup & Migrations](#database-setup--migrations)
16. [Authentication Configuration](#authentication-configuration)
17. [Screenshots](#screenshots)
18. [Security Notes](#security-notes)
19. [Known Limitations & Status](#known-limitations--status)
20. [Future Improvements](#future-improvements)
21. [Contributing](#contributing)
22. [License](#license)
23. [Author & Credits](#author--credits)

---

## Problem Statement

Daily technical, research, and career workflows are commonly fragmented across separate chat interfaces, PDF readers, code helpers, CSV profilers, prompt scratchpads, and note tools. Switching between cloud APIs and local models often loses conversation continuity, lacks document grounding, or exposes data across disconnected tools without clear user isolation.

## Project Objectives

- Provide one unified workspace uniting real-time AI chat, document Q&A, live web search, persistent memory, and focused productivity tools.
- Route requests cleanly across configured cloud AI providers when online and local Ollama models when offline or explicitly selected.
- Ground document Q&A across every page of multi-page PDFs with page-number citations and strict per-user data isolation.
- Run deterministic computations (CSV/JSON statistical profiling, IQR outlier cleaning, Python AST checks, page extraction) alongside LLM reasoning rather than guessing numerical outputs.
- Enforce truthful failure reporting whenever external provider credentials, quotas, or local OCR dependencies are unavailable.

---

## Key Features

### Core Workspace
- **AI Chat with SSE Streaming**: Real-time Server-Sent Events token streaming (`POST /api/v1/conversations/{id}/messages/stream`), conversation creation, auto-titling, inline rename, pinning, history search (`Ctrl+K`), and per-turn toggles for Web Search, Document RAG, and Memory.
- **Model Selection & Task Routing**: Automatic task classification (`general_chat`, `coding`, `reasoning`, `vision`, `fast_qa`, `tool_use`, `image_generation`) with manual session model override in the top toolbar.
- **Persistent User Memory**: Explicit key/value user preference and project context storage (`Memory`), injected selectively into chat prompts with per-user isolation.
- **Global Search**: Cross-entity search across conversations, messages, documents, memories, notes, and prompts (`GET /api/v1/search`, `Ctrl+K`).

### Document Intelligence & RAG
- **Full-Document PDF/DOCX/Text Processing**: Extracts text across all pages of uploaded `.pdf`, `.docx`, `.txt`, `.md`, `.csv`, and `.json` files, preserving page numbers and document metadata.
- **Streaming Upload Progress**: NDJSON progress stream (`POST /api/v1/documents/upload-stream`) reporting upload, page extraction (`Processing page X of Y`), chunk creation, vector embedding generation, and completion.
- **Grounded Document Q&A & Executive Summaries**: Cites consulted page numbers and includes prompt-injection defense around retrieved passages.

### Specialized AI Workspace Tools
- **Code Assistant**: Explains, refactors, optimizes, generates unit tests, and performs Python AST inspection.
- **Data Analyzer**: Deterministic CSV/JSON column type inference, summary statistics, duplicate checks, 1.5x IQR outlier cleaning, CSV/JSON export, and natural-language Q&A.
- **Image Generation Studio**: Multi-provider text-to-image workflow supporting OpenAI GPT Image (`gpt-image-2.5-flare`, `gpt-image-2.5-sunburst`), Google Gemini Native Image (`gemini-2.5-flash-image`), and Together AI (`FLUX.1-schnell`) with square/landscape/portrait aspect ratios and classified quota/credential error reporting.
- **Image Analyzer & OCR Engine**: Multimodal visual inspection and raw text extraction with page counts.
- **Resume Analyzer & Mock Interview Coach**: 29-section ATS resume audit (text or file upload) and 20-question role-specific interview sessions with separate `Submit Answer` (scored 0–10 rubric evaluation) and `Show Model Answer` (unscored structured reference answer).
- **Prompt Library**: 21 curated templates across 7 categories (`Development`, `Artificial Intelligence & Machine Learning`, `Education & Learning`, `Career & Placement`, `Business & Productivity`, `Data & Research`, `Creative & Content`) plus custom template creation, editing, favorites, detail preview, and one-click insertion into AI Chat.
- **Notes, Email Generator, YouTube Summarizer & Voice Assistant**: Categorized Markdown notes, structured email drafting, caption-based video summaries, and browser SpeechRecognition/SpeechSynthesis voice loop.

---

## Technology Stack

| Layer | Technologies Used in Codebase |
|---|---|
| **Frontend** | React 18, TypeScript, Vite 5, Tailwind CSS 3, React Router DOM 6, `lucide-react`, `motion` |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, Pydantic v2, `pydantic-settings`, HTTPX |
| **Authentication & Security** | HTTP-only JWT cookies (`python-jose`), Argon2 password hashing (`argon2-cffi` / `passlib[argon2]`), Starlette `SessionMiddleware`, optional Authlib OAuth |
| **AI Providers** | Groq, Google Gemini (chat, vision, `gemini-embedding-001`, native image), OpenRouter, OpenAI (`gpt-4o*`, `gpt-image-2.5-flare`, `gpt-image-2.5-sunburst`), Together AI (`FLUX.1-schnell`), Hugging Face Inference, Local Ollama |
| **Database & Migrations** | SQLAlchemy 2, SQLite (default local development; PostgreSQL-compatible URL via `DATABASE_URL`), Alembic (6 migrations) |
| **Document & Data Processing** | `pypdf`, `python-docx`, Python `csv` / `ast`, `beautifulsoup4` |
| **Testing & Tooling** | `pytest`, `pytest-asyncio`, FastAPI `TestClient`, `tsc -b && vite build`, `concurrently` |

---

## System Architecture

```mermaid
flowchart LR
    U[Browser / React + Vite UI] -->|HTTP-only JWT Cookie + SSE/NDJSON| API[FastAPI API v1]

    subgraph Backend [FastAPI Application]
        AUTH[Authentication & User Isolation]
        CHAT[ChatService + Context Builder]
        ROUTER[ModelRouter + AIService]
        RAG[RAGService: pypdf/docx + Chunking + Embeddings]
        TOOLS[Deterministic Tools: AST, Data Analyzer, ATS, Interview]
        WEB[WebSearchService]
    end

    API --> AUTH
    API --> CHAT
    API --> RAG
    API --> TOOLS

    CHAT --> WEB
    CHAT --> RAG
    CHAT --> ROUTER

    ROUTER -->|Online Fallback Chain| CLOUD[Groq / Gemini / OpenRouter / OpenAI / HF]
    ROUTER -->|Offline / Local Override| OLLAMA[Local Ollama Server]
    API --> DB[(SQLite / SQLAlchemy + DocumentChunks)]
```

---

## Application Workflow

1. **Public Entry**: Visitors view the landing page (`/`) featuring workspace preview screenshots, key capabilities, and `/docs` documentation, or navigate to `/register` and `/login`.
2. **Authentication**: Users register with name, email, and password (`POST /api/v1/auth/register`) and sign in (`POST /api/v1/auth/login`), receiving an HTTP-only JWT cookie (`sarojastra_access_token`).
3. **Workspace Navigation**: Authenticated users enter `/app`, structured with a dedicated left sidebar separating **AI Tools** from **Chat History**, a top toolbar with theme toggle and live provider/model selector, and a full-width main canvas.
4. **Execution & Persistence**: Chat messages, uploaded documents, embeddings, memories, notes, and prompt templates are persisted per `user_id` in SQLAlchemy.

---

## RAG Workflow

SarojAstra AI implements a custom Python RAG pipeline in `backend/app/services/rag_service.py` (without external frameworks such as LangChain or ChromaDB):

1. **Extraction**: Extracts every page of uploaded PDFs (`pypdf.PdfReader`), DOCX files (`python-docx`), and plain text/Markdown/CSV/JSON files, tracking per-page text, errors, and total page counts. If a PDF yields zero extracted text across all pages, an optional Gemini multimodal PDF OCR pass is attempted when configured; otherwise, an explicit extraction limitation is stored in `processing_error`.
2. **Page-Aware Chunking**: Splits each page into overlapping chunks (`RAG_CHUNK_SIZE=900`, `RAG_CHUNK_OVERLAP=120`) while preserving `page`, `total_pages`, and `filename` in chunk metadata.
3. **Embeddings**: Generates normalized vectors in batches via Google `gemini-embedding-001` (`batchEmbedContents`) when `GEMINI_API_KEY` is configured and online, with automatic fallback to deterministic local hashed n-gram 256-dim embeddings (`local-ngram-hash-v1`) stored in `DocumentChunk.embedding_json`.
4. **Hybrid Retrieval**: Supports explicit page/range queries (`page 25`, `final pages`), full-document distributed overview sampling (covering start, middle, and ending pages), and hybrid cosine similarity + weighted lexical scoring across all indexed chunks of a user's documents.
5. **Prompt Injection Defense & Citation**: Wraps retrieved passages inside `<retrieved_document_evidence>` passive data tags and instructs the model to cite exact page numbers.

---

## AI Provider Integration & Online/Local Inference

`ModelRouter` (`backend/app/ai/model_router.py`) and `AIService` (`backend/app/services/ai_service.py`) manage routing between cloud and local providers:

- **Task Classification**: Classifies incoming requests into coding, reasoning, vision, fast QA, tool use, image generation, or general chat.
- **Provider Fallback Chain (`AI_PROVIDER=auto`)**:
  1. Explicit session model override (e.g., `groq:...`, `gemini:...`, `ollama:...`) if selected in the UI.
  2. Configured online cloud providers in priority order (`groq`, `gemini`, `openrouter`, `openai`, `huggingface`, `custom`) when internet connectivity checks pass.
  3. Local Ollama server (`OLLAMA_BASE_URL`) as offline/final fallback.
- **Image Generation Routing**: Prioritizes configured OpenAI GPT Image (`gpt-image-2.5-flare`, `gpt-image-2.5-sunburst`), Gemini Native Image (`gemini-2.5-flash-image`), or Together (`FLUX.1-schnell`). Zero-quota (`429`) and invalid-key (`401`/`403`) providers are classified explicitly and never silently replaced with stock photos or fake URLs.

---

## Project Directory Structure

```text
SarojAstraAI/
├── backend/
│   ├── alembic/
│   │   ├── versions/               # Database migrations (001 through 006)
│   │   └── env.py
│   ├── app/
│   │   ├── ai/                     # Cloud provider, Ollama provider, ModelRouter
│   │   ├── api/v1/                 # FastAPI routers (ai, chat, docs, tools, prompts, notes, memory, search)
│   │   ├── authentication/         # Argon2 hashing, JWT cookies, OAuth & email reset helpers
│   │   ├── core/                   # Settings, logging, project metadata
│   │   ├── database/               # SQLAlchemy engine & session setup
│   │   ├── models/                 # ORM models (User, Conversation, Document, DocumentChunk, etc.)
│   │   ├── schemas/                # Pydantic request/response schemas
│   │   └── services/               # Business logic (Chat, RAG, WebSearch, DataAnalyzer, PythonAST, etc.)
│   ├── tests/                      # Pytest backend suite (81 tests)
│   ├── .env.example                # Backend environment variable template
│   ├── alembic.ini
│   ├── package.json                # Backend dev & test npm scripts
│   └── requirements.txt
├── frontend/
│   ├── public/branding/            # Logo assets and workspace preview screenshots
│   ├── src/
│   │   ├── components/             # Landing sections, MarkdownRenderer, LogoMark, workspace panels
│   │   ├── lib/                    # Typed API client, AuthProvider, theme provider
│   │   ├── pages/                  # LandingPage, DocsPage, Login, Register, Reset, WorkspacePage
│   │   ├── App.tsx
│   │   └── index.css
│   ├── .env.example                # Frontend environment variable template
│   ├── package.json
│   └── tailwind.config.js
├── docs/                           # Architecture, API, auth, database & deployment references
├── .gitignore
├── docker-compose.yml              # Placeholder for future containerized services
├── package.json                    # Root npm scripts (concurrently dev, build, test)
└── README.md
```

---

## Prerequisites

- **Python**: 3.11 or newer
- **Node.js & npm**: Node.js 18+ (verified with Node 24 / npm)
- **Git**: With standard OpenSSL TLS support on Windows
- **Optional (Offline AI)**: [Ollama](https://ollama.com/) installed locally with pulled models (e.g., `qwen2.5-coder:7b`)
- **Optional (Cloud AI)**: API key(s) for Groq, Google Gemini, OpenAI, OpenRouter, Together AI, or Hugging Face

---

## Local Setup (Windows PowerShell)

```powershell
# 1. Clone the repository
git clone https://github.com/saikiranboya955/SAROJ-ASTRA-AI.git
cd SAROJ-ASTRA-AI

# 2. Install root dev tooling (concurrently)
npm install

# 3. Set up Python virtual environment and install backend dependencies
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env

# 4. Run database migrations
.\.venv\Scripts\python.exe -m alembic upgrade head
cd ..

# 5. Install frontend dependencies and configure frontend env (optional)
cd frontend
npm install
Copy-Item .env.example .env
cd ..
```

---

## Environment Configuration

Configuration templates are provided with placeholder values only:
- **Backend**: [`backend/.env.example`](backend/.env.example) -> copy to `backend/.env`
- **Frontend**: [`frontend/.env.example`](frontend/.env.example) -> copy to `frontend/.env`

Key backend variables:
- `SECRET_KEY` and `JWT_SECRET_KEY`: Set strong random secrets before non-local use.
- `DATABASE_URL`: Defaults to `sqlite:///./sarojastra.db`.
- `AI_PROVIDER`: `auto` (cloud-first when online, Ollama fallback) or `ollama` (offline-only).
- `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `OPENAI_API_KEY`, `TOGETHER_API_KEY`, `HUGGINGFACE_API_KEY`: Set keys for the cloud providers you want enabled.
- `IMAGE_GEN_PROVIDER` / `IMAGE_GEN_MODEL`: Defaults to `auto` and `gpt-image-2.5-flare` (`gpt-image-2.5-sunburst` and `gemini-2.5-flash-image` also supported).

---

## Startup Commands

From the repository root (`package.json`):

```powershell
# Start both backend (port 8000) and frontend (port 5173) together
npm run dev

# Or run separately:
npm run dev:backend
npm run dev:frontend
```

Verified package scripts executed under the hood:
- **Backend (`backend/package.json`)**: `.\.venv\Scripts\python.exe -m alembic upgrade head && .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000`
- **Frontend (`frontend/package.json`)**: `vite` (default `http://localhost:5173`)
- **Production Frontend Build**: `npm --prefix frontend run build` (`tsc -b && vite build`)
- **Backend Test Suite**: `npm --prefix backend test` (`.\.venv\Scripts\python.exe -m pytest`)

---

## API Documentation

When `APP_ENV=development` (default in `backend/.env.example`), FastAPI automatically exposes interactive API documentation:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `GET http://localhost:8000/api/v1/health`

Interactive OpenAPI docs are disabled automatically when `APP_ENV` is set to non-development modes.

---

## Database Setup & Migrations

SarojAstra AI uses SQLAlchemy ORM models under `backend/app/models/` and Alembic migrations in `backend/alembic/versions/`:

- `001_initial_schema.py` — Users, conversations, messages
- `002_password_reset_tokens.py` — Password reset tokens
- `003_platform_persistence.py` — Documents, document chunks, user memories, tool executions
- `004_add_notes_flashcards_prompts.py` — Notes, flashcards, prompt templates
- `005_add_github_oauth.py` — GitHub OAuth account linking fields
- `006_add_projects.py` — Project persistence tables

Apply migrations manually from `backend/`:

```powershell
.\.venv\Scripts\python.exe -m alembic upgrade head
```

---

## Authentication Configuration

- **Primary UI Flow**: Email and password registration (`/register`) and sign-in (`/login`) backed by Argon2 password hashing (`argon2-cffi` via `passlib[argon2]`) and HTTP-only session cookies (`sarojastra_access_token`).
- **Password Reset**: `POST /api/v1/auth/forgot-password` and `/reset-password` use time-limited tokens; outbound SMTP email requires configuring `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, and `EMAIL_FROM` in `backend/.env`.
- **OAuth Backend Routes**: Google (`/api/v1/auth/google/login`) and GitHub (`/api/v1/auth/github/login`) routes exist in `backend/app/authentication/router.py` and require `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` or `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET`. The current frontend Login/Register UI exposes email/password sign-in directly.

---

## Screenshots

### Logged-In Workspace (Dark Theme)
![SarojAstra AI Workspace Dark Mode](frontend/public/branding/workspace-preview-dark.png)

### Logged-In Workspace (Light Theme)
![SarojAstra AI Workspace Light Mode](frontend/public/branding/workspace-preview-light.png)

---

## Security Notes

- Passwords are hashed using **Argon2** and never stored in plaintext.
- Session JWTs are issued inside **HTTP-only cookies** (`sarojastra_access_token`) rather than `localStorage`.
- All workspace resources (conversations, messages, documents, chunks, memories, notes, prompt templates) filter strictly by `current_user.id`.
- `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), local SQLite databases (`*.db`, `*.sqlite*`), uploaded/generated files, virtual environments, `node_modules`, build artifacts, and scratch scripts.
- Retrieved RAG passages are wrapped in untrusted-content delimiters to defend against prompt injection inside uploaded documents.

---

## Known Limitations & Status

- **Image Generation Credentials**: Image rendering requires an active `OPENAI_API_KEY` (`gpt-image-2.5-flare` / `gpt-image-2.5-sunburst`), `TOGETHER_API_KEY`, or a billing-enabled `GEMINI_API_KEY` with image quota. When unavailable or rate-limited (`429`), the endpoint returns structured error diagnostics instead of placeholder images.
- **Scanned PDF OCR**: `pytesseract` is not bundled in `backend/requirements.txt`. Text-based PDFs extract deterministically page-by-page; image-only PDFs attempt Gemini multimodal PDF extraction when `GEMINI_API_KEY` is active online, or record an explicit `processing_error` notice.
- **Docker Compose**: `docker-compose.yml` is currently a placeholder for future PostgreSQL/Redis/Ollama container definitions and does not yet run the application stack.
- **Legacy Backend Modules**: `flashcards` and `projects` routes/tables remain on the backend for backward schema compatibility, while their frontend views and sidebar entries have been removed from the active workspace.
- **Standalone Subpackages**: `backend/app/agents/`, `backend/app/rag/`, and `backend/app/web_search/` contain foundational package stubs; active implementations reside in `backend/app/services/`.

---

## Future Improvements

- Containerized `docker-compose.yml` profile for FastAPI, Vite/Nginx, PostgreSQL (`pgvector`), and Ollama.
- Local offline Tesseract / ONNX OCR support for scanned PDFs without cloud API dependencies.
- Role-based team workspaces and shareable read-only conversation snapshots.
- Automated Playwright end-to-end tests integrated into CI workflows alongside `pytest`.

---

## Contributing

1. Fork the repository and create a feature branch from `main`.
2. Copy `.env.example` files locally without committing `.env` or secret values.
3. Ensure frontend builds (`npm --prefix frontend run build`) and backend tests (`npm --prefix backend test`) pass before opening a pull request.
4. Keep documentation and `.env.example` synchronized when introducing new settings or endpoints.

---

## License

No open-source license has been selected for this repository yet. All rights are retained by the author unless a `LICENSE` file is added.

---

## Author & Credits

- **Sai Kiran Boya** — Creator & Lead Developer (Hyderabad, Telangana, India)
- Repository: [https://github.com/saikiranboya955/SAROJ-ASTRA-AI](https://github.com/saikiranboya955/SAROJ-ASTRA-AI)
