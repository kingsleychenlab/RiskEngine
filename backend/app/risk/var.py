"""Value at Risk (VaR) and Expected Shortfall (ES).

Sign convention: VaR and ES are reported as POSITIVE loss magnitudes expressed
as a fraction of portfolio value. A 95% 1-day VaR of 0.021 means "we expect to
lose no more than 2.1% on 95% of days".

Three estimators are provided:
  * Historical   – empirical quantile of realized returns.
  * Parametric   – Gaussian (variance-covariance) approximation.
  * Monte Carlo  – quantile of simulated horizon returns (see monte_carlo.py).

Multi-day horizons use the square-root-of-time rule for the historical and
Monte-Carlo estimators, and exact mean/variance scaling for the parametric one.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from scipy import stats


@dataclass
class VaRResult:
    method: str
    confidence: float
    horizon_days: int
    var: float  # positive loss fraction
    expected_shortfall: float  # positive loss fraction, >= var


def empirical_var_es(samples: np.ndarray, confidence: float) -> tuple[float, float]:
    """Empirical VaR / ES from a sample of returns (losses reported positive)."""
    s = np.asarray(samples, dtype=float)
    s = s[np.isfinite(s)]
    if s.size == 0:
        return 0.0, 0.0
    alpha = 1.0 - confidence
    # Lower-tail quantile of the return distribution.
    q = np.quantile(s, alpha)
    var = float(-q)
    tail = s[s <= q]
    es = float(-tail.mean()) if tail.size > 0 else var
    return max(var, 0.0), max(es, var)


def historical_var(
    returns: np.ndarray, confidence: float, horizon_days: int = 1
) -> VaRResult:
    """Historical simulation VaR/ES with square-root-of-time horizon scaling."""
    var, es = empirical_var_es(returns, confidence)
    scale = np.sqrt(horizon_days)
    return VaRResult("historical", confidence, horizon_days, var * scale, es * scale)


def parametric_var(
    returns: np.ndarray, confidence: float, horizon_days: int = 1
) -> VaRResult:
    """Gaussian parametric VaR/ES.

    VaR = -(mu_h + sigma_h * z_alpha)
    ES  = -(mu_h - sigma_h * phi(z_alpha) / alpha)
    where alpha = 1 - confidence, z_alpha = Phi^{-1}(alpha) (negative),
    mu_h = mu * h, sigma_h = sigma * sqrt(h).
    """
    r = np.asarray(returns, dtype=float)
    r = r[np.isfinite(r)]
    if r.size < 2:
        return VaRResult("parametric", confidence, horizon_days, 0.0, 0.0)
    mu = float(np.mean(r)) * horizon_days
    sigma = float(np.std(r, ddof=1)) * np.sqrt(horizon_days)
    alpha = 1.0 - confidence
    z = stats.norm.ppf(alpha)  # negative
    var = -(mu + sigma * z)
    es = -(mu - sigma * stats.norm.pdf(z) / alpha)
    var = max(var, 0.0)
    es = max(es, var)
    return VaRResult("parametric", confidence, horizon_days, var, es)


def monte_carlo_var(
    simulated_returns: np.ndarray, confidence: float, horizon_days: int
) -> VaRResult:
    """VaR/ES from an array of simulated horizon returns.

    The samples already represent the full holding-period return, so no extra
    time-scaling is applied here.
    """
    var, es = empirical_var_es(simulated_returns, confidence)
    return VaRResult("monte_carlo", confidence, horizon_days, var, es)


def var_grid(
    returns: np.ndarray,
    confidences: tuple[float, ...],
    horizons: tuple[int, ...],
) -> list[VaRResult]:
    """Historical + parametric VaR across every confidence / horizon combination."""
    results: list[VaRResult] = []
    for c in confidences:
        for h in horizons:
            results.append(historical_var(returns, c, h))
            results.append(parametric_var(returns, c, h))
    return results
