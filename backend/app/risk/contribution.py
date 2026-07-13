"""Risk contribution decomposition.

Given portfolio weights ``w`` and asset covariance ``Sigma``, portfolio
volatility is ``sigma_p = sqrt(w' Sigma w)``. Euler's theorem for the
homogeneous-degree-1 risk measure gives the exact additive decomposition:

    Marginal contribution   MCR_i = (Sigma w)_i / sigma_p          = d sigma_p / d w_i
    Component contribution   CCR_i = w_i * MCR_i,   sum_i CCR_i = sigma_p
    Percentage contribution  PCR_i = CCR_i / sigma_p,  sum_i PCR_i = 1

VaR contributions inherit the same percentage split (Gaussian VaR is a scalar
multiple of sigma_p), so each asset's VaR contribution is PCR_i * portfolio VaR.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from ..core.constants import TRADING_DAYS_PER_YEAR


@dataclass
class RiskContribution:
    tickers: list[str]
    weights: list[float]
    marginal: list[float]  # marginal contribution to annualized vol
    component: list[float]  # component contribution to annualized vol
    percentage: list[float]  # fraction of total risk (sums to 1)
    var_contribution: list[float]  # component contribution to portfolio VaR
    portfolio_volatility: float  # annualized


def risk_contributions(
    tickers: list[str],
    weights: np.ndarray,
    cov_daily: np.ndarray,
    portfolio_var: float = 0.0,
) -> RiskContribution:
    """Compute marginal / component / percentage risk contributions.

    ``cov_daily`` is the daily asset covariance matrix; volatility figures are
    annualized with sqrt(252). ``portfolio_var`` (a positive loss fraction) is
    split by percentage contribution to give per-asset VaR contributions.
    """
    w = np.asarray(weights, dtype=float)
    cov = np.asarray(cov_daily, dtype=float)

    port_var_daily = float(w @ cov @ w)
    sigma_daily = np.sqrt(max(port_var_daily, 0.0))
    ann = np.sqrt(TRADING_DAYS_PER_YEAR)

    if sigma_daily == 0:
        zeros = [0.0] * len(tickers)
        return RiskContribution(tickers, w.tolist(), zeros, zeros, zeros, zeros, 0.0)

    marginal_daily = (cov @ w) / sigma_daily
    component_daily = w * marginal_daily
    percentage = component_daily / sigma_daily

    var_contribution = (percentage * portfolio_var).tolist()

    return RiskContribution(
        tickers=tickers,
        weights=w.tolist(),
        marginal=(marginal_daily * ann).tolist(),
        component=(component_daily * ann).tolist(),
        percentage=percentage.tolist(),
        var_contribution=var_contribution,
        portfolio_volatility=float(sigma_daily * ann),
    )
