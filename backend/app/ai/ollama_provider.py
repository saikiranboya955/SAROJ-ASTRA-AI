import json
import logging
import time
from typing import Any, Iterator
import httpx

from app.ai.base import AIEngineStatus, AIGenerateResult, AIStatusResponse, BaseAIProvider
from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class OllamaProvider(BaseAIProvider):
    """Local Ollama AI Provider implementation supporting multi-model, vision, and streaming."""

    def __init__(
        self,
        base_url: str | None = None,
        default_model: str | None = None,
        timeout_seconds: int | None = None,
    ) -> None:
        self.base_url = (base_url or settings.ollama_base_url or "http://localhost:11434").rstrip("/")
        self.default_model = default_model or settings.ollama_model or "qwen2.5-coder:7b"
        self.timeout_seconds = timeout_seconds or settings.ollama_timeout_seconds or 120
        self._last_status_check: float = 0
        self._last_status: AIStatusResponse | None = None
        self._cached_models: list[str] = []

    def _client(self, timeout: float | None = None) -> httpx.Client:
        limits = httpx.Limits(max_keepalive_connections=15, max_connections=30)
        return httpx.Client(
            base_url=self.base_url,
            timeout=timeout or self.timeout_seconds,
            limits=limits,
        )

    def supports_vision(self) -> bool:
        vision_keywords = ("vision", "llava", "bakllava", "minicpm-v", "moondream")
        return any(any(vk in m.lower() for vk in vision_keywords) for m in self._cached_models)

    def available_models(self) -> list[str]:
        return self._cached_models

    def get_status(self, force_refresh: bool = False) -> AIStatusResponse:
        now = time.time()
        if not force_refresh and self._last_status and (now - self._last_status_check) < 5.0:
            return self._last_status

        try:
            with self._client(timeout=3.0) as client:
                res = client.get("/api/tags")

            if res.status_code != 200:
                resp = AIStatusResponse(
                    provider="ollama",
                    connected=False,
                    model=self.default_model,
                    model_available=False,
                    status=AIEngineStatus.NOT_CONNECTED,
                    detail=f"Ollama returned HTTP {res.status_code}",
                )
                self._last_status = resp
                self._last_status_check = now
                return resp

            data: dict[str, Any] = res.json()
            raw_models = data.get("models", [])
            installed_model_names = [m.get("name", "") for m in raw_models if isinstance(m, dict)]
            self._cached_models = installed_model_names

            # Check if default_model or any tag variant matches
            configured = self.default_model.strip().lower()
            model_available = False
            for installed in installed_model_names:
                inst_lower = installed.lower()
                if (
                    configured == inst_lower
                    or f"{configured}:latest" == inst_lower
                    or inst_lower.startswith(f"{configured}:")
                    or configured.startswith(inst_lower.split(":")[0])
                ):
                    model_available = True
                    break

            has_vision = self.supports_vision()

            if model_available:
                resp = AIStatusResponse(
                    provider="ollama",
                    connected=True,
                    model=self.default_model,
                    model_available=True,
                    status=AIEngineStatus.CONNECTED,
                    available_models=installed_model_names,
                    supports_vision=has_vision,
                    supports_tools=True,
                    detail=f"Ollama Connected ({self.default_model})",
                )
            else:
                resp = AIStatusResponse(
                    provider="ollama",
                    connected=True,
                    model=self.default_model,
                    model_available=False,
                    status=AIEngineStatus.MODEL_MISSING,
                    available_models=installed_model_names,
                    supports_vision=has_vision,
                    supports_tools=True,
                    detail=f"Configured model '{self.default_model}' is not installed in Ollama.",
                )
            self._last_status = resp
            self._last_status_check = now
            return resp

        except (httpx.ConnectError, httpx.ConnectTimeout) as exc:
            logger.warning(f"Ollama connection failed: {exc}")
            resp = AIStatusResponse(
                provider="ollama",
                connected=False,
                model=self.default_model,
                model_available=False,
                status=AIEngineStatus.NOT_CONNECTED,
                detail="Ollama server is offline or unreachable on localhost:11434.",
            )
            self._last_status = resp
            self._last_status_check = now
            return resp
        except httpx.TimeoutException:
            resp = AIStatusResponse(
                provider="ollama",
                connected=False,
                model=self.default_model,
                model_available=False,
                status=AIEngineStatus.NOT_CONNECTED,
                detail="Connection to Ollama timed out.",
            )
            self._last_status = resp
            self._last_status_check = now
            return resp
        except Exception as exc:
            logger.error(f"Unexpected error checking Ollama status: {exc}")
            resp = AIStatusResponse(
                provider="ollama",
                connected=False,
                model=self.default_model,
                model_available=False,
                status=AIEngineStatus.NOT_CONNECTED,
                detail=str(exc),
            )
            self._last_status = resp
            self._last_status_check = now
            return resp

    def generate_chat(
        self,
        messages: list[dict],
        model: str | None = None,
        images: list[str] | None = None,
    ) -> AIGenerateResult:
        target_model = model or self.default_model
        formatted_messages = []
        for idx, m in enumerate(messages):
            msg_dict = {"role": m.get("role", "user"), "content": m.get("content", "")}
            # Attach images to the final user message if provided
            if images and idx == len(messages) - 1 and msg_dict["role"] == "user":
                msg_dict["images"] = images
            formatted_messages.append(msg_dict)

        payload = {
            "model": target_model,
            "messages": formatted_messages,
            "stream": False,
        }

        try:
            start_time = time.time()
            with self._client(timeout=self.timeout_seconds) as client:
                res = client.post("/api/chat", json=payload)

            elapsed = time.time() - start_time

            if res.status_code == 404:
                return AIGenerateResult(
                    success=False,
                    model=target_model,
                    error=f"Model '{target_model}' was not found on the Ollama server. Run 'ollama pull {target_model}' first.",
                )
            elif res.status_code != 200:
                return AIGenerateResult(
                    success=False,
                    model=target_model,
                    error=f"Ollama returned HTTP error status {res.status_code}.",
                )

            data = res.json()
            message_obj = data.get("message", {})
            content = message_obj.get("content", "").strip()

            if not content:
                return AIGenerateResult(
                    success=False,
                    model=target_model,
                    error="Ollama generated an empty response payload.",
                )

            return AIGenerateResult(
                success=True,
                content=content,
                model=target_model,
                metadata={
                    "provider": "ollama",
                    "latency_seconds": round(elapsed, 3),
                    "total_duration": data.get("total_duration"),
                    "eval_count": data.get("eval_count"),
                },
            )

        except (httpx.ConnectError, httpx.ConnectTimeout):
            return AIGenerateResult(
                success=False,
                model=target_model,
                error="AI engine is currently unavailable. Please make sure Ollama is running on localhost:11434.",
            )
        except httpx.TimeoutException:
            return AIGenerateResult(
                success=False,
                model=target_model,
                error="The AI request timed out. Please try again.",
            )
        except Exception as exc:
            logger.error(f"Error generating Ollama chat: {exc}")
            return AIGenerateResult(
                success=False,
                model=target_model,
                error=f"An error occurred while contacting the AI engine: {exc}",
            )

    def generate_chat_stream(
        self,
        messages: list[dict],
        model: str | None = None,
        images: list[str] | None = None,
    ) -> Iterator[str]:
        """Stream token chunks progressively using Ollama streaming API."""
        target_model = model or self.default_model
        formatted_messages = []
        for idx, m in enumerate(messages):
            msg_dict = {"role": m.get("role", "user"), "content": m.get("content", "")}
            if images and idx == len(messages) - 1 and msg_dict["role"] == "user":
                msg_dict["images"] = images
            formatted_messages.append(msg_dict)

        payload = {
            "model": target_model,
            "messages": formatted_messages,
            "stream": True,
        }

        try:
            with self._client(timeout=self.timeout_seconds) as client:
                with client.stream("POST", "/api/chat", json=payload) as response:
                    if response.status_code != 200:
                        yield f"\n[Error: AI engine returned status {response.status_code}]\n"
                        return

                    for line in response.iter_lines():
                        if line:
                            try:
                                chunk_json = json.loads(line)
                                msg = chunk_json.get("message", {})
                                token = msg.get("content", "")
                                if token:
                                    yield token
                            except Exception:
                                continue
        except Exception as exc:
            logger.warning(f"Streaming error from Ollama: {exc}")
            yield f"\n[Streaming error: {exc}]\n"


ollama_provider = OllamaProvider()
