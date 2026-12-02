import logging
import time
from typing import Any, Iterator

from app.ai.base import AIEngineStatus, AIGenerateResult, AIStatusResponse, BaseAIProvider
from app.ai.cloud_provider import CloudAIProvider, CloudProviderDescriptor, cloud_ai_provider
from app.ai.model_router import TaskCategory, model_router
from app.ai.ollama_provider import OllamaProvider, ollama_provider
from app.core.config import get_settings
from app.core.project_info import (
    PROJECT_NAME,
    PROJECT_FOUNDER,
    PROJECT_VERSION,
    get_current_ist_time_str,
)
from app.services.web_search_service import check_internet_connection

logger = logging.getLogger(__name__)


def get_system_prompt() -> str:
    current_time_str = get_current_ist_time_str()
    return f"""You are {PROJECT_NAME}, an advanced intelligent AI assistant, software architecture guide, and factual reasoning engine.

AUTHORITATIVE PROJECT METADATA:
- Application Name: {PROJECT_NAME} (Version {PROJECT_VERSION})
- Founder & Creator: {PROJECT_FOUNDER} (from Hyderabad, Telangana, India)
- Origin of Name: 'Saroj' honors the founder's mother Sarojamma; 'Astra' represents purposeful strength and feminine empowerment.
- Current Time & Location: {current_time_str} in India Standard Time (IST).

CORE BEHAVIOR & CONVERSATION CONTEXT:
1. Maintain deep conversational context and continuity across all turns. When the user uses pronouns (e.g. 'he', 'she', 'they', 'his', 'her', 'this', 'that', 'him', 'the previous one', 'tell me more about him'), seamlessly resolve them to the relevant entities established in the recent conversation.
2. Provide answers in natural, polished, modern AI prose. Use clear short paragraphs, clean Markdown headings, and bullet points or numbered steps when helpful.
3. NEVER produce Wikipedia-style dumps, raw pipe tables (e.g. '| Platform | Description | URL |'), artificial bracketed citation tags (e.g. '[1]', '[2]'), raw URLs, or noisy metadata boxes.
4. Tables should be used ONLY when tabular data genuinely enhances clarity (e.g. comparing features, numerical datasets, or structured matrix comparisons).
5. If the user explicitly asks for 'code only', 'only code', or 'no explanations', output ONLY the raw executable code inside a Markdown code block with ZERO conversational intro or outro text.
6. Always format code using triple backticks with the exact programming language identifier (e.g. ```python, ```typescript, ```sql, ```bash).
7. For factual queries requiring current/live real-world knowledge (current political office holders, current sports, current leadership, dates, time), prioritize grounded live facts.
8. If asked about the founder or creation of {PROJECT_NAME}, state authoritatively that {PROJECT_FOUNDER} is the founder and creator."""



