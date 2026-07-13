"""Drawdown series construction and drawdown-period analysis."""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
import pandas as pd


@dataclass
class DrawdownPeriod:
    start: str  # peak date (drawdown begins)
    bottom: str  # trough date
    recovery: str | None  # date the prior peak was reclaimed (None if not recovered)
    depth: float  # trough drawdown, negative
    length_days: int  # peak -> recovery (or peak -> end if unrecovered)
    to_bottom_days: int  # peak -> trough
    recovered: bool


@dataclass
class DrawdownAnalysis:
    drawdown_series: pd.Series
    max_drawdown: float
    top_periods: list[DrawdownPeriod] = field(default_factory=list)


def drawdown_series(returns: pd.Series) -> pd.Series:
    """Drawdown at each date: wealth / running_peak - 1 (<= 0)."""
    wealth = (1.0 + returns).cumprod()
    running_max = wealth.cummax()
    return wealth / running_max - 1.0


def _identify_periods(dd: pd.Series) -> list[DrawdownPeriod]:
    """Segment a drawdown series into distinct underwater episodes."""
    periods: list[DrawdownPeriod] = []
    dates = dd.index
    values = dd.values
    n = len(values)

    in_drawdown = False
    start_idx = 0
    trough_idx = 0
    trough_val = 0.0

    for i in range(n):
        v = values[i]
        if not in_drawdown:
            if v < 0:
                in_drawdown = True
                # Peak is the last date at/above water (previous index if available).
                start_idx = i - 1 if i > 0 else i
                trough_idx = i
                trough_val = v
        else:
            if v < trough_val:
                trough_val = v
                trough_idx = i
            if v >= -1e-12:  # recovered to prior peak
                periods.append(
                    DrawdownPeriod(
                        start=str(dates[start_idx].date()),
                        bottom=str(dates[trough_idx].date()),
                        recovery=str(dates[i].date()),
                        depth=float(trough_val),
                        length_days=int((dates[i] - dates[start_idx]).days),
                        to_bottom_days=int((dates[trough_idx] - dates[start_idx]).days),
                        recovered=True,
                    )
                )
                in_drawdown = False

    if in_drawdown:  # still underwater at the end of the sample
        periods.append(
            DrawdownPeriod(
                start=str(dates[start_idx].date()),
                bottom=str(dates[trough_idx].date()),
                recovery=None,
                depth=float(trough_val),
                length_days=int((dates[-1] - dates[start_idx]).days),
                to_bottom_days=int((dates[trough_idx] - dates[start_idx]).days),
                recovered=False,
            )
        )
    return periods


def analyze_drawdowns(returns: pd.Series, top_n: int = 5) -> DrawdownAnalysis:
    """Full drawdown analysis: series, worst drawdown, and the top-N episodes."""
    if returns.empty:
        return DrawdownAnalysis(drawdown_series=pd.Series(dtype=float), max_drawdown=0.0)
    dd = drawdown_series(returns)
    periods = _identify_periods(dd)
    periods.sort(key=lambda p: p.depth)  # most negative first
    return DrawdownAnalysis(
        drawdown_series=dd,
        max_drawdown=float(dd.min()),
        top_periods=periods[:top_n],
    )
