"""Portfolio CSV parsing and validation.

Returns a structured result with human-readable errors/warnings so the frontend
can surface precise feedback. Never raises on malformed user input.
"""
from __future__ import annotations

import io
from dataclasses import dataclass, field

import pandas as pd

REQUIRED_COLUMNS = {"ticker", "quantity", "purchase_price"}
OPTIONAL_COLUMNS = {"sector"}


@dataclass
class Position:
    ticker: str
    quantity: float
    purchase_price: float
    sector: str = "Unclassified"


@dataclass
class ValidationResult:
    valid: bool
    positions: list[Position] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    @property
    def positions_as_dicts(self) -> list[dict]:
        return [
            {
                "ticker": p.ticker,
                "quantity": p.quantity,
                "purchase_price": p.purchase_price,
                "sector": p.sector,
            }
            for p in self.positions
        ]


def _read_csv(content: str) -> pd.DataFrame | None:
    try:
        df = pd.read_csv(io.StringIO(content))
    except Exception:  # noqa: BLE001 - surfaced as a validation error
        return None
    df.columns = [str(c).strip().lower() for c in df.columns]
    return df


def validate_portfolio_csv(content: str) -> ValidationResult:
    """Validate raw portfolio CSV text and return parsed positions or errors."""
    errors: list[str] = []
    warnings: list[str] = []

    if not content or not content.strip():
        return ValidationResult(valid=False, errors=["The uploaded file is empty."])

    df = _read_csv(content)
    if df is None:
        return ValidationResult(
            valid=False, errors=["Could not parse the file as CSV. Check the formatting."]
        )

    if df.empty:
        return ValidationResult(valid=False, errors=["The file contains no data rows."])

    missing = REQUIRED_COLUMNS - set(df.columns)
    if missing:
        return ValidationResult(
            valid=False,
            errors=[f"Missing required column(s): {', '.join(sorted(missing))}."],
        )

    has_sector = "sector" in df.columns
    if not has_sector:
        warnings.append("No 'sector' column found; all positions marked 'Unclassified'.")

    positions: list[Position] = []
    seen: dict[str, int] = {}

    for idx, row in df.iterrows():
        line = int(idx) + 2  # +1 header, +1 for 1-based
        raw_ticker = row.get("ticker")
        if pd.isna(raw_ticker) or str(raw_ticker).strip() == "":
            errors.append(f"Row {line}: missing ticker.")
            continue
        ticker = str(raw_ticker).strip().upper()

        if ticker in seen:
            errors.append(
                f"Row {line}: duplicate ticker '{ticker}' (first seen on row {seen[ticker]})."
            )
            continue

        try:
            quantity = float(row["quantity"])
        except (ValueError, TypeError):
            errors.append(f"Row {line}: quantity '{row['quantity']}' is not a valid number.")
            continue
        try:
            price = float(row["purchase_price"])
        except (ValueError, TypeError):
            errors.append(
                f"Row {line}: purchase_price '{row['purchase_price']}' is not a valid number."
            )
            continue

        if pd.isna(quantity) or pd.isna(price):
            errors.append(f"Row {line}: quantity/purchase_price contains a blank value.")
            continue
        if quantity < 0:
            errors.append(f"Row {line}: negative quantity ({quantity}) is not allowed.")
            continue
        if quantity == 0:
            warnings.append(f"Row {line}: quantity is zero for '{ticker}'.")
        if price <= 0:
            errors.append(f"Row {line}: purchase_price must be positive (got {price}).")
            continue

        sector = "Unclassified"
        if has_sector and not pd.isna(row.get("sector")) and str(row.get("sector")).strip():
            sector = str(row["sector"]).strip()

        seen[ticker] = line
        positions.append(Position(ticker=ticker, quantity=quantity, purchase_price=price, sector=sector))

    if not positions and not errors:
        errors.append("No valid positions could be parsed from the file.")

    valid = len(positions) > 0 and len(errors) == 0
    return ValidationResult(valid=valid, positions=positions, errors=errors, warnings=warnings)
