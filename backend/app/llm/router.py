"""
Model router for provider-agnostic LLM routing.

Planned capabilities (Phase 4+):
- Local provider selection (Ollama, Llama, Qwen, Mistral)
- Online provider fallback
- Model health and availability detection
"""

from dataclasses import dataclass
from enum import Enum


class RouteDecision(str, Enum):
    LOCAL = "local"
    ONLINE = "online"
    RAG = "rag"
    HYBRID = "hybrid"
    UNAVAILABLE = "unavailable"


@dataclass
class RoutingDecision:
    route: RouteDecision
    reason: str
    provider_available: bool = False


class ModelRouter:
    """Future model router. Phase 3 returns unavailable — no fake responses."""

    def decide(self, *, requires_live_data: bool = False, requires_documents: bool = False) -> RoutingDecision:
        return RoutingDecision(
            route=RouteDecision.UNAVAILABLE,
            reason="LLM providers are not connected yet (Phase 4+).",
            provider_available=False,
        )


model_router = ModelRouter()
