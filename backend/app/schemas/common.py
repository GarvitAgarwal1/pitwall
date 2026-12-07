"""Common schemas for PitWall API."""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = "ok"
    app: str = "PitWall"
    version: str = "2.0.0"
    current_season: int = 2026
    upcoming_season: int = 2027


class ReadinessResponse(BaseModel):
    status: str = "ready"
    database_ok: bool = True
    database_backend: str = "sqlite"
    cache_backend: str = "sqlite"


class RootResponse(BaseModel):
    message: str = "Welcome to PitWall API"
    status: str = "online"
    api_version: str = "v1"


class ErrorResponse(BaseModel):
    detail: str
