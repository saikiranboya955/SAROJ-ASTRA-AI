import json
import logging
import re
import time
from dataclasses import dataclass
from typing import Any, Iterator
import httpx

from app.ai.base import AIEngineStatus, AIGenerateResult, AIStatusResponse, BaseAIProvider
from app.core.config import get_settings

logger = logging.getLogger(__name__)


@dataclass
class CloudProviderDescriptor:
    name: str
    display_name: str
    base_url: str
    api_key: str
    default_model: str
    fast_model: str
    reasoning_model: str
    coding_model: str
    vision_model: str
    timeout_seconds: int = 45

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key and self.api_key.strip())


# Patterns for filtering out non-chat / utility models from general chat lists
NON_CHAT_PATTERNS = [
    r"whisper",
    r"prompt-guard",
    r"safeguard",
    r"embedding",
    r"tts",
    r"audio",
    r"live-translate",
    r"robotics",
    r"veo-",
    r"lyria",
    r"aqa",
    r"preview-tts",
    r"clip-preview",
]


def is_chat_capable_model(model_id: str) -> bool:
    """Returns True if the model ID represents a generative text/multimodal chat model."""
    m_lower = model_id.lower()
    for pat in NON_CHAT_PATTERNS:
        if re.search(pat, m_lower):
            return False
    return True


