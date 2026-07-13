"""Stress, exposure, drawdown-analysis, and backtest tests."""
from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from app.risk import drawdown
from app.services import backtest, exposure
from app.stress import engine, scenarios


# --- stress ---------------------------------------------------------------- #
def test_market_shock_applied():
    positions = [{"ticker": "AAA", "sector": "Technology", "market_value": 1000.0}]
    scen = scenarios.Scenario("t", "T", "d", {"Market": -0.10})
    res = engine.run_stress(scen, positions)
    assert res.total_loss == pytest.approx(-100.0)
    assert res.stressed_value == pytest.approx(900.0)
    assert res.pct_change == pytest.approx(-0.10)


def test_sector_shock_overrides_market():
    positions = [
        {"ticker": "AAA", "sector": "Technology", "market_value": 1000.0},
        {"ticker": "BBB", "sector": "Energy", "market_value": 1000.0},
    ]
    scen = scenarios.Scenario("t", "T", "d", {"Market": -0.10, "Technology": -0.30})
    res = engine.run_stress(scen, positions)
    losses = {a.ticker: a.loss for a in res.asset_losses}
    assert losses["AAA"] == pytest.approx(-300.0)  # sector override
    assert losses["BBB"] == pytest.approx(-100.0)  # market default


def test_all_builtin_scenarios_present():
    assert len(scenarios.list_scenarios()) == 10


def test_custom_stress_runs():
    positions = [{"ticker": "AAA", "sector": "Energy", "market_value": 500.0}]
    res = engine.run_custom_stress({"Energy": 0.08}, positions)
    assert res.total_loss == pytest.approx(40.0)
    assert res.is_estimate


# --- exposure -------------------------------------------------------------- #
def test_equal_positions_hhi_and_effective_holdings():
    positions = [
        {"ticker": "AAA", "sector": "Tech", "market_value": 500.0},
        {"ticker": "BBB", "sector": "Energy", "market_value": 500.0},
    ]
    exp = exposure.analyze_exposure(positions)
    assert exp.hhi == pytest.approx(0.5)
    assert exp.effective_holdings == pytest.approx(2.0)
    assert exp.gross_exposure == pytest.approx(1000.0)
    assert exp.net_exposure == pytest.approx(1000.0)


def test_long_short_exposure():
    positions = [
        {"ticker": "AAA", "sector": "Tech", "market_value": 800.0},
        {"ticker": "BBB", "sector": "Energy", "market_value": -300.0},
    ]
    exp = exposure.analyze_exposure(positions)
    assert exp.long_exposure == pytest.approx(800.0)
    assert exp.short_exposure == pytest.approx(-300.0)
    assert exp.gross_exposure == pytest.approx(1100.0)
    assert exp.net_exposure == pytest.approx(500.0)


# --- drawdown analysis ----------------------------------------------------- #
def test_drawdown_period_detection():
    idx = pd.bdate_range("2021-01-01", periods=6)
    r = pd.Series([0.1, -0.2, -0.1, 0.05, 0.4, 0.0], index=idx)
    analysis = drawdown.analyze_drawdowns(r, top_n=5)
    assert analysis.max_drawdown < 0
    assert len(analysis.top_periods) >= 1
    worst = analysis.top_periods[0]
    assert worst.depth == pytest.approx(analysis.max_drawdown, rel=1e-9)


# --- backtest -------------------------------------------------------------- #
def test_kupiec_accepts_well_calibrated_model():
    rng = np.random.default_rng(0)
    idx = pd.bdate_range("2015-01-01", periods=2000)
    r = pd.Series(rng.normal(0.0, 0.01, 2000), index=idx)
    res = backtest.backtest_var(r, confidence=0.95, window=250)
    # Breach rate should be close to 5% and Kupiec should not reject at 5%.
    assert 0.03 < res.breach_rate < 0.08
    assert not res.kupiec_reject
    assert res.traffic_light in {"green", "yellow"}


def test_backtest_handles_short_series():
    idx = pd.bdate_range("2021-01-01", periods=10)
    r = pd.Series(np.zeros(10), index=idx)
    res = backtest.backtest_var(r, confidence=0.95, window=250)
    assert res.observations == 0
    assert res.breaches == 0
