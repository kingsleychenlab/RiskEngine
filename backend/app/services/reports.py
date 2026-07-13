"""Report generation: export an analysis result as JSON or CSV."""
from __future__ import annotations

import csv
import io
import json


def to_json(result: dict, name: str | None = None) -> str:
    """Pretty-printed JSON export of the full analysis payload."""
    payload = {"name": name, "result": result} if name else result
    return json.dumps(payload, indent=2, default=str)


def _write_section(writer: csv.writer, title: str) -> None:
    writer.writerow([])
    writer.writerow([f"# {title}"])


def to_csv(result: dict, name: str | None = None) -> str:
    """Multi-section CSV export covering the headline analysis tables."""
    buf = io.StringIO()
    w = csv.writer(buf)

    w.writerow(["RiskEngine Analysis Report"])
    if name:
        w.writerow(["Name", name])
    meta = result.get("meta", {})
    for k in ("source", "start", "end", "n_assets", "n_observations", "runtime_seconds"):
        w.writerow([k, meta.get(k)])

    _write_section(w, "Portfolio Summary")
    pf = result.get("portfolio", {})
    for k in ("current_value", "cost_basis", "total_pnl", "total_pnl_pct"):
        w.writerow([k, pf.get(k)])

    _write_section(w, "Metrics")
    for k, v in result.get("metrics", {}).items():
        w.writerow([k, v])

    _write_section(w, "Positions")
    w.writerow(
        ["ticker", "sector", "quantity", "purchase_price", "latest_price",
         "market_value", "weight", "pnl", "pnl_pct"]
    )
    for p in pf.get("positions", []):
        w.writerow(
            [p["ticker"], p["sector"], p["quantity"], p["purchase_price"], p["latest_price"],
             p["market_value"], p["weight"], p["pnl"], p["pnl_pct"]]
        )

    _write_section(w, "Value at Risk (fraction of portfolio)")
    w.writerow(["method", "confidence", "horizon_days", "var", "expected_shortfall"])
    for g in result.get("var", {}).get("grid", []):
        w.writerow([g["method"], g["confidence"], g["horizon_days"], g["var"], g["expected_shortfall"]])

    _write_section(w, "Risk Contribution")
    rc = result.get("risk_contribution", {})
    w.writerow(["ticker", "weight", "marginal", "component", "percentage", "var_contribution"])
    for i, t in enumerate(rc.get("tickers", [])):
        w.writerow(
            [t, rc["weights"][i], rc["marginal"][i], rc["component"][i],
             rc["percentage"][i], rc["var_contribution"][i]]
        )

    _write_section(w, "Exposure by Sector")
    w.writerow(["sector", "market_value", "weight"])
    for s in result.get("exposure", {}).get("sector_exposures", []):
        w.writerow([s["sector"], s["market_value"], s["weight"]])

    return buf.getvalue()
