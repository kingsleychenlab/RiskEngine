"""Market-data loading with two modes.

Auto mode  – downloads adjusted close prices from Yahoo Finance via ``yfinance``
             and caches them on disk with a TTL so repeated requests are cheap.
Local mode – parses a user-supplied historical price CSV (wide or long format),
             letting the app run fully offline with no external API.

No fabricated prices are ever produced at request time. When data is missing the
affected tickers are reported so the UI can surface a precise error.
"""
from __future__ import annotations

import hashlib
import io
import time
from dataclasses import dataclass, field
from pathlib import Path

import pandas as pd

from ..core.config import get_settings


@dataclass
class PriceData:
    prices: pd.DataFrame  # index = DatetimeIndex, columns = tickers, adjusted close
    source: str  # "auto" | "local"
    available_tickers: list[str] = field(default_factory=list)
    missing_tickers: list[str] = field(default_factory=list)

    @property
    def start(self) -> str | None:
        return str(self.prices.index.min().date()) if not self.prices.empty else None

    @property
    def end(self) -> str | None:
        return str(self.prices.index.max().date()) if not self.prices.empty else None


class MarketDataError(Exception):
    """Raised when required price history cannot be obtained."""


# --------------------------------------------------------------------------- #
# Local CSV mode
# --------------------------------------------------------------------------- #
def parse_price_csv(content: str) -> pd.DataFrame:
    """Parse a historical-price CSV into a wide price DataFrame.

    Supported layouts:
      * Wide: a date column plus one column per ticker of prices.
      * Long: columns [date, ticker, price|close|adj_close].
    Raises MarketDataError on unparseable dates or structure.
    """
    if not content or not content.strip():
        raise MarketDataError("The price file is empty.")
    try:
        df = pd.read_csv(io.StringIO(content))
    except Exception as exc:  # noqa: BLE001
        raise MarketDataError(f"Could not parse the price CSV: {exc}") from exc

    df.columns = [str(c).strip().lower() for c in df.columns]
    if "date" not in df.columns:
        # Assume the first column is the date if unnamed.
        df = df.rename(columns={df.columns[0]: "date"})

    price_cols = {"price", "close", "adj_close", "adjclose", "adj close"}
    long_price_col = next((c for c in df.columns if c in price_cols), None)

    if "ticker" in df.columns and long_price_col:
        wide = df.pivot_table(index="date", columns="ticker", values=long_price_col, aggfunc="last")
        wide.columns = [str(c).upper() for c in wide.columns]
    else:
        wide = df.set_index("date")
        wide.columns = [str(c).upper() for c in wide.columns]

    try:
        wide.index = pd.to_datetime(wide.index, errors="raise")
    except Exception as exc:  # noqa: BLE001
        raise MarketDataError(
            "Unsupported or invalid date format in the price file. Use ISO dates (YYYY-MM-DD)."
        ) from exc

    wide = wide.apply(pd.to_numeric, errors="coerce")
    wide = wide.sort_index()
    wide = wide.dropna(axis=1, how="all")
    if wide.empty:
        raise MarketDataError("No numeric price data found in the file.")
    return wide


def load_prices_from_csv(content: str, tickers: list[str] | None = None) -> PriceData:
    """Load prices from a local CSV, optionally restricted to requested tickers."""
    wide = parse_price_csv(content)
    available = [str(c).upper() for c in wide.columns]
    if tickers:
        requested = [t.upper() for t in tickers]
        present = [t for t in requested if t in available]
        missing = [t for t in requested if t not in available]
        wide = wide[present] if present else wide.iloc[:, :0]
    else:
        missing = []
    wide = wide.ffill().dropna(how="all")
    return PriceData(
        prices=wide,
        source="local",
        available_tickers=list(wide.columns),
        missing_tickers=missing,
    )


# --------------------------------------------------------------------------- #
# Auto mode (yfinance) with disk caching
# --------------------------------------------------------------------------- #
def _cache_path(ticker: str) -> Path:
    settings = get_settings()
    key = hashlib.sha1(ticker.upper().encode()).hexdigest()[:16]
    return settings.cache_dir / f"{ticker.upper()}_{key}.csv"


def _is_fresh(path: Path) -> bool:
    if not path.exists():
        return False
    age_hours = (time.time() - path.stat().st_mtime) / 3600.0
    return age_hours < get_settings().cache_ttl_hours


def _read_cache(ticker: str) -> pd.Series | None:
    path = _cache_path(ticker)
    if not _is_fresh(path):
        return None
    try:
        s = pd.read_csv(path, index_col=0, parse_dates=True).iloc[:, 0]
        s.name = ticker.upper()
        return s
    except Exception:  # noqa: BLE001
        return None


def _write_cache(ticker: str, series: pd.Series) -> None:
    try:
        series.to_frame(name="adj_close").to_csv(_cache_path(ticker))
    except Exception:  # noqa: BLE001 - caching is best-effort
        pass


def _download_yf(tickers: list[str], start: str | None, end: str | None) -> pd.DataFrame:
    try:
        import yfinance as yf
    except ImportError as exc:  # noqa: BLE001
        raise MarketDataError(
            "Automatic data mode requires the 'yfinance' package. Install it or use local CSV mode."
        ) from exc

    data = yf.download(
        tickers=" ".join(tickers),
        start=start,
        end=end,
        auto_adjust=True,
        progress=False,
        group_by="column",
        threads=True,
    )
    if data is None or len(data) == 0:
        raise MarketDataError("No data returned from Yahoo Finance for the requested tickers.")

    if isinstance(data.columns, pd.MultiIndex):
        close = data["Close"] if "Close" in data.columns.get_level_values(0) else data
    else:  # single ticker
        col = "Close" if "Close" in data.columns else data.columns[0]
        close = data[[col]]
        close.columns = [tickers[0].upper()]
    close.columns = [str(c).upper() for c in close.columns]
    return close


def load_prices_auto(
    tickers: list[str],
    start: str | None = None,
    end: str | None = None,
) -> PriceData:
    """Load adjusted close prices via yfinance, using the disk cache when fresh."""
    settings = get_settings()
    if not settings.enable_yfinance:
        raise MarketDataError("Automatic data mode is disabled. Use local CSV mode.")

    tickers = [t.upper() for t in tickers]
    cached: dict[str, pd.Series] = {}
    to_download: list[str] = []
    for t in tickers:
        s = _read_cache(t)
        if s is not None:
            cached[t] = s
        else:
            to_download.append(t)

    if to_download:
        downloaded = _download_yf(to_download, start, end)
        for t in to_download:
            if t in downloaded.columns:
                series = downloaded[t].dropna()
                if not series.empty:
                    cached[t] = series
                    _write_cache(t, series)

    available = [t for t in tickers if t in cached]
    missing = [t for t in tickers if t not in cached]
    if not available:
        raise MarketDataError(
            f"Could not retrieve price history for: {', '.join(missing)}."
        )

    prices = pd.concat([cached[t] for t in available], axis=1)
    prices.columns = available
    prices.index = pd.to_datetime(prices.index)
    if start:
        prices = prices[prices.index >= pd.to_datetime(start)]
    if end:
        prices = prices[prices.index <= pd.to_datetime(end)]
    prices = prices.sort_index().ffill().dropna(how="all")

    return PriceData(
        prices=prices,
        source="auto",
        available_tickers=available,
        missing_tickers=missing,
    )
