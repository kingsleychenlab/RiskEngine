"""FastAPI route definitions for RiskEngine."""
from __future__ import annotations

import pandas as pd
from fastapi import APIRouter, File, HTTPException, Query, UploadFile
from fastapi.responses import PlainTextResponse

from ..core.config import get_settings
from ..database import db
from ..models.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    RunSummary,
    ScenarioInfo,
    StressRequest,
    StressResponse,
    ValidationResponse,
)
from ..services import analysis, market_data, reports, validation
from ..services.market_data import MarketDataError, PriceData
from ..stress import engine, scenarios

router = APIRouter()


# --------------------------------------------------------------------------- #
# Helpers
# --------------------------------------------------------------------------- #
def _load_price_data(tickers: list[str], cfg) -> PriceData:
    if cfg.data_mode == "local":
        if not cfg.price_csv:
            raise HTTPException(400, "Local data mode requires a price CSV.")
        try:
            return market_data.load_prices_from_csv(cfg.price_csv, tickers)
        except MarketDataError as exc:
            raise HTTPException(400, str(exc)) from exc
    try:
        return market_data.load_prices_auto(tickers, cfg.start, cfg.end)
    except MarketDataError as exc:
        raise HTTPException(502, str(exc)) from exc


def _benchmark_returns(cfg, portfolio_prices: PriceData) -> pd.Series | None:
    if not cfg.benchmark:
        return None
    bench = cfg.benchmark.upper()
    try:
        if cfg.data_mode == "local":
            # Benchmark can live in a dedicated CSV or the main price CSV.
            source_csv = cfg.benchmark_csv or cfg.price_csv
            if not source_csv:
                return None
            pdata = market_data.load_prices_from_csv(source_csv, [bench])
            if bench not in pdata.prices.columns:
                return None
            series = pdata.prices[bench]
        else:
            pdata = market_data.load_prices_auto([bench], cfg.start, cfg.end)
            if bench not in pdata.prices.columns:
                return None
            series = pdata.prices[bench]
    except MarketDataError:
        return None
    return series.pct_change().dropna()


# --------------------------------------------------------------------------- #
# Health & sample data
# --------------------------------------------------------------------------- #
@router.get("/health")
def health() -> dict:
    return {"status": "ok", "app": get_settings().app_name}


@router.get("/sample-portfolio")
def sample_portfolio() -> ValidationResponse:
    path = get_settings().sample_data_dir / "sample_portfolio.csv"
    if not path.exists():
        raise HTTPException(404, "Sample portfolio not found.")
    result = validation.validate_portfolio_csv(path.read_text())
    return ValidationResponse(
        valid=result.valid,
        positions=result.positions_as_dicts,  # type: ignore[arg-type]
        errors=result.errors,
        warnings=result.warnings,
    )


@router.get("/sample-prices", response_class=PlainTextResponse)
def sample_prices() -> str:
    path = get_settings().sample_data_dir / "sample_prices.csv"
    if not path.exists():
        raise HTTPException(404, "Sample price file not found.")
    return path.read_text()


# --------------------------------------------------------------------------- #
# Validation
# --------------------------------------------------------------------------- #
@router.post("/validate")
async def validate_upload(file: UploadFile = File(...)) -> ValidationResponse:
    content = (await file.read()).decode("utf-8", errors="replace")
    result = validation.validate_portfolio_csv(content)
    return ValidationResponse(
        valid=result.valid,
        positions=result.positions_as_dicts,  # type: ignore[arg-type]
        errors=result.errors,
        warnings=result.warnings,
    )


# --------------------------------------------------------------------------- #
# Analysis
# --------------------------------------------------------------------------- #
@router.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest) -> AnalyzeResponse:
    positions = [p.model_dump() for p in req.positions]
    if not positions:
        raise HTTPException(400, "No positions provided.")
    tickers = [p["ticker"].upper() for p in positions]

    price_data = _load_price_data(tickers, req.config)
    bench_ret = _benchmark_returns(req.config, price_data)

    try:
        result = analysis.run_full_analysis(
            positions=positions,
            price_data=price_data,
            benchmark_returns=bench_ret,
            risk_free_rate=req.config.risk_free_rate,
            mc_simulations=req.config.mc_simulations,
            mc_horizon=req.config.mc_horizon,
            mc_seed=req.config.mc_seed,
        )
    except analysis.AnalysisError as exc:
        raise HTTPException(400, str(exc)) from exc

    run_id = None
    if req.save:
        run_id = db.save_run(
            name=req.name or "Untitled run",
            positions=positions,
            config=req.config.model_dump(exclude={"price_csv", "benchmark_csv"}),
            result=result,
        )
    return AnalyzeResponse(run_id=run_id, result=result)


# --------------------------------------------------------------------------- #
# Stress testing
# --------------------------------------------------------------------------- #
@router.get("/scenarios", response_model=list[ScenarioInfo])
def get_scenarios() -> list[ScenarioInfo]:
    return [
        ScenarioInfo(key=s.key, name=s.name, description=s.description, shocks=s.shocks)
        for s in scenarios.list_scenarios()
    ]


@router.post("/stress", response_model=StressResponse)
def run_stress(req: StressRequest) -> StressResponse:
    positions = [p.model_dump() for p in req.positions]
    if not positions:
        raise HTTPException(400, "No positions provided.")

    # Market values: prefer supplied latest prices, else fall back to purchase price.
    latest = {k.upper(): v for k, v in (req.latest_prices or {}).items()}
    stress_positions = []
    for p in positions:
        price = latest.get(p["ticker"].upper(), p["purchase_price"])
        stress_positions.append(
            {
                "ticker": p["ticker"].upper(),
                "sector": p.get("sector") or "Unclassified",
                "market_value": float(p["quantity"]) * float(price),
            }
        )

    from dataclasses import asdict

    results = []
    for key in req.scenario_keys:
        scenario = scenarios.get_scenario(key)
        if scenario is None:
            continue
        results.append(asdict(engine.run_stress(scenario, stress_positions)))
    if req.custom_shocks:
        results.append(
            asdict(engine.run_custom_stress(req.custom_shocks, stress_positions, req.custom_name))
        )
    if not results:
        raise HTTPException(400, "No valid scenarios selected.")
    return StressResponse(results=results)


# --------------------------------------------------------------------------- #
# Saved runs
# --------------------------------------------------------------------------- #
@router.get("/runs", response_model=list[RunSummary])
def list_runs() -> list[RunSummary]:
    return [RunSummary(**r) for r in db.list_runs()]


@router.get("/runs/{run_id}")
def get_run(run_id: int) -> dict:
    run = db.get_run(run_id)
    if run is None:
        raise HTTPException(404, "Run not found.")
    return run


@router.delete("/runs/{run_id}")
def delete_run(run_id: int) -> dict:
    ok = db.delete_run(run_id)
    if not ok:
        raise HTTPException(404, "Run not found.")
    return {"deleted": run_id}


@router.get("/runs/{run_id}/export")
def export_run(run_id: int, fmt: str = Query("json", pattern="^(json|csv)$")):
    run = db.get_run(run_id)
    if run is None:
        raise HTTPException(404, "Run not found.")
    if fmt == "csv":
        content = reports.to_csv(run["result"], run["name"])
        return PlainTextResponse(
            content,
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="run_{run_id}.csv"'},
        )
    content = reports.to_json(run["result"], run["name"])
    return PlainTextResponse(
        content,
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="run_{run_id}.json"'},
    )
