from typing import Any
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.ai.base import AIEngineStatus
from app.ai.cloud_provider import cloud_ai_provider
from app.ai.model_router import TaskCategory
from app.core.config import get_settings
from app.services.ai_service import ai_service
from app.services.web_search_service import check_internet_connection

router = APIRouter(prefix="/ai", tags=["ai"])


class AIStatusSchema(BaseModel):
    provider: str
    connected: bool
    model: str
    model_available: bool
    status: AIEngineStatus
    internet_connected: bool = True
    cloud_configured: bool = False
    cloud_connected: bool = False
    ollama_connected: bool = False
    active_engine: str = "ollama"
    active_provider: str = "ollama"
    configured_providers: list[str] = []
    supports_vision: bool = False
    supports_tools: bool = False
    image_gen_configured: bool = False
    available_models: list[str] | None = None
    detail: str | None = None


class ModelInfoSchema(BaseModel):
    available_models: list[str]
    default_model: str
    active_engine: str
    active_provider: str
    cloud_configured: bool
    configured_providers: list[str]
    cloud_models: list[str]
    ollama_models: list[str]
    routing_categories: list[str]


class ImageGenRequest(BaseModel):
    prompt: str = Field(..., min_length=1)
    size: str = "1024x1024"
    model: str | None = None


class ImageGenResponse(BaseModel):
    success: bool
    image_url: str | None = None
    revised_prompt: str | None = None
    provider_used: str | None = None
    model_used: str | None = None
    error: str | None = None
    error_category: str | None = None


@router.get("/status", response_model=AIStatusSchema)
def get_ai_status() -> AIStatusSchema:
    settings = get_settings()
    res = ai_service.get_status()
    is_online = check_internet_connection()
    cloud_status = ai_service.cloud_provider.get_status()
    ollama_status = ai_service.ollama_provider.get_status()
    _, active_name, _ = ai_service.determine_active_provider()
    configured_list = settings.configured_cloud_providers

    return AIStatusSchema(
        provider=res.provider,
        connected=res.connected,
        model=res.model,
        model_available=res.model_available,
        status=res.status,
        internet_connected=is_online,
        cloud_configured=settings.cloud_configured,
        cloud_connected=cloud_status.connected and is_online,
        ollama_connected=ollama_status.connected,
        active_engine="cloud" if active_name != "ollama" else "ollama",
        active_provider=active_name,
        configured_providers=configured_list,
        supports_vision=res.supports_vision,
        supports_tools=res.supports_tools,
        image_gen_configured=settings.image_gen_configured,
        available_models=res.available_models,
        detail=res.detail,
    )


@router.get("/models", response_model=ModelInfoSchema)
def list_ai_models() -> ModelInfoSchema:
    settings = get_settings()
    status_obj = ai_service.get_status()
    is_online = check_internet_connection()
    ollama_status = ai_service.ollama_provider.get_status()
    _, active_name, _ = ai_service.determine_active_provider()
    configured_list = settings.configured_cloud_providers

    cloud_models = []
    if settings.cloud_configured and is_online:
        # Include models from each configured provider
        for p in configured_list:
            desc = ai_service.cloud_provider.get_provider_descriptor(p)
            if desc:
                discovered = ai_service.cloud_provider.fetch_available_models(p)
                if discovered:
                    for m in discovered[:8]:
                        cloud_models.append(f"{p}:{m}")
                else:
                    cloud_models.extend([
                        f"{p}:{desc.default_model}",
                        f"{p}:{desc.fast_model}",
                        f"{p}:{desc.reasoning_model}",
                    ])

    ollama_models = [f"ollama:{m}" for m in (ollama_status.available_models or [])]

    return ModelInfoSchema(
        available_models=status_obj.available_models or [],
        default_model=status_obj.model or (settings.groq_model if "groq" in configured_list else "gpt-4o-mini"),
        active_engine="cloud" if active_name != "ollama" else "ollama",
        active_provider=active_name,
        cloud_configured=settings.cloud_configured,
        configured_providers=configured_list,
        cloud_models=list(dict.fromkeys(cloud_models)),  # deduplicate
        ollama_models=ollama_models,
        routing_categories=[t.value for t in TaskCategory],
    )


@router.post("/generate-image", response_model=ImageGenResponse)
def generate_ai_image(payload: ImageGenRequest):
    res = cloud_ai_provider.generate_image(prompt=payload.prompt, size=payload.size, preferred_model=payload.model)
    if not res["success"]:
        cat = res.get("error_category") or "provider_outage"
        status_map = {
            "missing_configuration": status.HTTP_503_SERVICE_UNAVAILABLE,
            "quota_exhausted": status.HTTP_429_TOO_MANY_REQUESTS,
            "rate_limited": status.HTTP_429_TOO_MANY_REQUESTS,
            "invalid_api_key": status.HTTP_503_SERVICE_UNAVAILABLE,
            "no_entitlement": status.HTTP_503_SERVICE_UNAVAILABLE,
            "billing_issue": status.HTTP_503_SERVICE_UNAVAILABLE,
            "timeout": status.HTTP_504_GATEWAY_TIMEOUT,
        }
        return JSONResponse(
            status_code=status_map.get(cat, status.HTTP_503_SERVICE_UNAVAILABLE),
            content={
                "detail": res["error"],
                "error_category": cat,
            },
        )
    return ImageGenResponse(**res)
