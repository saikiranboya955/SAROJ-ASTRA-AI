from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware

from app.api.v1 import api_router
from app.core.config import get_settings
from app.core.logging import setup_logging
from app.database.base import Base
from app.database.database import engine
from app.models import Conversation, Message, User  # noqa: F401 — register models

settings = get_settings()
setup_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Alembic owns schema changes. The development command migrates before
    # starting FastAPI, while test fixtures create isolated schemas.
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    docs_url="/docs" if settings.app_env == "development" else None,
    redoc_url="/redoc" if settings.app_env == "development" else None,
    lifespan=lifespan,
)

app.add_middleware(
    SessionMiddleware,
    secret_key=settings.effective_jwt_secret,
    same_site="lax",
    https_only=settings.app_env == "production",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

import os
from fastapi.staticfiles import StaticFiles

os.makedirs(settings.generated_assets_dir, exist_ok=True)
app.mount(
    "/assets/generated",
    StaticFiles(directory=str(settings.generated_assets_dir)),
    name="generated_assets",
)

app.include_router(api_router, prefix=settings.api_v1_prefix)

