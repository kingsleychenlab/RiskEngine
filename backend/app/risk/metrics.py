"""Portfolio risk & performance metrics.

Every function operates on daily simple returns unless stated otherwise and
returns annualized figures where a period is implied. Formulas are documented
inline and mirror the README.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..core.constants import TRADING_DAYS_PER_YEAR
from .returns import align_returns, cumulative_returns


def _to_array(returns: pd.Series | np.ndarray) -> np.ndarray:
    arr = np.asarray(returns, dtype=float)
    return arr[np.isfinite(arr)]


def daily_rf(annual_rf: float) -> float:
    """Convert an annual risk-free rate to an equivalent daily rate."""
    return (1.0 + annual_rf) ** (1.0 / TRADING_DAYS_PER_YEAR) - 1.0


def annualized_return(returns: pd.Series | np.ndarray) -> float:
    """Geometric annualized return: (prod(1+r))^(252/n) - 1."""
    r = _to_array(returns)
    if r.size == 0:
        return 0.0
    growth = np.prod(1.0 + r)
    if growth <= 0:
        # Total loss / invalid compounding; fall back to arithmetic annualization.
        return float(np.mean(r) * TRADING_DAYS_PER_YEAR)
    return float(growth ** (TRADING_DAYS_PER_YEAR / r.size) - 1.0)


def annualized_volatility(returns: pd.Series | np.ndarray) -> float:
    """Annualized standard deviation of daily returns (sample std, ddof=1)."""
    r = _to_array(returns)
    if r.size < 2:
        return 0.0
    return float(np.std(r, ddof=1) * np.sqrt(TRADING_DAYS_PER_YEAR))


def sharpe_ratio(returns: pd.Series | np.ndarray, annual_rf: float = 0.0) -> float:
    """Annualized Sharpe ratio.

    SR = mean(r - rf_daily) / std(r - rf_daily) * sqrt(252)
    """
    r = _to_array(returns)
    if r.size < 2:
        return 0.0
    excess = r - daily_rf(annual_rf)
    sd = np.std(excess, ddof=1)
    if sd == 0:
        return 0.0
    return float(np.mean(excess) / sd * np.sqrt(TRADING_DAYS_PER_YEAR))


def downside_deviation(returns: pd.Series | np.ndarray, target: float = 0.0) -> float:
    """Annualized downside deviation relative to a daily target return."""
    r = _to_array(returns)
    if r.size == 0:
        return 0.0
    downside = np.minimum(r - target, 0.0)
    return float(np.sqrt(np.mean(downside ** 2)) * np.sqrt(TRADING_DAYS_PER_YEAR))


def sortino_ratio(returns: pd.Series | np.ndarray, annual_rf: float = 0.0) -> float:
    """Annualized Sortino ratio (excess return over annualized downside deviation)."""
    r = _to_array(returns)
    if r.size < 2:
        return 0.0
    rf_d = daily_rf(annual_rf)
    excess_mean_annual = np.mean(r - rf_d) * TRADING_DAYS_PER_YEAR
    dd = downside_deviation(r, target=rf_d)
    if dd == 0:
        return 0.0
    return float(excess_mean_annual / dd)


def max_drawdown(returns: pd.Series | np.ndarray) -> float:
    """Maximum peak-to-trough drawdown of the compounded wealth curve (<= 0)."""
    r = _to_array(returns)
    if r.size == 0:
        return 0.0
    wealth = np.cumprod(1.0 + r)
    running_max = np.maximum.accumulate(wealth)
    drawdowns = wealth / running_max - 1.0
    return float(drawdowns.min())


def calmar_ratio(returns: pd.Series | np.ndarray) -> float:
    """Annualized return divided by the absolute maximum drawdown."""
    mdd = max_drawdown(returns)
    if mdd == 0:
        return 0.0
    return float(annualized_return(returns) / abs(mdd))


def beta(portfolio: pd.Series, benchmark: pd.Series) -> float:
    """Beta = cov(r_p, r_b) / var(r_b) on aligned dates."""
    p, b = align_returns(portfolio, benchmark)
    if len(p) < 2:
        return 0.0
    var_b = np.var(b, ddof=1)
    if var_b == 0:
        return 0.0
    cov = np.cov(p, b, ddof=1)[0, 1]
    return float(cov / var_b)


def alpha(portfolio: pd.Series, benchmark: pd.Series, annual_rf: float = 0.0) -> float:
    """Annualized Jensen's alpha from the CAPM relation.

    alpha = (mean(r_p) - [rf_d + beta * (mean(r_b) - rf_d)]) * 252
    """
    p, b = align_returns(portfolio, benchmark)
    if len(p) < 2:
        return 0.0
    rf_d = daily_rf(annual_rf)
    bta = beta(p, b)
    expected = rf_d + bta * (np.mean(b) - rf_d)
    return float((np.mean(p) - expected) * TRADING_DAYS_PER_YEAR)


def tracking_error(portfolio: pd.Series, benchmark: pd.Series) -> float:
    """Annualized standard deviation of active (portfolio - benchmark) returns."""
    p, b = align_returns(portfolio, benchmark)
    if len(p) < 2:
        return 0.0
    active = p.values - b.values
    return float(np.std(active, ddof=1) * np.sqrt(TRADING_DAYS_PER_YEAR))


def information_ratio(portfolio: pd.Series, benchmark: pd.Series) -> float:
    """Annualized active return divided by tracking error."""
    p, b = align_returns(portfolio, benchmark)
    if len(p) < 2:
        return 0.0
    active = p.values - b.values
    te = np.std(active, ddof=1) * np.sqrt(TRADING_DAYS_PER_YEAR)
    if te == 0:
        return 0.0
    return float(np.mean(active) * TRADING_DAYS_PER_YEAR / te)


def correlation_matrix(asset_returns: pd.DataFrame) -> pd.DataFrame:
    """Pearson correlation matrix of asset returns."""
    return asset_returns.corr()


def covariance_matrix(asset_returns: pd.DataFrame, annualized: bool = True) -> pd.DataFrame:
    """Covariance matrix of asset returns (annualized by default)."""
    cov = asset_returns.cov()
    if annualized:
        cov = cov * TRADING_DAYS_PER_YEAR
    return cov


def rolling_volatility(returns: pd.Series, window: int = 21) -> pd.Series:
    """Rolling annualized volatility over a trailing window of trading days."""
    return returns.rolling(window).std(ddof=1) * np.sqrt(TRADING_DAYS_PER_YEAR)


def rolling_sharpe(returns: pd.Series, window: int = 63, annual_rf: float = 0.0) -> pd.Series:
    """Rolling annualized Sharpe ratio over a trailing window."""
    rf_d = daily_rf(annual_rf)
    excess = returns - rf_d
    mean = excess.rolling(window).mean()
    sd = excess.rolling(window).std(ddof=1)
    return (mean / sd) * np.sqrt(TRADING_DAYS_PER_YEAR)


def summary_metrics(
    portfolio_returns: pd.Series,
    benchmark_returns: pd.Series | None,
    annual_rf: float,
) -> dict[str, float]:
    """Bundle the headline performance metrics into a single dict."""
    metrics: dict[str, float] = {
        "annualized_return": annualized_return(portfolio_returns),
        "annualized_volatility": annualized_volatility(portfolio_returns),
        "sharpe_ratio": sharpe_ratio(portfolio_returns, annual_rf),
        "sortino_ratio": sortino_ratio(portfolio_returns, annual_rf),
        "max_drawdown": max_drawdown(portfolio_returns),
        "calmar_ratio": calmar_ratio(portfolio_returns),
        "cumulative_return": float(cumulative_returns(portfolio_returns).iloc[-1])
        if len(portfolio_returns)
        else 0.0,
    }
    if benchmark_returns is not None and len(benchmark_returns) > 1:
        metrics.update(
            {
                "beta": beta(portfolio_returns, benchmark_returns),
                "alpha": alpha(portfolio_returns, benchmark_returns, annual_rf),
                "tracking_error": tracking_error(portfolio_returns, benchmark_returns),
                "information_ratio": information_ratio(portfolio_returns, benchmark_returns),
            }
        )
    return metrics
