"""Return & risk-metric tests with hand-computable results."""
from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from app.core.constants import TRADING_DAYS_PER_YEAR
from app.risk import metrics, returns


def test_annualized_return_constant():
    r = pd.Series([0.001] * 252)
    expected = (1.001) ** TRADING_DAYS_PER_YEAR - 1
    assert metrics.annualized_return(r) == pytest.approx(expected, rel=1e-9)


def test_annualized_vol_constant_is_zero():
    r = pd.Series([0.01] * 100)
    assert metrics.annualized_volatility(r) == pytest.approx(0.0, abs=1e-12)


def test_annualized_vol_matches_std():
    rng = np.random.default_rng(0)
    r = pd.Series(rng.normal(0, 0.02, 1000))
    expected = np.std(r.values, ddof=1) * np.sqrt(TRADING_DAYS_PER_YEAR)
    assert metrics.annualized_volatility(r) == pytest.approx(expected, rel=1e-12)


def test_sharpe_formula():
    rng = np.random.default_rng(1)
    r = pd.Series(rng.normal(0.001, 0.01, 1000))
    expected = np.mean(r.values) / np.std(r.values, ddof=1) * np.sqrt(TRADING_DAYS_PER_YEAR)
    assert metrics.sharpe_ratio(r, annual_rf=0.0) == pytest.approx(expected, rel=1e-9)


def test_max_drawdown_known():
    # wealth: 1 -> 1.1 -> 0.88 ; peak 1.1, trough 0.88 -> dd = -0.2
    r = pd.Series([0.1, -0.2])
    assert metrics.max_drawdown(r) == pytest.approx(-0.2, rel=1e-12)


def test_max_drawdown_monotonic_up_is_zero():
    r = pd.Series([0.01, 0.02, 0.005, 0.03])
    assert metrics.max_drawdown(r) == pytest.approx(0.0, abs=1e-12)


def test_sortino_only_penalizes_downside():
    # No negative returns -> downside deviation 0 -> ratio 0 by convention.
    r = pd.Series([0.01, 0.02, 0.0, 0.03])
    assert metrics.sortino_ratio(r) == 0.0


def test_beta_of_self_is_one():
    rng = np.random.default_rng(3)
    r = pd.Series(rng.normal(0, 0.01, 500), index=pd.bdate_range("2021-01-01", periods=500))
    assert metrics.beta(r, r) == pytest.approx(1.0, rel=1e-9)


def test_alpha_of_self_is_zero():
    rng = np.random.default_rng(4)
    r = pd.Series(rng.normal(0.0003, 0.01, 500), index=pd.bdate_range("2021-01-01", periods=500))
    assert metrics.alpha(r, r, annual_rf=0.0) == pytest.approx(0.0, abs=1e-9)


def test_tracking_error_zero_against_self():
    rng = np.random.default_rng(5)
    r = pd.Series(rng.normal(0, 0.01, 300), index=pd.bdate_range("2021-01-01", periods=300))
    assert metrics.tracking_error(r, r) == pytest.approx(0.0, abs=1e-12)


def test_portfolio_value_series_matches_manual(two_asset_prices):
    q = pd.Series({"AAA": 100.0, "BBB": 200.0})
    vseries = returns.portfolio_value_series(two_asset_prices, q)
    manual_last = 100 * two_asset_prices["AAA"].iloc[-1] + 200 * two_asset_prices["BBB"].iloc[-1]
    assert vseries.iloc[-1] == pytest.approx(manual_last, rel=1e-12)


def test_weights_sum_to_one(two_asset_prices):
    q = pd.Series({"AAA": 100.0, "BBB": 200.0})
    w = returns.current_weights(two_asset_prices, q)
    assert w.sum() == pytest.approx(1.0, rel=1e-12)


def test_correlation_diagonal_is_one(two_asset_prices):
    ar = returns.asset_simple_returns(two_asset_prices)
    corr = metrics.correlation_matrix(ar)
    assert np.allclose(np.diag(corr.values), 1.0)
