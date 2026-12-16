from functools import lru_cache
import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    PROJECT_NAME: str = "CareerNavigator API"
    API_V1_PREFIX: str = "/api/v1"
    ENVIRONMENT: str = "development"

    DATABASE_URL: str = "postgresql+psycopg://postgres@localhost:5432/careernavigator"

    SECRET_KEY: str = "dev-secret-key-careernavigator-local-2026-change-in-prod"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    FRONTEND_ORIGIN: str = "http://localhost:5173"

    AI_PROVIDER: str = "gemini"
    AI_PROVIDER_API_KEY: str = ""
    AI_MODEL: str = "gemini-2.5-flash"

    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 5

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @property
    def cors_origins(self) -> List[str]:
        origins = [o.strip() for o in self.FRONTEND_ORIGIN.split(",") if o.strip()]
        return origins or ["http://localhost:5173"]

    @property
    def effective_upload_dir(self) -> str:
        if os.environ.get("VERCEL") and not self.UPLOAD_DIR.startswith("/tmp"):
            return "/tmp/uploads"
        return self.UPLOAD_DIR

    @property
    def normalized_database_url(self) -> str:
        url = self.DATABASE_URL or os.environ.get("POSTGRES_URL", "")
        if url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql+psycopg://", 1)
        elif url.startswith("postgresql://") and "+psycopg" not in url:
            url = url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
