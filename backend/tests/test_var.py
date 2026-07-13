"""VaR & Expected Shortfall tests, including closed-form parametric checks."""
from __future__ import annotations

import numpy as np
import pytest
from scipy import stats

from app.risk import var


def test_historical_var_positive_and_es_ge_var(normal_returns):
    r = normal_returns.values
    res = var.historical_var(r, 0.95, 1)
    assert res.var > 0
    assert res.expected_shortfall >= res.var


def test_var_increases_with_confidence(normal_returns):
    r = normal_returns.values
    v90 = var.historical_var(r, 0.90, 1).var
    v95 = var.historical_var(r, 0.95, 1).var
    v99 = var.historical_var(r, 0.99, 1).var
    assert v90 < v95 < v99


def test_parametric_var_closed_form():
    rng = np.random.default_rng(7)
    r = rng.normal(0.001, 0.02, 5000)
    res = var.parametric_var(r, 0.95, 1)
    mu, sigma = np.mean(r), np.std(r, ddof=1)
    z = stats.norm.ppf(0.05)
    expected_var = -(mu + sigma * z)
    expected_es = -(mu - sigma * stats.norm.pdf(z) / 0.05)
    assert res.var == pytest.approx(expected_var, rel=1e-9)
    assert res.expected_shortfall == pytest.approx(expected_es, rel=1e-9)


def test_sqrt_time_scaling_historical(normal_returns):
    r = normal_returns.values
    v1 = var.historical_var(r, 0.95, 1).var
    v10 = var.historical_var(r, 0.95, 10).var
    assert v10 == pytest.approx(v1 * np.sqrt(10), rel=1e-9)


def test_empirical_es_is_tail_mean():
    samples = np.array([-0.10, -0.08, -0.05, -0.02, 0.0, 0.02, 0.05, 0.08, 0.10, 0.12])
    v, es = var.empirical_var_es(samples, 0.90)  # alpha=0.10 -> ~worst 10%
    assert es >= v
    assert v > 0


def test_parametric_matches_historical_for_normal():
    rng = np.random.default_rng(11)
    r = rng.normal(0.0, 0.015, 200_000)
    vp = var.parametric_var(r, 0.95, 1).var
    vh = var.historical_var(r, 0.95, 1).var
    assert vp == pytest.approx(vh, rel=0.05)
