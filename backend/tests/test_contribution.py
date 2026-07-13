"""Risk-contribution tests: Euler additivity and a hand-computed 2-asset case."""
from __future__ import annotations

import numpy as np
import pytest

from app.core.constants import TRADING_DAYS_PER_YEAR
from app.risk import contribution


def test_component_contributions_sum_to_total_vol():
    cov = np.array([[0.0004, 0.0001], [0.0001, 0.0003]])
    w = np.array([0.6, 0.4])
    rc = contribution.risk_contributions(["A", "B"], w, cov)
    assert sum(rc.component) == pytest.approx(rc.portfolio_volatility, rel=1e-9)


def test_percentage_contributions_sum_to_one():
    cov = np.array([[0.0004, 0.00012, 0.00005],
                    [0.00012, 0.0003, 0.00007],
                    [0.00005, 0.00007, 0.0002]])
    w = np.array([0.5, 0.3, 0.2])
    rc = contribution.risk_contributions(["A", "B", "C"], w, cov)
    assert sum(rc.percentage) == pytest.approx(1.0, rel=1e-9)


def test_two_asset_hand_computed():
    # sigma_p = sqrt(w' Sigma w); check annualized portfolio vol explicitly.
    cov = np.array([[0.0004, 0.0001], [0.0001, 0.0003]])
    w = np.array([0.6, 0.4])
    rc = contribution.risk_contributions(["A", "B"], w, cov)
    daily_var = float(w @ cov @ w)
    expected_vol = np.sqrt(daily_var) * np.sqrt(TRADING_DAYS_PER_YEAR)
    assert rc.portfolio_volatility == pytest.approx(expected_vol, rel=1e-9)


def test_var_contribution_splits_portfolio_var():
    cov = np.array([[0.0004, 0.0001], [0.0001, 0.0003]])
    w = np.array([0.6, 0.4])
    port_var = 0.02
    rc = contribution.risk_contributions(["A", "B"], w, cov, portfolio_var=port_var)
    assert sum(rc.var_contribution) == pytest.approx(port_var, rel=1e-9)
