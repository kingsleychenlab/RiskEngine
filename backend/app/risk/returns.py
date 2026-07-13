"""Return calculations.

All functions are vectorized with NumPy / Pandas and avoid Python-level loops
over time so that 500+ assets and 10+ years of daily data remain fast.
"""
from __future__ import annotations

import numpy as np
import pandas as pd


def asset_simple_returns(prices: pd.DataFrame) -> pd.DataFrame:
    """Simple (arithmetic) daily returns for each asset column.

    r_t = P_t / P_{t-1} - 1
    """
    if prices.empty:
        return prices.copy()
    return prices.pct_change().dropna(how="all")


def asset_log_returns(prices: pd.DataFrame) -> pd.DataFrame:
    """Continuously compounded daily returns: r_t = ln(P_t / P_{t-1})."""
    if prices.empty:
        return prices.copy()
    return np.log(prices / prices.shift(1)).dropna(how="all")


def portfolio_value_series(prices: pd.DataFrame, quantities: pd.Series) -> pd.Series:
    """Mark-to-market portfolio value over time for fixed share quantities.

    V_t = sum_i q_i * P_{i,t}

    This is the true buy-and-hold portfolio value and implicitly handles the
    drift of position weights as prices move.
    """
    aligned = prices.reindex(columns=quantities.index)
    values = aligned.mul(quantities, axis=1).sum(axis=1, min_count=1)
    return values.dropna()


def portfolio_returns_from_value(value_series: pd.Series) -> pd.Series:
    """Daily portfolio returns implied by the mark-to-market value series."""
    return value_series.pct_change().dropna()


def current_weights(prices: pd.DataFrame, quantities: pd.Series) -> pd.Series:
    """Current portfolio weights using the latest available price per asset.

    w_i = q_i * P_{i,T} / sum_j q_j * P_{j,T}
    """
    latest = prices.reindex(columns=quantities.index).ffill().iloc[-1]
    market_values = quantities * latest
    total = market_values.sum()
    if total == 0 or not np.isfinite(total):
        raise ValueError("Total portfolio market value is zero or invalid.")
    return market_values / total


def market_values(prices: pd.DataFrame, quantities: pd.Series) -> pd.Series:
    """Latest market value per position (quantity * latest price)."""
    latest = prices.reindex(columns=quantities.index).ffill().iloc[-1]
    return quantities * latest


def cumulative_returns(returns: pd.Series) -> pd.Series:
    """Cumulative compounded growth series starting at 0 (i.e. (1+r).cumprod()-1)."""
    return (1.0 + returns).cumprod() - 1.0


def align_returns(a: pd.Series, b: pd.Series) -> tuple[pd.Series, pd.Series]:
    """Align two return series on their shared dates (inner join)."""
    joined = pd.concat([a, b], axis=1, join="inner").dropna()
    return joined.iloc[:, 0], joined.iloc[:, 1]
