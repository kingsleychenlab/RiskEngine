"""Full-portfolio analysis orchestrator.

Ties together returns, metrics, VaR, Monte Carlo, risk contribution, drawdown,
exposure, and backtesting into a single JSON-serializable result payload that
the API returns and the database persists. Nothing here fabricates values.
"""
from __future__ import annotations

import time
from dataclasses import asdict

import numpy as np
import pandas as pd

from ..core.constants import (
    DEFAULT_RISK_FREE_RATE,
    SUPPORTED_CONFIDENCE_LEVELS,
    SUPPORTED_HOLDING_PERIODS,
)
from ..risk import contribution, drawdown, metrics, monte_carlo, returns, var
from ..services import backtest, exposure
from .market_data import PriceData


class AnalysisError(Exception):
    pass


def _series_to_records(s: pd.Series, value_key: str) -> list[dict]:
    return [
        {"date": str(idx.date()), value_key: (None if pd.isna(v) else float(v))}
        for idx, v in s.items()
    ]


def run_full_analysis(
    positions: list[dict],
    price_data: PriceData,
    benchmark_returns: pd.Series | None = None,
    risk_free_rate: float = DEFAULT_RISK_FREE_RATE,
    mc_simulations: int = 50_000,
    mc_horizon: int = 1,
    mc_seed: int = 42,
) -> dict:
    """Run the complete analysis pipeline and return a serializable dict."""
    t0 = time.perf_counter()
    prices = price_data.prices
    if prices.empty:
        raise AnalysisError("No price history available for analysis.")

    pos_tickers = [p["ticker"].upper() for p in positions]
    available = [t for t in pos_tickers if t in prices.columns]
    missing = [t for t in pos_tickers if t not in prices.columns]
    if not available:
        raise AnalysisError(
            f"None of the portfolio tickers have price history: {', '.join(pos_tickers)}."
        )

    pos_by_ticker = {p["ticker"].upper(): p for p in positions}
    quantities = pd.Series({t: float(pos_by_ticker[t]["quantity"]) for t in available})
    prices = prices[available].dropna(how="all")

    # --- returns & weights -------------------------------------------------- #
    asset_ret = returns.asset_simple_returns(prices)
    value_series = returns.portfolio_value_series(prices, quantities)
    port_ret = returns.portfolio_returns_from_value(value_series)
    if len(port_ret) < 2:
        raise AnalysisError("Not enough overlapping price history to compute returns.")
    weights = returns.current_weights(prices, quantities)
    mkt_values = returns.market_values(prices, quantities)
    current_value = float(mkt_values.sum())

    latest_prices = prices.ffill().iloc[-1]

    # --- positions detail --------------------------------------------------- #
    position_details = []
    cost_basis_total = 0.0
    for t in available:
        p = pos_by_ticker[t]
        qty = float(p["quantity"])
        latest = float(latest_prices[t])
        mv = qty * latest
        cost = qty * float(p["purchase_price"])
        cost_basis_total += cost
        position_details.append(
            {
                "ticker": t,
                "sector": p.get("sector") or "Unclassified",
                "quantity": qty,
                "purchase_price": float(p["purchase_price"]),
                "latest_price": latest,
                "market_value": mv,
                "weight": float(weights[t]),
                "pnl": mv - cost,
                "pnl_pct": (mv - cost) / cost if cost else 0.0,
            }
        )

    # --- summary metrics ---------------------------------------------------- #
    summary = metrics.summary_metrics(port_ret, benchmark_returns, risk_free_rate)

    # --- covariance / mean for VaR, MC, contribution ------------------------ #
    aligned_ret = asset_ret[available].dropna()
    mean_daily = aligned_ret.mean().values
    cov_daily = aligned_ret.cov().values
    w = weights.reindex(available).values

    # --- VaR grid + ES ------------------------------------------------------ #
    port_ret_arr = port_ret.values
    grid = var.var_grid(port_ret_arr, SUPPORTED_CONFIDENCE_LEVELS, SUPPORTED_HOLDING_PERIODS)
    var_grid_out = [asdict(r) for r in grid]

    # --- Monte Carlo -------------------------------------------------------- #
    mc = monte_carlo.simulate_portfolio(
        mean_daily=mean_daily,
        cov_daily=cov_daily,
        weights=w,
        n_simulations=mc_simulations,
        horizon_days=mc_horizon,
        seed=mc_seed,
        confidences=SUPPORTED_CONFIDENCE_LEVELS,
    )
    mc_out = {
        "n_simulations": mc.n_simulations,
        "horizon_days": mc.horizon_days,
        "seed": mc.seed,
        "mean_return": mc.mean_return,
        "median_return": mc.median_return,
        "std_return": mc.std_return,
        "loss_probability": mc.loss_probability,
        "best_case": mc.best_case,
        "worst_case": mc.worst_case,
        "var": mc.var,
        "expected_shortfall": mc.expected_shortfall,
        "histogram": mc.histogram,
    }

    # --- risk contribution (95%, 1-day historical VaR reference) ------------ #
    ref_var = var.historical_var(port_ret_arr, 0.95, 1).var
    rc = contribution.risk_contributions(available, w, cov_daily, portfolio_var=ref_var)
    rc_out = asdict(rc)

    # --- drawdown ----------------------------------------------------------- #
    dd = drawdown.analyze_drawdowns(port_ret, top_n=5)
    dd_out = {
        "max_drawdown": dd.max_drawdown,
        "series": _series_to_records(dd.drawdown_series, "drawdown"),
        "top_periods": [asdict(p) for p in dd.top_periods],
    }

    # --- exposure ----------------------------------------------------------- #
    exp_positions = [
        {"ticker": d["ticker"], "sector": d["sector"], "market_value": d["market_value"]}
        for d in position_details
    ]
    exp = exposure.analyze_exposure(exp_positions)
    exp_out = asdict(exp)

    # --- backtest (rolling 95% historical VaR) ------------------------------ #
    bt = backtest.backtest_var(port_ret, confidence=0.95, window=min(252, len(port_ret) // 2))
    bt_out = asdict(bt)

    # --- correlation / covariance matrices (annualized cov) ----------------- #
    corr = metrics.correlation_matrix(aligned_ret).round(4)
    cov_ann = metrics.covariance_matrix(aligned_ret, annualized=True).round(6)

    # --- time series for charts --------------------------------------------- #
    cum = returns.cumulative_returns(port_ret)
    performance = [
        {"date": str(idx.date()), "portfolio": float(v)} for idx, v in cum.items()
    ]
    if benchmark_returns is not None and len(benchmark_returns) > 1:
        _, bench_aligned = returns.align_returns(port_ret, benchmark_returns)
        bench_cum = returns.cumulative_returns(bench_aligned)
        bench_map = {str(idx.date()): float(v) for idx, v in bench_cum.items()}
        for row in performance:
            if row["date"] in bench_map:
                row["benchmark"] = bench_map[row["date"]]

    roll_vol = metrics.rolling_volatility(port_ret, window=21).dropna()
    roll_sharpe = metrics.rolling_sharpe(port_ret, window=63, annual_rf=risk_free_rate).dropna()
    hist_counts, hist_edges = np.histogram(port_ret_arr, bins=50)

    timeseries = {
        "performance": performance,
        "returns": _series_to_records(port_ret, "ret"),
        "drawdown": dd_out["series"],
        "rolling_volatility": _series_to_records(roll_vol, "vol"),
        "rolling_sharpe": _series_to_records(roll_sharpe, "sharpe"),
        "return_distribution": {"bins": hist_edges.tolist(), "counts": hist_counts.tolist()},
    }

    runtime = time.perf_counter() - t0

    return {
        "meta": {
            "source": price_data.source,
            "start": str(port_ret.index.min().date()),
            "end": str(port_ret.index.max().date()),
            "n_assets": len(available),
            "n_observations": int(len(port_ret)),
            "missing_tickers": missing,
            "benchmark": bool(benchmark_returns is not None and len(benchmark_returns) > 1),
            "risk_free_rate": risk_free_rate,
            "runtime_seconds": round(runtime, 4),
        },
        "portfolio": {
            "current_value": current_value,
            "cost_basis": cost_basis_total,
            "total_pnl": current_value - cost_basis_total,
            "total_pnl_pct": (current_value - cost_basis_total) / cost_basis_total
            if cost_basis_total
            else 0.0,
            "positions": position_details,
        },
        "metrics": summary,
        "var": {"grid": var_grid_out, "monte_carlo": mc_out},
        "risk_contribution": rc_out,
        "drawdown": dd_out,
        "exposure": exp_out,
        "backtest": bt_out,
        "correlation": {"tickers": list(corr.columns), "matrix": corr.values.tolist()},
        "covariance": {"tickers": list(cov_ann.columns), "matrix": cov_ann.values.tolist()},
        "timeseries": timeseries,
    }
