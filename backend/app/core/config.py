from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        # Resolve this relative to the backend package, not the command's
        # working directory. This keeps `uvicorn` working from either the
        # repository root or the backend directory.
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "SarojAstra AI"
    app_env: str = "development"
    api_v1_prefix: str = "/api/v1"
    version: str = "0.1.0"

    database_url: str = "sqlite:///./sarojastra.db"

    secret_key: str = "dev-secret-change-in-production"
    jwt_secret_key: str = ""
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60

    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/api/v1/auth/google/callback"

    github_client_id: str = ""
    github_client_secret: str = ""
    github_redirect_uri: str = "http://localhost:8000/api/v1/auth/github/callback"

    frontend_url: str = "http://localhost:5173"

    # Local Ollama Provider settings
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5-coder:7b"
    ollama_timeout_seconds: int = 180
    ollama_embedding_model: str = ""
    ollama_embedding_timeout_seconds: int = 30

    # Multi-Provider Cloud AI Configuration (Groq, OpenRouter, Gemini, OpenAI, Hugging Face, Custom)
    ai_provider: str = "auto"  # auto | groq | openrouter | gemini | openai | huggingface | custom | ollama
    cloud_provider: str = "auto"  # auto | groq | openrouter | gemini | openai | huggingface | custom

    # 1. Groq (High-Speed Free Tier LLM Inference)
    groq_api_key: str = ""
    groq_base_url: str = "https://api.groq.com/openai/v1"
    groq_model: str = "openai/gpt-oss-120b"
    groq_fast_model: str = "openai/gpt-oss-20b"
    groq_reasoning_model: str = "openai/gpt-oss-120b"
    groq_coding_model: str = "qwen/qwen3.8-27b"
    groq_vision_model: str = "groq/compound"

    # 2. OpenRouter (Multi-Model & Free Tier Router)
    openrouter_api_key: str = ""
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    openrouter_model: str = "meta-llama/llama-3.3-70b-instruct:free"
    openrouter_fast_model: str = "google/gemini-2.0-flash-exp:free"
    openrouter_reasoning_model: str = "deepseek/deepseek-r1:free"
    openrouter_coding_model: str = "qwen/qwen-2.5-coder-32b-instruct:free"

    # 3. Google Gemini (Native multimodal vision & reasoning via OpenAI-compatible endpoint)
    gemini_api_key: str = ""
    google_api_key: str = ""  # fallback synonym
    gemini_base_url: str = "https://generativelanguage.googleapis.com/v1beta/openai"
    gemini_model: str = "gemini-3.6-flash"
    gemini_fast_model: str = "gemini-3.1-flash-lite"
    gemini_reasoning_model: str = "gemini-3.6-flash"
    gemini_vision_model: str = "gemini-3.6-flash"

    # 4. OpenAI (Standard OpenAI GPT-4o / GPT-4o-mini)
    openai_api_key: str = ""
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"
    openai_fast_model: str = "gpt-4o-mini"
    openai_reasoning_model: str = "gpt-4o"
    openai_coding_model: str = "gpt-4o"
    openai_vision_model: str = "gpt-4o"

    # 5. Hugging Face Inference
    huggingface_api_key: str = ""
    huggingface_base_url: str = "https://api-inference.huggingface.co/v1"
    huggingface_model: str = "meta-llama/Llama-3.3-70B-Instruct"

    # 6. Generic / Custom OpenAI-Compatible Cloud Endpoint
    cloud_api_key: str = ""
    cloud_base_url: str = "https://api.openai.com/v1"
    cloud_model: str = "gpt-4o-mini"
    cloud_fast_model: str = "gpt-4o-mini"
    cloud_reasoning_model: str = "gpt-4o"
    cloud_coding_model: str = "gpt-4o"
    cloud_vision_model: str = "gpt-4o-mini"
    cloud_timeout_seconds: int = 45

    # Image Generation Provider settings
    image_gen_provider: str = "auto"  # auto | openai | gemini | together
    image_gen_api_key: str = ""
    image_gen_model: str = "gpt-image-2.5-flare"
    together_api_key: str = ""

    web_search_api_key: str = ""
    web_search_timeout_seconds: int = 8
    web_search_max_results: int = 4

    chat_history_message_limit: int = 10
    chat_history_character_limit: int = 12000
    chat_context_character_limit: int = 16000

    document_max_upload_bytes: int = 25 * 1024 * 1024
    rag_chunk_size: int = 900
    rag_chunk_overlap: int = 120
    rag_top_k: int = 15

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174"

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    email_from: str = ""
    smtp_use_tls: bool = True
    smtp_timeout_seconds: int = 15
    password_reset_token_expire_minutes: int = 30

    @property
    def generated_assets_dir(self) -> Path:
        return BACKEND_DIR / "data" / "generated_images"

    @property
    def effective_jwt_secret(self) -> str:
        return (self.jwt_secret_key or self.secret_key).strip() or "sarojastra-production-grade-session-secret-key-2026-v1"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def google_oauth_configured(self) -> bool:
        return bool(self.google_client_id and self.google_client_secret and self.google_redirect_uri)

    @property
    def github_oauth_configured(self) -> bool:
        return bool(self.github_client_id and self.github_client_secret and self.github_redirect_uri)

    @property
    def email_configured(self) -> bool:
        return bool(self.smtp_host and self.email_from)

    @property
    def effective_gemini_key(self) -> str:
        return (self.gemini_api_key or self.google_api_key).strip()

    @property
    def configured_cloud_providers(self) -> list[str]:
        """Returns list of configured cloud providers in order of preference."""
        providers = []
        if self.groq_api_key.strip():
            providers.append("groq")
        if self.effective_gemini_key:
            providers.append("gemini")
        if self.openrouter_api_key.strip():
            providers.append("openrouter")
        if self.openai_api_key.strip():
            providers.append("openai")
        if self.huggingface_api_key.strip():
            providers.append("huggingface")
        if self.cloud_api_key.strip() and "custom" not in providers:
            providers.append("custom")
        return providers


    @property
    def primary_cloud_provider(self) -> str | None:
        """Determines the primary cloud provider to use based on configuration."""
        explicit = (self.cloud_provider or self.ai_provider or "auto").lower()
        if explicit in ("groq", "openrouter", "gemini", "openai", "huggingface", "custom"):
            return explicit
        configured = self.configured_cloud_providers
        return configured[0] if configured else None

    @property
    def cloud_configured(self) -> bool:
        """Returns True if any cloud AI provider is configured."""
        return len(self.configured_cloud_providers) > 0

    @property
    def image_gen_configured(self) -> bool:
        """Returns True when at least one real image-generation provider credential is configured."""
        return bool(
            self.openai_api_key.strip()
            or self.image_gen_api_key.strip()
            or self.effective_gemini_key
            or self.together_api_key.strip()
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
