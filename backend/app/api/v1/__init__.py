from fastapi import APIRouter

from app.api.v1 import (
    ai,
    conversations,
    documents,
    flashcards,
    health,
    memory,
    notes,
    projects,
    prompts,
    search,
    tools,
)
from app.authentication.router import router as auth_router

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth_router)
api_router.include_router(conversations.router)
api_router.include_router(ai.router)
api_router.include_router(documents.router)
api_router.include_router(memory.router)
api_router.include_router(tools.router)
api_router.include_router(notes.router)
api_router.include_router(flashcards.router)
api_router.include_router(prompts.router)
api_router.include_router(projects.router)
api_router.include_router(search.router)

