"""Application configuration loaded from environment variables."""
from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

# Repository layout: <repo>/backend/app/core/config.py -> repo root is parents[3].
_BACKEND_DIR = Path(__file__).resolve().parents[2]
_REPO_ROOT = _BACKEND_DIR.parent


class Settings:
    """Runtime settings. Values can be overridden via environment variables."""

    def __init__(self) -> None:
        self.app_name: str = "RiskEngine"
        self.api_prefix: str = "/api"

        # Data + persistence locations (kept inside the repo so the app is
        # fully self-contained and runnable with zero external services).
        self.data_dir: Path = Path(os.getenv("RISKENGINE_DATA_DIR", str(_BACKEND_DIR / "data")))
        self.cache_dir: Path = self.data_dir / "cache"
        self.database_path: Path = Path(
            os.getenv("RISKENGINE_DB_PATH", str(self.data_dir / "riskengine.db"))
        )
        self.sample_data_dir: Path = Path(
            os.getenv("RISKENGINE_SAMPLE_DIR", str(_REPO_ROOT / "sample_data"))
        )

        # Market data behaviour. Auto mode uses yfinance; when disabled or
        # unavailable the app falls back to local CSV price files.
        self.enable_yfinance: bool = os.getenv("RISKENGINE_ENABLE_YFINANCE", "1") == "1"
        self.cache_ttl_hours: int = int(os.getenv("RISKENGINE_CACHE_TTL_HOURS", "12"))

        # CORS origins for the Vite dev server.
        self.cors_origins: list[str] = os.getenv(
            "RISKENGINE_CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173",
        ).split(",")

        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.cache_dir.mkdir(parents=True, exist_ok=True)


@lru_cache
def get_settings() -> Settings:
    return Settings()
