"""Application configuration loaded from environment variables."""
from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Centralized application settings."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # App
    app_name: str = "InsightIQ"
    app_env: str = "development"
    api_v1_prefix: str = "/api/v1"

    # Storage
    storage_path: str = "./storage"
    max_upload_mb: int = 100

    # Database
    database_url: str = "sqlite:///./insightiq.db"

    # CORS
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    # AI Provider — see app/services/ai/README.md for architecture details.
    # Which provider to use. Supported: "gemini" (default, free tier), "openai", "anthropic".
    ai_provider: str = "gemini"
    ai_temperature: float = 0.4
    ai_max_tokens: int = 1536

    # Google Gemini (default — https://aistudio.google.com/apikey for a free key)
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash"

    # OpenAI (optional alternative — only used if AI_PROVIDER=openai)
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"

    # Anthropic (optional alternative — only used if AI_PROVIDER=anthropic)
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-3-5-haiku-latest"

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def raw_dir(self) -> Path:
        p = Path(self.storage_path) / "raw"
        p.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def cleaned_dir(self) -> Path:
        p = Path(self.storage_path) / "cleaned"
        p.mkdir(parents=True, exist_ok=True)
        return p


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
