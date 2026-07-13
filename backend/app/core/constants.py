"""Shared numerical constants for the risk engine."""
from __future__ import annotations

# Number of trading days used to annualize daily statistics.
TRADING_DAYS_PER_YEAR: int = 252

# Confidence levels supported by the VaR / ES engine.
SUPPORTED_CONFIDENCE_LEVELS: tuple[float, ...] = (0.90, 0.95, 0.99)

# Holding periods (in trading days) supported by the VaR engine.
SUPPORTED_HOLDING_PERIODS: tuple[int, ...] = (1, 5, 10, 20)

# Default annual risk-free rate (decimal) used when none is supplied.
DEFAULT_RISK_FREE_RATE: float = 0.04

# Default benchmark ticker used for beta / alpha when available.
DEFAULT_BENCHMARK: str = "SPY"
