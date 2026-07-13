"""VaR backtesting.

A rolling one-day historical VaR is estimated from a trailing window and
compared against realized next-day returns. A breach occurs when the realized
loss exceeds the predicted VaR. The Kupiec proportion-of-failures (POF) test
and a Basel-style traffic-light classification assess model adequacy.
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
import pandas as pd
from scipy import stats


@dataclass
class Breach:
    date: str
    actual_return: float
    var_threshold: float  # negative return threshold (-VaR)


@dataclass
class BacktestResult:
    confidence: float
    window: int
    observations: int
    breaches: int
    expected_breaches: float
    breach_rate: float
    expected_rate: float
    kupiec_lr: float
    kupiec_p_value: float
    kupiec_reject: bool  # reject H0 (model adequate) at 5%
    traffic_light: str  # green / yellow / red
    var_series: list[dict] = field(default_factory=list)  # {date, ret, var_threshold, breach}
    breach_list: list[Breach] = field(default_factory=list)


def _kupiec_pof(n: int, x: int, p: float) -> tuple[float, float]:
    """Kupiec POF likelihood-ratio statistic and its chi-square(1) p-value.

    LR = -2 ln[ (1-p)^(n-x) p^x / ((1-pi)^(n-x) pi^x) ], pi = x/n
    """
    if n == 0:
        return 0.0, 1.0
    pi = x / n
    # Null likelihood under the assumed exceedance probability p.
    log_l_null = (n - x) * np.log(1 - p) + x * np.log(p) if 0 < p < 1 else 0.0
    if x == 0:
        log_l_alt = n * np.log(1 - pi) if pi < 1 else 0.0
    elif x == n:
        log_l_alt = n * np.log(pi)
    else:
        log_l_alt = (n - x) * np.log(1 - pi) + x * np.log(pi)
    lr = -2.0 * (log_l_null - log_l_alt)
    lr = max(lr, 0.0)
    p_value = float(1.0 - stats.chi2.cdf(lr, df=1))
    return float(lr), p_value


def _traffic_light(n: int, x: int, p: float) -> str:
    """Basel traffic-light zone from the cumulative binomial of x breaches."""
    if n == 0:
        return "green"
    cdf = stats.binom.cdf(x, n, p)
    if cdf < 0.95:
        return "green"
    if cdf < 0.9999:
        return "yellow"
    return "red"


def backtest_var(
    returns: pd.Series,
    confidence: float = 0.95,
    window: int = 252,
) -> BacktestResult:
    """Rolling historical VaR backtest over a return series."""
    returns = returns.dropna()
    n_total = len(returns)
    p = 1.0 - confidence

    if n_total <= window:
        return BacktestResult(
            confidence=confidence,
            window=window,
            observations=0,
            breaches=0,
            expected_breaches=0.0,
            breach_rate=0.0,
            expected_rate=p,
            kupiec_lr=0.0,
            kupiec_p_value=1.0,
            kupiec_reject=False,
            traffic_light="green",
        )

    values = returns.values
    dates = returns.index
    alpha = 1.0 - confidence

    var_series: list[dict] = []
    breach_list: list[Breach] = []
    breaches = 0
    observations = 0

    for t in range(window, n_total):
        hist = values[t - window : t]
        threshold = float(np.quantile(hist, alpha))  # negative return level
        actual = float(values[t])
        is_breach = actual < threshold
        observations += 1
        if is_breach:
            breaches += 1
            breach_list.append(
                Breach(date=str(dates[t].date()), actual_return=actual, var_threshold=threshold)
            )
        var_series.append(
            {
                "date": str(dates[t].date()),
                "ret": actual,
                "var_threshold": threshold,
                "breach": is_breach,
            }
        )

    expected = observations * p
    lr, p_value = _kupiec_pof(observations, breaches, p)
    return BacktestResult(
        confidence=confidence,
        window=window,
        observations=observations,
        breaches=breaches,
        expected_breaches=expected,
        breach_rate=breaches / observations if observations else 0.0,
        expected_rate=p,
        kupiec_lr=lr,
        kupiec_p_value=p_value,
        kupiec_reject=p_value < 0.05,
        traffic_light=_traffic_light(observations, breaches, p),
        var_series=var_series,
        breach_list=breach_list,
    )