class CloudAIProvider(BaseAIProvider):
    """Real-Time Multi-Provider Cloud AI Provider.

    Supports:
    - Groq (https://api.groq.com/openai/v1)
    - Google Gemini (https://generativelanguage.googleapis.com/v1beta/openai)
    - OpenRouter (https://openrouter.ai/api/v1)
    - OpenAI (https://api.openai.com/v1)
    - Hugging Face (https://api-inference.huggingface.co/v1)
    - Custom OpenAI-Compatible Endpoints
    """

    def __init__(self) -> None:
        self._provider_descriptors: dict[str, CloudProviderDescriptor] = {}
        self._refresh_descriptors()
        self._cached_models: dict[str, list[str]] = {}
        self._cached_models_ts: dict[str, float] = {}
        self._last_status_check: float = 0
        self._last_status: AIStatusResponse | None = None
        self._client_pool: dict[str, httpx.Client] = {}

    def _refresh_descriptors(self) -> None:
        s = get_settings()
        self._provider_descriptors = {
            "groq": CloudProviderDescriptor(
                name="groq",
                display_name="Groq",
                base_url=s.groq_base_url,
                api_key=s.groq_api_key,
                default_model=s.groq_model,
                fast_model=s.groq_fast_model,
                reasoning_model=s.groq_reasoning_model,
                coding_model=s.groq_coding_model,
                vision_model=s.groq_vision_model,
            ),
            "gemini": CloudProviderDescriptor(
                name="gemini",
                display_name="Google Gemini",
                base_url=s.gemini_base_url,
                api_key=s.effective_gemini_key,
                default_model=s.gemini_model,
                fast_model=s.gemini_fast_model,
                reasoning_model=s.gemini_reasoning_model,
                coding_model=s.gemini_model,
                vision_model=s.gemini_vision_model,
            ),
            "openrouter": CloudProviderDescriptor(
                name="openrouter",
                display_name="OpenRouter",
                base_url=s.openrouter_base_url,
                api_key=s.openrouter_api_key,
                default_model=s.openrouter_model,
                fast_model=s.openrouter_fast_model,
                reasoning_model=s.openrouter_reasoning_model,
                coding_model=s.openrouter_coding_model,
                vision_model=s.openrouter_model,
            ),
            "openai": CloudProviderDescriptor(
                name="openai",
                display_name="OpenAI",
                base_url=s.openai_base_url,
                api_key=s.openai_api_key,
                default_model=s.openai_model,
                fast_model=s.openai_fast_model,
                reasoning_model=s.openai_reasoning_model,
                coding_model=s.openai_coding_model,
                vision_model=s.openai_vision_model,
            ),
            "huggingface": CloudProviderDescriptor(
                name="huggingface",
                display_name="Hugging Face",
                base_url=s.huggingface_base_url,
                api_key=s.huggingface_api_key,
                default_model=s.huggingface_model,
                fast_model=s.huggingface_model,
                reasoning_model=s.huggingface_model,
                coding_model=s.huggingface_model,
                vision_model=s.huggingface_model,
            ),
            "custom": CloudProviderDescriptor(
                name="custom",
                display_name="Cloud AI",
                base_url=s.cloud_base_url,
                api_key=s.cloud_api_key,
                default_model=s.cloud_model,
                fast_model=s.cloud_fast_model,
                reasoning_model=s.cloud_reasoning_model,
                coding_model=s.cloud_coding_model,
                vision_model=s.cloud_vision_model,
            ),
        }

    def get_configured_providers(self) -> list[CloudProviderDescriptor]:
        self._refresh_descriptors()
        return [desc for desc in self._provider_descriptors.values() if desc.is_configured]

    def get_primary_provider_descriptor(self) -> CloudProviderDescriptor | None:
        self._refresh_descriptors()
        s = get_settings()
        primary_name = s.primary_cloud_provider
        if primary_name and primary_name in self._provider_descriptors:
            desc = self._provider_descriptors[primary_name]
            if desc.is_configured:
                return desc
        configured = self.get_configured_providers()
        return configured[0] if configured else None

    def get_provider_descriptor(self, name: str | None = None) -> CloudProviderDescriptor | None:
        self._refresh_descriptors()
        if name and name.lower() in self._provider_descriptors:
            desc = self._provider_descriptors[name.lower()]
            if desc.is_configured:
                return desc
        return self.get_primary_provider_descriptor()

    def _get_client_for(self, descriptor: CloudProviderDescriptor, timeout: float | None = None) -> httpx.Client:
        headers = {
            "Authorization": f"Bearer {descriptor.api_key}",
            "Content-Type": "application/json",
            "User-Agent": "SarojAstraAI/0.1.0",
        }
        if descriptor.name == "openrouter":
            headers["HTTP-Referer"] = "https://sarojastra.ai"
            headers["X-Title"] = "SarojAstra AI"

        limits = httpx.Limits(max_keepalive_connections=20, max_connections=40)
        return httpx.Client(
            base_url=descriptor.base_url.rstrip("/"),
            headers=headers,
            timeout=timeout or descriptor.timeout_seconds,
            limits=limits,
        )

    def is_configured(self) -> bool:
        return self.get_primary_provider_descriptor() is not None

    def fetch_available_models(self, provider_name: str, force_refresh: bool = False) -> list[str]:
        """Dynamically fetch and cache available chat models from the provider's /models endpoint."""
        p_desc = self.get_provider_descriptor(provider_name)
        if not p_desc or not p_desc.is_configured:
            return []

        now = time.time()
        if not force_refresh and provider_name in self._cached_models:
            if (now - self._cached_models_ts.get(provider_name, 0)) < 60.0:
                return self._cached_models[provider_name]

        try:
            with self._get_client_for(p_desc, timeout=4.5) as client:
                res = client.get("/models")

            if res.status_code == 200:
                data: dict[str, Any] = res.json()
                raw_models = data.get("data", [])
                valid_ids: list[str] = []
                for m in raw_models:
                    if isinstance(m, dict):
                        m_id = m.get("id") or m.get("name")
                        is_active = m.get("active", True)
                        if m_id and is_active:
                            # Strip leading "models/" if present for standard compatibility
                            clean_id = m_id.replace("models/", "")
                            if is_chat_capable_model(clean_id):
                                valid_ids.append(clean_id)

                if valid_ids:
                    self._cached_models[provider_name] = valid_ids
                    self._cached_models_ts[provider_name] = now
                    return valid_ids
        except Exception as exc:
            logger.debug(f"Dynamic model discovery failed for {provider_name}: {exc}")

        # Fallback to predefined models for the provider
        fallback = [p_desc.default_model, p_desc.fast_model, p_desc.reasoning_model, p_desc.coding_model]
        deduped = list(dict.fromkeys([m for m in fallback if m]))
        self._cached_models[provider_name] = deduped
        self._cached_models_ts[provider_name] = now
        return deduped

    def get_status(self, force_refresh: bool = False) -> AIStatusResponse:
        desc = self.get_primary_provider_descriptor()
        if not desc:
            return AIStatusResponse(
                provider="cloud",
                connected=False,
                model="gpt-4o-mini",
                model_available=False,
                status=AIEngineStatus.NOT_CONFIGURED,
                supports_vision=False,
                supports_tools=False,
                detail="Cloud AI is not configured. Add GROQ_API_KEY, GEMINI_API_KEY, OPENROUTER_API_KEY, or OPENAI_API_KEY to .env.",
            )

        now = time.time()
        if not force_refresh and self._last_status and (now - self._last_status_check) < 10.0:
            return self._last_status

        models = self.fetch_available_models(desc.name, force_refresh=force_refresh)
        primary_model = models[0] if models else desc.default_model

        # Update descriptor default if primary model discovered
        if models and desc.default_model not in models:
            desc.default_model = primary_model

        resp = AIStatusResponse(
            provider=desc.name,
            connected=True,
            model=desc.default_model,
            model_available=True,
            status=AIEngineStatus.CONNECTED,
            available_models=models[:30],
            supports_vision=True,
            supports_tools=True,
            detail=f"{desc.display_name} Connected ({desc.default_model})",
        )
        self._last_status = resp
        self._last_status_check = now
        return resp

    def resolve_provider_and_model(self, preferred_model: str | None = None) -> tuple[CloudProviderDescriptor | None, str]:
        """Resolves target descriptor and model name from preferred_model string."""
        self._refresh_descriptors()

        if preferred_model:
            # 1. Explicit provider prefix: e.g. "groq:openai/gpt-oss-120b" or "gemini:gemini-3.6-flash"
            for p_name in ("groq", "gemini", "openrouter", "openai", "huggingface", "custom", "cloud"):
                prefix = f"{p_name}:"
                if preferred_model.lower().startswith(prefix):
                    target_name = "custom" if p_name == "cloud" else p_name
                    desc = self.get_provider_descriptor(target_name)
                    raw_model = preferred_model[len(prefix):].strip()
                    if desc:
                        # Validate against discovered models
                        models = self.fetch_available_models(desc.name)
                        if raw_model in models or not models:
                            return desc, raw_model
                        return desc, models[0]
                    return desc, raw_model

            # 2. Raw model name: Match against discovered models of configured providers
            for desc in self.get_configured_providers():
                models = self.fetch_available_models(desc.name)
                if preferred_model in models:
                    return desc, preferred_model
                for m in models:
                    if preferred_model.lower() == m.lower() or preferred_model.lower() in m.lower():
                        return desc, m

        desc = self.get_primary_provider_descriptor()
        if not desc:
            return None, "gpt-4o-mini"

        models = self.fetch_available_models(desc.name)
        active_model = preferred_model if (preferred_model and models and preferred_model in models) else (models[0] if models else desc.default_model)
        return desc, active_model

    def generate_chat_for_descriptor(
        self,
        desc: CloudProviderDescriptor,
        messages: list[dict],
        model: str,
        images: list[str] | None = None,
    ) -> AIGenerateResult:
        """Executes chat generation for an explicit provider descriptor."""
        formatted_messages = self._format_messages_for_cloud(messages, images)
        payload = {
            "model": model,
            "messages": formatted_messages,
            "stream": False,
        }

        try:
            start_time = time.time()
            with self._get_client_for(desc) as client:
                res = client.post("/chat/completions", json=payload)

            elapsed = time.time() - start_time

            if res.status_code == 401:
                return AIGenerateResult(
                    success=False,
                    model=model,
                    error=f"{desc.display_name} authentication failed (HTTP 401: Invalid API Key).",
                )
            elif res.status_code == 429:
                return AIGenerateResult(
                    success=False,
                    model=model,
                    error=f"{desc.display_name} rate limit reached (HTTP 429).",
                )
            elif res.status_code == 404:
                return AIGenerateResult(
                    success=False,
                    model=model,
                    error=f"{desc.display_name} model '{model}' was not found (HTTP 404).",
                )
            elif res.status_code != 200:
                err_detail = ""
                try:
                    err_json = res.json()
                    err_detail = err_json.get("error", {}).get("message", res.text)
                except Exception:
                    err_detail = res.text[:200]
                return AIGenerateResult(
                    success=False,
                    model=model,
                    error=f"{desc.display_name} returned HTTP {res.status_code}: {err_detail}",
                )

            data = res.json()
            choices = data.get("choices", [])
            if not choices:
                return AIGenerateResult(
                    success=False,
                    model=model,
                    error=f"{desc.display_name} returned an empty response.",
                )

            content = choices[0].get("message", {}).get("content", "").strip()
            usage = data.get("usage", {})

            return AIGenerateResult(
                success=True,
                content=content,
                model=model,
                metadata={
                    "provider": desc.name,
                    "provider_display": desc.display_name,
                    "latency_seconds": round(elapsed, 3),
                    "prompt_tokens": usage.get("prompt_tokens"),
                    "completion_tokens": usage.get("completion_tokens"),
                    "total_tokens": usage.get("total_tokens"),
                },
            )

        except (httpx.ConnectError, httpx.ConnectTimeout) as exc:
            logger.warning(f"{desc.display_name} connection failed: {exc}")
            return AIGenerateResult(
                success=False,
                model=model,
                error=f"Could not connect to {desc.display_name}. Network connection issue.",
            )
        except httpx.TimeoutException:
            return AIGenerateResult(
                success=False,
                model=model,
                error=f"The {desc.display_name} request timed out.",
            )
        except Exception as exc:
            logger.error(f"Unexpected {desc.display_name} error: {exc}")
            return AIGenerateResult(
                success=False,
                model=model,
                error=f"An error occurred while contacting {desc.display_name}: {exc}",
            )

    def generate_chat(
        self,
        messages: list[dict],
        model: str | None = None,
        images: list[str] | None = None,
    ) -> AIGenerateResult:
        desc, target_model = self.resolve_provider_and_model(model)
        if not desc or not desc.is_configured:
            return AIGenerateResult(
                success=False,
                error="No Cloud AI provider is configured. Please configure an API key in .env.",
            )
        return self.generate_chat_for_descriptor(desc, messages, target_model, images)

    def generate_chat_stream_for_descriptor(
        self,
        desc: CloudProviderDescriptor,
        messages: list[dict],
        model: str,
        images: list[str] | None = None,
    ) -> Iterator[str]:
        """Streams chat tokens for an explicit provider descriptor."""
        formatted_messages = self._format_messages_for_cloud(messages, images)
        payload = {
            "model": model,
            "messages": formatted_messages,
            "stream": True,
        }

        with self._get_client_for(desc) as client:
            with client.stream("POST", "/chat/completions", json=payload) as response:
                if response.status_code == 401:
                    raise RuntimeError(f"{desc.display_name} Authentication Failed (Invalid API Key)")
                elif response.status_code == 429:
                    raise RuntimeError(f"{desc.display_name} Rate Limit Exceeded")
                elif response.status_code == 404:
                    raise RuntimeError(f"{desc.display_name} Model '{model}' not found (HTTP 404)")
                elif response.status_code != 200:
                    raise RuntimeError(f"{desc.display_name} returned HTTP status {response.status_code}")

                for line in response.iter_lines():
                    if not line:
                        continue
                    line_str = line.strip()
                    if line_str.startswith("data: "):
                        data_content = line_str[6:].strip()
                        if data_content == "[DONE]":
                            break
                        try:
                            chunk = json.loads(data_content)
                            choices = chunk.get("choices", [])
                            if choices:
                                delta = choices[0].get("delta", {})
                                token = delta.get("content", "")
                                if token:
                                    yield token
                        except Exception:
                            continue

    def generate_chat_stream(
        self,
        messages: list[dict],
        model: str | None = None,
        images: list[str] | None = None,
    ) -> Iterator[str]:
        desc, target_model = self.resolve_provider_and_model(model)
        if not desc or not desc.is_configured:
            yield "\n[Error: No Cloud AI provider is configured. Please configure an API key in .env]\n"
            return
        try:
            yield from self.generate_chat_stream_for_descriptor(desc, messages, target_model, images)
        except Exception as exc:
            logger.warning(f"Streaming error from {desc.display_name}: {exc}")
            yield f"\n[{exc}]\n"

    def _format_messages_for_cloud(self, messages: list[dict], images: list[str] | None = None) -> list[dict]:
        formatted = []
        for idx, m in enumerate(messages):
            role = m.get("role", "user")
            content = m.get("content", "")

            # If images are provided and this is the last user message, construct multimodal content
            if images and idx == len(messages) - 1 and role == "user":
                content_list: list[dict[str, Any]] = [{"type": "text", "text": content}]
                for img in images:
                    if img.startswith("http://") or img.startswith("https://") or img.startswith("data:"):
                        content_list.append({"type": "image_url", "image_url": {"url": img}})
                    else:
                        content_list.append({"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{img}"}})
                formatted.append({"role": role, "content": content_list})
            else:
                formatted.append({"role": role, "content": content})
        return formatted

    def generate_image(
        self,
        prompt: str,
        size: str = "1024x1024",
        preferred_model: str | None = None,
        bypass_quota_cache: bool = False,
    ) -> dict[str, Any]:
        """Generates a real image via configured OpenAI GPT Image, Gemini Native Image, or Together FLUX.1.
        Never falls back to fake URLs, stock imagery, or text-only outputs.
        Explicitly classifies quota, entitlement, invalid key, billing, outage, and timeout errors,
        and never retries a provider whose quota is confirmed as zero.
        """
        import base64
        import hashlib
        import os
        import time
        import uuid

        if not hasattr(self, "_quota_zero_cache"):
            self._quota_zero_cache: dict[tuple[str, str], tuple[float, str]] = {}

        def _is_valid_image(data: bytes) -> str | None:
            if len(data) < 256:
                return None
            if data.startswith(b"\x89PNG\r\n\x1a\n"):
                return "png"
            if data.startswith(b"\xff\xd8\xff"):
                return "jpg"
            if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
                return "webp"
            return None

        def _save_image(data: bytes, ext: str, revised: str, provider_used: str, model_used: str) -> dict[str, Any]:
            asset_filename = f"gen_{uuid.uuid4().hex[:12]}.{ext}"
            file_path = s.generated_assets_dir / asset_filename
            with open(file_path, "wb") as f:
                f.write(data)
            return {
                "success": True,
                "image_url": f"http://localhost:8000/assets/generated/{asset_filename}",
                "revised_prompt": revised,
                "filename": asset_filename,
                "provider_used": provider_used,
                "model_used": model_used,
            }

        def _classify_http_error(provider_label: str, status_code: int, body_text: str) -> tuple[str, str, bool]:
            lower = (body_text or "").lower()
            if status_code == 401 or "invalid_api_key" in lower or "api_key_invalid" in lower or "incorrect api key" in lower:
                return (
                    "invalid_api_key",
                    f"{provider_label} rejected the configured API key (HTTP {status_code}). Verify the key in backend/.env.",
                    True,
                )
            if status_code == 429:
                is_zero_quota = (
                    "limit: 0" in lower
                    or "limit:0" in lower
                    or "insufficient_quota" in lower
                    or "exceeded your current quota" in lower
                    or "quota" in lower
                )
                if is_zero_quota:
                    return (
                        "quota_exhausted",
                        f"{provider_label} image generation quota is exhausted or set to 0 on the current plan (HTTP 429).",
                        True,
                    )
                return (
                    "rate_limited",
                    f"{provider_label} is temporarily rate-limiting requests (HTTP 429).",
                    False,
                )
            if status_code in (402, 403) and ("billing" in lower or "payment" in lower or "credit" in lower or "hard limit" in lower):
                return (
                    "billing_issue",
                    f"{provider_label} reported a billing or account credit restriction (HTTP {status_code}).",
                    True,
                )
            if status_code == 403 or "not enabled" in lower or "permission" in lower or "does not have access" in lower or "entitlement" in lower:
                return (
                    "no_entitlement",
                    f"{provider_label} account lacks image-generation entitlement for this model (HTTP {status_code}).",
                    True,
                )
            if "billing" in lower or "payment" in lower or "credit" in lower or "hard limit" in lower:
                return (
                    "billing_issue",
                    f"{provider_label} reported a billing or account credit restriction (HTTP {status_code}).",
                    True,
                )
            if status_code >= 500:
                return (
                    "provider_outage",
                    f"{provider_label} service is temporarily unavailable (HTTP {status_code}).",
                    False,
                )
            return (
                "provider_outage",
                f"{provider_label} returned HTTP {status_code}.",
                False,
            )

        s = get_settings()
        os.makedirs(s.generated_assets_dir, exist_ok=True)
        openai_key = (s.openai_api_key or s.image_gen_api_key or "").strip()
        together_key = (getattr(s, "together_api_key", "") or os.environ.get("TOGETHER_API_KEY", "")).strip()
        gemini_key = (s.effective_gemini_key or "").strip()

        width, height = 1024, 1024
        if "x" in size:
            try:
                w_str, h_str = size.lower().split("x", 1)
                width, height = int(w_str.strip()), int(h_str.strip())
            except Exception:
                width, height = 1024, 1024

        unavailable_for_request: set[str] = set()
        recorded_errors: list[tuple[str, str]] = []

        def _try_openai() -> dict[str, Any] | None:
            if not openai_key or "openai" in unavailable_for_request:
                return None

            model_id = (preferred_model or "").strip()
            if not model_id.startswith("gpt-image-"):
                cfg_model = (s.image_gen_model or "").strip()
                model_id = cfg_model if cfg_model.startswith("gpt-image-") else "gpt-image-2.5-flare"

            if width > height:
                openai_size = "1536x1024"
            elif height > width:
                openai_size = "1024x1536"
            else:
                openai_size = "1024x1024"

            try:
                headers = {"Authorization": f"Bearer {openai_key}", "Content-Type": "application/json"}
                # Official GPT Image models return b64_json natively and reject deprecated response_format
                payload = {
                    "model": model_id,
                    "prompt": prompt,
                    "n": 1,
                    "size": openai_size,
                    "output_format": "png",
                    "quality": "medium",
                }
                with httpx.Client(timeout=60.0) as client:
                    res = client.post("https://api.openai.com/v1/images/generations", headers=headers, json=payload)

                if res.status_code == 200:
                    items = res.json().get("data", [])
                    if items:
                        revised = items[0].get("revised_prompt") or prompt
                        if items[0].get("b64_json"):
                            raw = base64.b64decode(items[0]["b64_json"])
                            ext = _is_valid_image(raw)
                            if ext:
                                return _save_image(raw, ext, revised, "openai", model_id)
                        elif items[0].get("url"):
                            with httpx.Client(timeout=45.0, follow_redirects=True) as dl_client:
                                dl_res = dl_client.get(items[0]["url"])
                            if dl_res.status_code == 200:
                                ext = _is_valid_image(dl_res.content)
                                if ext:
                                    return _save_image(dl_res.content, ext, revised, "openai", model_id)
                    recorded_errors.append(("provider_outage", "OpenAI returned an empty or invalid image payload."))
                else:
                    cat, msg, unavail = _classify_http_error(f"OpenAI ({model_id})", res.status_code, res.text)
                    if unavail:
                        unavailable_for_request.add("openai")
                    recorded_errors.append((cat, msg))
            except httpx.TimeoutException:
                recorded_errors.append(("timeout", "OpenAI image request timed out."))
            except httpx.RequestError as exc:
                recorded_errors.append(("provider_outage", f"Network error reaching OpenAI: {exc}"))
            except Exception as exc:
                logger.warning(f"OpenAI image generation error: {exc}")
                recorded_errors.append(("provider_outage", f"OpenAI image error: {exc}"))
            return None

        def _try_gemini() -> dict[str, Any] | None:
            if not gemini_key or "gemini" in unavailable_for_request:
                return None

            key_hash = hashlib.sha256(gemini_key.encode("utf-8")).hexdigest()[:12]
            cached = None if bypass_quota_cache else self._quota_zero_cache.get(("gemini", key_hash))
            if cached and (time.time() - cached[0]) < 120.0:
                unavailable_for_request.add("gemini")
                recorded_errors.append(("quota_exhausted", cached[1]))
                return None

            aspect_ratio = "1:1"
            if width > height:
                aspect_ratio = "3:2"
            elif height > width:
                aspect_ratio = "2:3"

            g_model = "gemini-2.5-flash-image"
            if preferred_model and preferred_model.startswith("gemini-"):
                g_model = preferred_model

            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{g_model}:generateContent?key={gemini_key}"
                payload = {
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {
                        "responseModalities": ["IMAGE"],
                        "imageConfig": {"aspectRatio": aspect_ratio},
                    },
                }
                with httpx.Client(timeout=60.0) as client:
                    res = client.post(url, json=payload)

                if res.status_code == 200:
                    parts = res.json().get("candidates", [{}])[0].get("content", {}).get("parts", [])
                    for part in parts:
                        inline = part.get("inlineData") or {}
                        if inline.get("data"):
                            raw = base64.b64decode(inline["data"])
                            ext = _is_valid_image(raw)
                            if ext:
                                return _save_image(raw, ext, prompt, "gemini", g_model)
                    recorded_errors.append(("provider_outage", "Google Gemini returned no valid image bytes."))
                else:
                    cat, msg, unavail = _classify_http_error(f"Google Gemini ({g_model})", res.status_code, res.text)
                    if unavail:
                        unavailable_for_request.add("gemini")
                    if cat == "quota_exhausted":
                        self._quota_zero_cache[("gemini", key_hash)] = (time.time(), msg)
                    recorded_errors.append((cat, msg))
            except httpx.TimeoutException:
                recorded_errors.append(("timeout", "Google Gemini image request timed out."))
            except httpx.RequestError as exc:
                recorded_errors.append(("provider_outage", f"Network error reaching Google Gemini: {exc}"))
            except Exception as exc:
                logger.warning(f"Gemini image generation error: {exc}")
                recorded_errors.append(("provider_outage", f"Google Gemini image error: {exc}"))
            return None

        def _try_together() -> dict[str, Any] | None:
            if not together_key or "together" in unavailable_for_request:
                return None
            try:
                headers = {"Authorization": f"Bearer {together_key}", "Content-Type": "application/json"}
                payload = {
                    "model": "black-forest-labs/FLUX.1-schnell",
                    "prompt": prompt,
                    "width": width,
                    "height": height,
                    "steps": 4,
                    "n": 1,
                    "response_format": "b64_json",
                }
                with httpx.Client(timeout=60.0) as client:
                    res = client.post("https://api.together.xyz/v1/images/generations", headers=headers, json=payload)
                if res.status_code == 200:
                    b64_data = res.json().get("data", [{}])[0].get("b64_json")
                    if b64_data:
                        raw = base64.b64decode(b64_data)
                        ext = _is_valid_image(raw)
                        if ext:
                            return _save_image(raw, ext, prompt, "together", "black-forest-labs/FLUX.1-schnell")
                    recorded_errors.append(("provider_outage", "Together AI returned an empty or invalid image payload."))
                else:
                    cat, msg, unavail = _classify_http_error("Together AI (FLUX.1)", res.status_code, res.text)
                    if unavail:
                        unavailable_for_request.add("together")
                    recorded_errors.append((cat, msg))
            except httpx.TimeoutException:
                recorded_errors.append(("timeout", "Together AI image request timed out."))
            except httpx.RequestError as exc:
                recorded_errors.append(("provider_outage", f"Network error reaching Together AI: {exc}"))
            except Exception as exc:
                recorded_errors.append(("provider_outage", f"Together FLUX error: {exc}"))
            return None

        preferred_provider = (s.image_gen_provider or "auto").lower()
        if preferred_model and preferred_model.startswith("gpt-image-"):
            provider_order = [_try_openai, _try_gemini, _try_together]
        elif preferred_provider == "gemini":
            provider_order = [_try_gemini, _try_openai, _try_together]
        elif preferred_provider == "together":
            provider_order = [_try_together, _try_openai, _try_gemini]
        else:
            provider_order = [_try_openai, _try_gemini, _try_together]

        for fn in provider_order:
            result = fn()
            if result is not None:
                return result

        if not openai_key and not gemini_key and not together_key:
            return {
                "success": False,
                "error_category": "missing_configuration",
                "error": (
                    "No image generation provider is configured. Set OPENAI_API_KEY (using gpt-image-2.5-flare) "
                    "or a billing-enabled GEMINI_API_KEY in backend/.env."
                ),
                "image_url": None,
            }

        primary_category, primary_msg = recorded_errors[0] if recorded_errors else ("missing_configuration", "No configured image provider succeeded.")
        combined_msgs = " ".join(msg for _, msg in recorded_errors)
        setup_hint = ""
        if not openai_key:
            setup_hint = " Set OPENAI_API_KEY in backend/.env for OpenAI gpt-image-2.5-flare / gpt-image-2.5-sunburst, or enable paid image quota on GEMINI_API_KEY."

        return {
            "success": False,
            "error_category": primary_category,
            "error": f"{combined_msgs}{setup_hint}".strip(),
            "image_url": None,
        }


cloud_ai_provider = CloudAIProvider()

