"""Generate a synthetic historical price CSV for offline / local-mode demos.

The prices are produced with a correlated geometric Brownian motion using
per-asset drift/volatility and a market factor, so they exhibit realistic
cross-asset correlation, volatility clustering-free but plausible paths, and a
shared benchmark (SPY). These files are SYNTHETIC sample data intended only to
let the app run without network access; they are NOT real market history.

Run:  python sample_data/generate_sample_prices.py
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

OUT = Path(__file__).resolve().parent / "sample_prices.csv"

# ticker -> (annual drift, annual vol, market beta, start price)
ASSETS = {
    "SPY": (0.08, 0.16, 1.00, 400.0),
    "AAPL": (0.18, 0.28, 1.15, 150.0),
    "MSFT": (0.16, 0.26, 1.05, 330.0),
    "NVDA": (0.35, 0.50, 1.60, 300.0),
    "JPM": (0.10, 0.24, 1.10, 150.0),
    "BAC": (0.08, 0.30, 1.25, 32.0),
    "XOM": (0.09, 0.30, 0.75, 95.0),
    "CVX": (0.08, 0.27, 0.70, 140.0),
    "JNJ": (0.06, 0.16, 0.55, 160.0),
    "UNH": (0.12, 0.22, 0.75, 450.0),
    "PG": (0.07, 0.15, 0.50, 145.0),
    "KO": (0.06, 0.15, 0.55, 58.0),
    "HD": (0.11, 0.24, 1.05, 300.0),
}

TRADING_DAYS = 252
YEARS = 6
SEED = 7


def generate() -> pd.DataFrame:
    rng = np.random.default_rng(SEED)
    n = TRADING_DAYS * YEARS
    dates = pd.bdate_range(end=pd.Timestamp.today().normalize(), periods=n)

    # Shared market factor drives cross-asset correlation.
    market_shocks = rng.standard_normal(n)

    frames: dict[str, np.ndarray] = {}
    for ticker, (mu, vol, beta, p0) in ASSETS.items():
        dt = 1.0 / TRADING_DAYS
        idio = rng.standard_normal(n)
        # Blend market factor and idiosyncratic noise, preserving unit variance.
        w_mkt = min(max(beta * 0.35, 0.0), 0.95)
        shock = w_mkt * market_shocks + np.sqrt(1 - w_mkt**2) * idio
        drift = (mu - 0.5 * vol**2) * dt
        diffusion = vol * np.sqrt(dt) * shock
        log_path = np.cumsum(drift + diffusion)
        frames[ticker] = p0 * np.exp(log_path)

    df = pd.DataFrame(frames, index=dates)
    df.index.name = "date"
    return df.round(4)


if __name__ == "__main__":
    df = generate()
    df.to_csv(OUT)
    print(f"Wrote {OUT} ({df.shape[0]} rows x {df.shape[1]} tickers)")
