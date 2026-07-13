"""Monte Carlo simulation of portfolio horizon returns.

Asset returns are modelled as multivariate normal using the historical mean
vector and covariance matrix. Correlated draws are generated via a Cholesky
factor of the covariance matrix. Over an ``h``-day horizon, assuming i.i.d.
daily returns, the cumulative asset return vector is approximately

    R_h ~ N(h * mu, h * Sigma)

so a single correlated draw gives a full horizon return without looping over
days. Draws are batched to bound memory for very large simulation counts.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from .var import empirical_var_es


@dataclass
class MonteCarloResult:
    n_simulations: int
    horizon_days: int
    seed: int
    simulated_returns: np.ndarray  # portfolio horizon returns, one per path
    mean_return: float
    median_return: float
    std_return: float
    loss_probability: float
    best_case: float
    worst_case: float
    var: dict[str, float]  # confidence label -> VaR (positive loss)
    expected_shortfall: dict[str, float]
    histogram: dict[str, list[float]]  # {"bins": edges, "counts": counts}


def _cholesky_psd(cov: np.ndarray) -> np.ndarray:
    """Cholesky factor with a small jitter fallback for near-singular matrices."""
    cov = np.asarray(cov, dtype=float)
    try:
        return np.linalg.cholesky(cov)
    except np.linalg.LinAlgError:
        eps = 1e-10
        eye = np.eye(cov.shape[0])
        for _ in range(8):
            try:
                return np.linalg.cholesky(cov + eps * eye)
            except np.linalg.LinAlgError:
                eps *= 10
        # Final fallback: eigenvalue clipping to the nearest PSD matrix.
        vals, vecs = np.linalg.eigh(cov)
        vals = np.clip(vals, 1e-12, None)
        psd = (vecs * vals) @ vecs.T
        return np.linalg.cholesky(psd + 1e-12 * eye)


def simulate_portfolio(
    mean_daily: np.ndarray,
    cov_daily: np.ndarray,
    weights: np.ndarray,
    n_simulations: int = 10_000,
    horizon_days: int = 1,
    seed: int = 42,
    confidences: tuple[float, ...] = (0.90, 0.95, 0.99),
    batch_size: int = 50_000,
) -> MonteCarloResult:
    """Simulate ``n_simulations`` portfolio horizon returns.

    Parameters use daily asset mean / covariance. Weights are the current
    portfolio weights. Results are reproducible for a fixed ``seed``.
    """
    mean_daily = np.asarray(mean_daily, dtype=float)
    cov_daily = np.asarray(cov_daily, dtype=float)
    weights = np.asarray(weights, dtype=float)
    n_assets = weights.size

    chol = _cholesky_psd(cov_daily)
    rng = np.random.default_rng(seed)

    horizon_mean = mean_daily * horizon_days
    horizon_chol = chol * np.sqrt(horizon_days)  # Cholesky of h * Sigma

    port_returns = np.empty(n_simulations, dtype=float)
    filled = 0
    while filled < n_simulations:
        n = min(batch_size, n_simulations - filled)
        z = rng.standard_normal(size=(n, n_assets))
        # Correlated horizon asset returns: mu_h + Z @ L^T
        asset_returns = horizon_mean + z @ horizon_chol.T
        port_returns[filled : filled + n] = asset_returns @ weights
        filled += n

    var_map: dict[str, float] = {}
    es_map: dict[str, float] = {}
    for c in confidences:
        var, es = empirical_var_es(port_returns, c)
        label = f"{int(round(c * 100))}"
        var_map[label] = var
        es_map[label] = es

    counts, edges = np.histogram(port_returns, bins=60)

    return MonteCarloResult(
        n_simulations=n_simulations,
        horizon_days=horizon_days,
        seed=seed,
        simulated_returns=port_returns,
        mean_return=float(port_returns.mean()),
        median_return=float(np.median(port_returns)),
        std_return=float(port_returns.std(ddof=1)),
        loss_probability=float(np.mean(port_returns < 0.0)),
        best_case=float(port_returns.max()),
        worst_case=float(port_returns.min()),
        var=var_map,
        expected_shortfall=es_map,
        histogram={"bins": edges.tolist(), "counts": counts.tolist()},
    )
