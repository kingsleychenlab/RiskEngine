"""Pydantic request/response models for the RiskEngine API."""
from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


# --------------------------------------------------------------------------- #
# Portfolio & validation
# --------------------------------------------------------------------------- #
class PositionIn(BaseModel):
    ticker: str
    quantity: float
    purchase_price: float = Field(gt=0)
    sector: str = "Unclassified"


class ValidationResponse(BaseModel):
    valid: bool
    positions: list[PositionIn] = []
    errors: list[str] = []
    warnings: list[str] = []


# --------------------------------------------------------------------------- #
# Analysis
# --------------------------------------------------------------------------- #
class AnalysisConfig(BaseModel):
    data_mode: Literal["auto", "local"] = "auto"
    start: str | None = None
    end: str | None = None
    benchmark: str | None = "SPY"
    risk_free_rate: float = 0.04
    mc_simulations: int = Field(default=50_000, ge=1_000, le=500_000)
    mc_horizon: int = Field(default=1, ge=1, le=252)
    mc_seed: int = 42
    # Local mode: raw CSV text of historical prices (wide or long format).
    price_csv: str | None = None
    # Local mode: raw CSV text of benchmark prices (optional).
    benchmark_csv: str | None = None


class AnalyzeRequest(BaseModel):
    positions: list[PositionIn]
    config: AnalysisConfig = AnalysisConfig()
    save: bool = False
    name: str | None = None


class AnalyzeResponse(BaseModel):
    run_id: int | None = None
    result: dict[str, Any]


# --------------------------------------------------------------------------- #
# Stress testing
# --------------------------------------------------------------------------- #
class ScenarioInfo(BaseModel):
    key: str
    name: str
    description: str
    shocks: dict[str, float]


class StressRequest(BaseModel):
    positions: list[PositionIn]
    scenario_keys: list[str] = []
    custom_shocks: dict[str, float] | None = None
    custom_name: str = "Custom Scenario"
    # Optional latest prices for accurate market values in local mode.
    latest_prices: dict[str, float] | None = None


class StressResponse(BaseModel):
    results: list[dict[str, Any]]


# --------------------------------------------------------------------------- #
# Saved runs
# --------------------------------------------------------------------------- #
class RunSummary(BaseModel):
    id: int
    name: str
    created_at: str
    source: str | None = None
    n_assets: int | None = None
    current_value: float | None = None
    ann_return: float | None = None
    ann_vol: float | None = None
    sharpe: float | None = None
    max_drawdown: float | None = None
    var_95: float | None = None
    es_95: float | None = None


class SaveRunRequest(BaseModel):
    name: str
    positions: list[PositionIn]
    config: AnalysisConfig
    result: dict[str, Any]
