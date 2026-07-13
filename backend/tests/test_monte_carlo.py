"""Monte Carlo simulation tests: reproducibility and convergence."""
from __future__ import annotations

import numpy as np
import pytest

from app.risk import monte_carlo, var


def test_reproducible_with_seed():
    mean = np.array([0.0005, 0.0003])
    cov = np.array([[0.0004, 0.0001], [0.0001, 0.0002]])
    w = np.array([0.6, 0.4])
    a = monte_carlo.simulate_portfolio(mean, cov, w, n_simulations=10_000, seed=42)
    b = monte_carlo.simulate_portfolio(mean, cov, w, n_simulations=10_000, seed=42)
    assert np.array_equal(a.simulated_returns, b.simulated_returns)


def test_different_seed_differs():
    mean = np.array([0.0005, 0.0003])
    cov = np.array([[0.0004, 0.0001], [0.0001, 0.0002]])
    w = np.array([0.6, 0.4])
    a = monte_carlo.simulate_portfolio(mean, cov, w, n_simulations=10_000, seed=1)
    b = monte_carlo.simulate_portfolio(mean, cov, w, n_simulations=10_000, seed=2)
    assert not np.array_equal(a.simulated_returns, b.simulated_returns)


def test_mc_var_converges_to_parametric_single_asset():
    # One asset -> portfolio return is exactly that asset's normal return.
    mean = np.array([0.0])
    sigma2 = 0.015 ** 2
    cov = np.array([[sigma2]])
    w = np.array([1.0])
    mc = monte_carlo.simulate_portfolio(mean, cov, w, n_simulations=200_000, seed=3)
    mc_var = mc.var["95"]
    # Analytic 95% VaR for N(0, sigma): 1.6449 * sigma.
    analytic = 1.6448536 * 0.015
    assert mc_var == pytest.approx(analytic, rel=0.05)


def test_mc_batching_matches_single_batch():
    mean = np.array([0.0004, 0.0002])
    cov = np.array([[0.0003, 0.00005], [0.00005, 0.0002]])
    w = np.array([0.5, 0.5])
    small = monte_carlo.simulate_portfolio(mean, cov, w, n_simulations=30_000, seed=9, batch_size=1_000_000)
    batched = monte_carlo.simulate_portfolio(mean, cov, w, n_simulations=30_000, seed=9, batch_size=5_000)
    # Same seed + same total draws => identical stream regardless of batch size.
    assert np.array_equal(small.simulated_returns, batched.simulated_returns)


def test_loss_probability_in_range():
    mean = np.array([0.0005])
    cov = np.array([[0.0004]])
    mc = monte_carlo.simulate_portfolio(mean, cov, np.array([1.0]), n_simulations=50_000, seed=5)
    assert 0.0 <= mc.loss_probability <= 1.0
