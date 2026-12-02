from abc import ABC, abstractmethod
from dataclasses import dataclass
from enum import Enum
from typing import Iterator


class AIEngineStatus(str, Enum):
    CONNECTED = "connected"
    NOT_CONNECTED = "not_connected"
    MODEL_MISSING = "model_missing"
    NOT_CONFIGURED = "not_configured"


@dataclass
class AIStatusResponse:
    provider: str
    connected: bool
    model: str
    model_available: bool
    status: AIEngineStatus
    available_models: list[str] | None = None
    supports_vision: bool = False
    supports_tools: bool = False
    detail: str | None = None


@dataclass
class AIGenerateResult:
    success: bool
    content: str | None = None
    error: str | None = None
    model: str | None = None
    metadata: dict | None = None


class BaseAIProvider(ABC):
    """Abstract AI Provider interface supporting real-time cloud, local Ollama, and future backends."""

    @abstractmethod
    def get_status(self) -> AIStatusResponse:
        """Check availability of AI provider and configured model."""
        pass

    @abstractmethod
    def generate_chat(
        self,
        messages: list[dict],
        model: str | None = None,
        images: list[str] | None = None,
    ) -> AIGenerateResult:
        """Generate response given conversation messages context."""
        pass

    @abstractmethod
    def generate_chat_stream(
        self,
        messages: list[dict],
        model: str | None = None,
        images: list[str] | None = None,
    ) -> Iterator[str]:
        """Stream token chunks progressively."""
        pass

    def supports_vision(self) -> bool:
        """Whether the provider currently has vision model capabilities."""
        return False

    def supports_tools(self) -> bool:
        """Whether the provider supports function / tool calling."""
        return False

    def available_models(self) -> list[str]:
        """List models known to be available on this provider."""
        return []

    def health(self) -> bool:
        """Fast boolean health check."""
        status = self.get_status()
        return status.connected
