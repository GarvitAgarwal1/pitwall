"""Centralized Pitwall Application Configuration (Pydantic BaseSettings)."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any, List
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Anchored filesystem paths so DB/data locations are invariant to CWD
BACKEND_DIR: Path = Path(__file__).resolve().parents[2]
REPO_ROOT_DIR: Path = BACKEND_DIR.parent
DATA_DIR: Path = BACKEND_DIR / "data"
SEED_DATA_DIR: Path = BACKEND_DIR / "app" / "data"
DEFAULT_SQLITE_PATH: Path = DATA_DIR / "pitwall.db"
DEFAULT_SQLITE_URL: str = f"sqlite+aiosqlite:///{DEFAULT_SQLITE_PATH.as_posix()}"


class Settings(BaseSettings):
    """Application settings loaded from environment variables and .env files."""

    model_config = SettingsConfigDict(
        env_file=(str(REPO_ROOT_DIR / ".env"), str(BACKEND_DIR / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    APP_NAME: str = Field(default="PitWall")
    APP_VERSION: str = Field(default="2.0.0")
    ENVIRONMENT: str = Field(default="development")
    DEBUG: bool = Field(default=False)
    LOG_LEVEL: str = Field(default="INFO")

    # Temporal Season Resolution
    MIN_HISTORICAL_SEASON: int = Field(default=1950)
    CURRENT_SEASON: int = Field(default=2026)
    UPCOMING_SEASON: int = Field(default=2027)
    MAX_SUPPORTED_SEASON: int = Field(default=2027)
    TELEMETRY_MIN_SEASON: int = Field(default=2023)
    OFF_SEASON_MODE: bool = Field(default=True)

    # Database
    DATABASE_URL: str = Field(default=DEFAULT_SQLITE_URL)
    SQLITE_WAL_MODE: bool = Field(default=True)
    AUTO_CREATE_TABLES: bool = Field(default=False)

    # Cache (memory | sqlite | redis)
    CACHE_BACKEND: str = Field(default="sqlite")
    REDIS_URL: str = Field(default="redis://localhost:6379/0")

    # Upstream Motorsport APIs
    OPENF1_BASE_URL: str = Field(default="https://api.openf1.org/v1")
    JOLPICA_BASE_URL: str = Field(default="https://api.jolpi.ca/ergast/f1")

    # Security / CORS
    CORS_ORIGINS: List[str] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
        ]
    )

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def _ensure_anchored_db(cls, value: Any) -> str:
        if not value or not str(value).strip():
            return DEFAULT_SQLITE_URL
        raw = str(value).strip()
        # Prevent relative ./pitwall.db paths from spawning extra DB files by CWD
        if raw in ("sqlite+aiosqlite:///./pitwall.db", "sqlite:///./pitwall.db"):
            return DEFAULT_SQLITE_URL
        return raw

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _parse_cors_origins(cls, value: Any) -> List[str]:
        if isinstance(value, list):
            return [str(v).strip() for v in value if str(v).strip()]
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                try:
                    parsed = json.loads(raw)
                    if isinstance(parsed, list):
                        return [str(v).strip() for v in parsed if str(v).strip()]
                except json.JSONDecodeError:
                    pass
            return [item.strip() for item in raw.split(",") if item.strip()]
        return ["http://localhost:5173"]

    @property
    def is_sqlite(self) -> bool:
        return self.DATABASE_URL.startswith("sqlite")

    @property
    def sync_database_url(self) -> str:
        """Convert async DB URL to sync driver URL for Alembic/CLI usage if needed."""
        url = self.DATABASE_URL
        if url.startswith("sqlite+aiosqlite:///"):
            return url.replace("sqlite+aiosqlite:///", "sqlite:///")
        if url.startswith("postgresql+asyncpg://"):
            return url.replace("postgresql+asyncpg://", "postgresql://")
        return url


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached singleton Settings instance."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    return Settings()


settings = get_settings()
