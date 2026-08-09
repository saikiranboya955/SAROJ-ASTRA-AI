from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "SarojAstra AI"
    app_env: str = "development"
    api_v1_prefix: str = "/api/v1"
    version: str = "0.1.0"

    database_url: str = "sqlite:///./sarojastra.db"

    secret_key: str = ""

    google_client_id: str = ""
    google_client_secret: str = ""

    ollama_base_url: str = ""
    web_search_api_key: str = ""

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
