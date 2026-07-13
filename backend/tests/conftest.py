"""Shared pytest fixtures."""
from __future__ import annotations

import numpy as np
import pandas as pd
import pytest


@pytest.fixture
def rng() -> np.random.Generator:
    return np.random.default_rng(12345)


@pytest.fixture
def normal_returns(rng) -> pd.Series:
    """1500 daily returns drawn from N(0.0005, 0.01)."""
    idx = pd.bdate_range("2018-01-01", periods=1500)
    data = rng.normal(0.0005, 0.01, size=1500)
    return pd.Series(data, index=idx)


@pytest.fixture
def two_asset_prices() -> pd.DataFrame:
    """Deterministic price history for a simple 2-asset portfolio."""
    idx = pd.bdate_range("2020-01-01", periods=750)
    rng = np.random.default_rng(1)
    a = 100 * np.exp(np.cumsum(rng.normal(0.0004, 0.012, 750)))
    b = 50 * np.exp(np.cumsum(rng.normal(0.0002, 0.008, 750)))
    return pd.DataFrame({"AAA": a, "BBB": b}, index=idx)


@pytest.fixture
def sample_positions() -> list[dict]:
    return [
        {"ticker": "AAA", "quantity": 100, "purchase_price": 100.0, "sector": "Technology"},
        {"ticker": "BBB", "quantity": 200, "purchase_price": 50.0, "sector": "Energy"},
    ]