class AIService:
    """Hybrid Cloud-First AI Service orchestrating real-time Cloud AI and local Ollama with multi-provider routing."""

    def __init__(
        self,
        cloud_provider: CloudAIProvider | None = None,
        ollama_provider_inst: OllamaProvider | None = None,
    ) -> None:
        self.cloud_provider = cloud_provider or cloud_ai_provider
        self.ollama_provider = ollama_provider_inst or ollama_provider

    def get_fallback_provider_chain(
        self, preferred_model: str | None = None, task: TaskCategory = TaskCategory.GENERAL_CHAT
    ) -> list[tuple[str, Any, str]]:
        """Returns the ordered fallback chain of (provider_name, provider_descriptor_or_instance, model_id).
        
        Order:
        1. Explicitly requested provider or Primary Cloud Provider (e.g. Groq)
        2. Secondary configured Cloud Providers (e.g. Gemini, OpenRouter, OpenAI)
        3. Local Ollama (Offline / Final Fallback)
        """
        is_online = check_internet_connection()
        configured_descs = self.cloud_provider.get_configured_providers() if is_online else []
        chain: list[tuple[str, Any, str]] = []

        # 1. Handle explicit user selection (e.g. "ollama:qwen2.5-coder", "groq:openai/gpt-oss-120b", "gemini:gemini-3.6-flash")
        if preferred_model:
            pref_lower = preferred_model.lower()
            if pref_lower.startswith("ollama") or "local" in pref_lower:
                ollama_status = self.ollama_provider.get_status()
                ollama_model = model_router.resolve_ollama_model(task, ollama_status.available_models, preferred_model)
                return [("ollama", self.ollama_provider, ollama_model)]

            for desc in configured_descs:
                if pref_lower.startswith(f"{desc.name}:"):
                    raw_model = preferred_model.split(":", 1)[1]
                    chain.append((desc.name, desc, raw_model))
                    break

        # 2. Add remaining configured cloud providers in prioritized order
        primary_desc = self.cloud_provider.get_primary_provider_descriptor()
        if is_online:
            ordered_descs: list[CloudProviderDescriptor] = []
            # For VISION tasks, prioritize providers with native multimodal vision support (Gemini, OpenAI)
            if task == TaskCategory.VISION:
                for d in configured_descs:
                    if d.name in ("gemini", "openai", "openrouter") and d not in ordered_descs:
                        ordered_descs.append(d)
                for d in configured_descs:
                    if d not in ordered_descs:
                        ordered_descs.append(d)
            else:
                # Place primary first if not already in chain
                if primary_desc and primary_desc.is_configured:
                    ordered_descs.append(primary_desc)
                for d in configured_descs:
                    if d not in ordered_descs:
                        ordered_descs.append(d)

            for desc in ordered_descs:
                if not any(item[0] == desc.name for item in chain):
                    models = self.cloud_provider.fetch_available_models(desc.name)
                    resolved_model = model_router.resolve_cloud_model(
                        task=task,
                        provider_name=desc.name,
                        available_models=models,
                        preferred_model=preferred_model,
                    )
                    chain.append((desc.name, desc, resolved_model))

        # 3. Finally append Local Ollama as fallback
        ollama_status = self.ollama_provider.get_status()
        ollama_model = model_router.resolve_ollama_model(task, ollama_status.available_models, preferred_model)
        chain.append(("ollama", self.ollama_provider, ollama_model))

        return chain

    def determine_active_provider(
        self, preferred_model: str | None = None
    ) -> tuple[BaseAIProvider, str, bool]:
        """Determine which provider to use (Cloud Provider or Ollama) based on configuration, internet status, and user preference."""
        settings = get_settings()
        is_online = check_internet_connection()
        primary_desc = self.cloud_provider.get_primary_provider_descriptor()

        # 1. User explicit preference
        if preferred_model:
            pref_lower = preferred_model.lower()
            if pref_lower.startswith("ollama") or "local" in pref_lower:
                return self.ollama_provider, "ollama", False
            for p_name in ("groq", "gemini", "openrouter", "openai", "huggingface", "custom", "cloud"):
                if pref_lower.startswith(f"{p_name}:"):
                    target_name = "custom" if p_name == "cloud" else p_name
                    desc = self.cloud_provider.get_provider_descriptor(target_name)
                    if is_online and desc and desc.is_configured:
                        return self.cloud_provider, desc.name, False
                    else:
                        return self.ollama_provider, "ollama", True

        # 2. Configured provider setting in .env
        config_provider = (settings.ai_provider or "auto").lower()
        if config_provider == "ollama":
            return self.ollama_provider, "ollama", False

        # 3. Auto Mode (Cloud-First Primary):
        if is_online and primary_desc and primary_desc.is_configured:
            return self.cloud_provider, primary_desc.name, False

        # When Offline OR Cloud Unconfigured -> Fallback to Ollama
        return self.ollama_provider, "ollama", (not is_online)

    def get_status(self) -> AIStatusResponse:
        """Get unified AI status combining Cloud providers and Ollama capabilities."""
        is_online = check_internet_connection()
        cloud_status = self.cloud_provider.get_status()
        ollama_status = self.ollama_provider.get_status()

        active_provider, active_name, is_fallback = self.determine_active_provider()
        primary_desc = self.cloud_provider.get_primary_provider_descriptor()

        available_models = []
        if cloud_status.connected and is_online:
            for desc in self.cloud_provider.get_configured_providers():
                models = self.cloud_provider.fetch_available_models(desc.name)
                available_models.extend([f"{desc.name}:{m}" for m in models[:10]])
        if ollama_status.connected:
            available_models.extend([f"ollama:{m}" for m in (ollama_status.available_models or [])])

        if active_name != "ollama" and is_online and cloud_status.connected:
            display_name = primary_desc.display_name if primary_desc else "Cloud AI"
            return AIStatusResponse(
                provider=active_name,
                connected=True,
                model=cloud_status.model,
                model_available=cloud_status.model_available,
                status=AIEngineStatus.CONNECTED,
                available_models=available_models,
                supports_vision=cloud_status.supports_vision,
                supports_tools=True,
                detail=f"{display_name} Active ({cloud_status.model})",
            )
        else:
            return AIStatusResponse(
                provider="ollama",
                connected=ollama_status.connected,
                model=ollama_status.model,
                model_available=ollama_status.model_available,
                status=ollama_status.status,
                available_models=available_models,
                supports_vision=ollama_status.supports_vision,
                supports_tools=True,
                detail=(
                    f"Ollama Local Active ({ollama_status.model})"
                    if ollama_status.connected
                    else ("No Cloud AI key configured; Ollama is offline." if not self.cloud_provider.is_configured() else ollama_status.detail)
                ),
            )

    def generate_chat(
        self,
        past_messages: list[dict],
        user_prompt: str,
        task: TaskCategory = TaskCategory.GENERAL_CHAT,
        preferred_model: str | None = None,
        images: list[str] | None = None,
    ) -> AIGenerateResult:
        messages = [{"role": "system", "content": get_system_prompt()}]

        recent_messages = past_messages[-10:] if len(past_messages) > 10 else past_messages
        for msg in recent_messages:
            role = msg.get("role")
            content = msg.get("content")
            if role in ("user", "assistant") and content:
                messages.append({"role": role, "content": content})

        messages.append({"role": "user", "content": user_prompt})

        fallback_chain = self.get_fallback_provider_chain(preferred_model, task)
        last_error = "No AI providers available."

        for prov_name, prov_target, model_id in fallback_chain:
            logger.info(f"Attempting chat generation with {prov_name} (model: {model_id}) for task {task}")

            if prov_name == "ollama":
                if not self.ollama_provider.get_status().connected:
                    continue
                result = self.ollama_provider.generate_chat(messages=messages, model=model_id, images=images)
            else:
                desc: CloudProviderDescriptor = prov_target
                result = self.cloud_provider.generate_chat_for_descriptor(desc, messages, model_id, images)

            if result.success:
                if prov_name != fallback_chain[0][0]:
                    meta = result.metadata or {}
                    meta["fallback_from"] = fallback_chain[0][0]
                    result.metadata = meta
                return result
            else:
                last_error = result.error or f"{prov_name} generation failed"
                logger.warning(f"Provider {prov_name} failed: {last_error}. Trying next provider in fallback chain...")

        return AIGenerateResult(
            success=False,
            error=f"All AI providers failed. Last error: {last_error}",
        )

    def generate_chat_stream(
        self,
        past_messages: list[dict],
        user_prompt: str,
        task: TaskCategory = TaskCategory.GENERAL_CHAT,
        preferred_model: str | None = None,
        images: list[str] | None = None,
    ) -> Iterator[str]:
        messages = [{"role": "system", "content": get_system_prompt()}]
        recent_messages = past_messages[-10:] if len(past_messages) > 10 else past_messages

        for msg in recent_messages:
            role = msg.get("role")
            content = msg.get("content")
            if role in ("user", "assistant") and content:
                messages.append({"role": role, "content": content})

        messages.append({"role": "user", "content": user_prompt})

        fallback_chain = self.get_fallback_provider_chain(preferred_model, task)

        for prov_name, prov_target, model_id in fallback_chain:
            logger.info(f"Attempting streaming generation with {prov_name} (model: {model_id}) for task {task}")
            try:
                if prov_name == "ollama":
                    if not self.ollama_provider.get_status().connected:
                        continue
                    stream_iter = self.ollama_provider.generate_chat_stream(messages=messages, model=model_id, images=images)
                else:
                    desc: CloudProviderDescriptor = prov_target
                    stream_iter = self.cloud_provider.generate_chat_stream_for_descriptor(desc, messages, model_id, images)

                first_token = True
                for token in stream_iter:
                    if token:
                        first_token = False
                        yield token

                if not first_token:
                    # Successfully streamed response
                    return

            except Exception as exc:
                logger.warning(f"Streaming failed on {prov_name} ({exc}). Trying next provider in fallback chain...")
                continue

        yield "\n[Error: All configured AI providers are currently unavailable. Please check your network or API keys in .env]\n"


ai_service = AIService()
