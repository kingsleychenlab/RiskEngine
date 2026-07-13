"""API integration tests using FastAPI's TestClient and local data mode."""
from __future__ import annotations

import os
import tempfile
from pathlib import Path

# Isolate the test database before importing the app.
_TMP = tempfile.mkdtemp(prefix="riskengine_test_")
os.environ["RISKENGINE_DATA_DIR"] = _TMP
os.environ["RISKENGINE_ENABLE_YFINANCE"] = "0"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

client = TestClient(app)

_REPO = Path(__file__).resolve().parents[2]
PRICE_CSV = (_REPO / "sample_data" / "sample_prices.csv").read_text()
PORTFOLIO_CSV = (_REPO / "sample_data" / "sample_portfolio.csv").read_text()

POSITIONS = [
    {"ticker": "AAPL", "quantity": 40, "purchase_price": 185.50, "sector": "Technology"},
    {"ticker": "MSFT", "quantity": 25, "purchase_price": 410.25, "sector": "Technology"},
    {"ticker": "XOM", "quantity": 45, "purchase_price": 117.80, "sector": "Energy"},
    {"ticker": "JPM", "quantity": 30, "purchase_price": 198.10, "sector": "Financials"},
]

LOCAL_CONFIG = {
    "data_mode": "local",
    "benchmark": "SPY",
    "risk_free_rate": 0.04,
    "mc_simulations": 5000,
    "mc_horizon": 1,
    "mc_seed": 42,
    "price_csv": PRICE_CSV,
}


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_validate_upload():
    r = client.post(
        "/api/validate",
        files={"file": ("portfolio.csv", PORTFOLIO_CSV, "text/csv")},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["valid"]
    assert len(body["positions"]) == 12


def test_analyze_local_mode():
    r = client.post("/api/analyze", json={"positions": POSITIONS, "config": LOCAL_CONFIG})
    assert r.status_code == 200, r.text
    result = r.json()["result"]
    assert result["portfolio"]["current_value"] > 0
    assert "annualized_volatility" in result["metrics"]
    assert len(result["var"]["grid"]) == 3 * 4 * 2  # confidences x horizons x methods
    assert result["var"]["monte_carlo"]["n_simulations"] == 5000
    assert abs(sum(result["risk_contribution"]["percentage"]) - 1.0) < 1e-6
    assert result["meta"]["runtime_seconds"] >= 0


def test_scenarios_endpoint():
    r = client.get("/api/scenarios")
    assert r.status_code == 200
    assert len(r.json()) == 10


def test_stress_endpoint():
    r = client.post(
        "/api/stress",
        json={
            "positions": POSITIONS,
            "scenario_keys": ["gfc_2008", "covid_2020"],
            "custom_shocks": {"Technology": -0.20, "Market": -0.10},
            "custom_name": "My Scenario",
        },
    )
    assert r.status_code == 200
    results = r.json()["results"]
    assert len(results) == 3
    for res in results:
        assert res["is_estimate"]
        assert "total_loss" in res


def test_save_list_get_export_delete_run():
    # Analyze with save=True.
    r = client.post(
        "/api/analyze",
        json={"positions": POSITIONS, "config": LOCAL_CONFIG, "save": True, "name": "Run A"},
    )
    assert r.status_code == 200
    run_id = r.json()["run_id"]
    assert run_id is not None

    # List.
    runs = client.get("/api/runs").json()
    assert any(x["id"] == run_id for x in runs)

    # Get.
    got = client.get(f"/api/runs/{run_id}").json()
    assert got["name"] == "Run A"
    assert "result" in got

    # Export JSON + CSV.
    rj = client.get(f"/api/runs/{run_id}/export", params={"fmt": "json"})
    assert rj.status_code == 200 and rj.text.strip().startswith("{")
    rc = client.get(f"/api/runs/{run_id}/export", params={"fmt": "csv"})
    assert rc.status_code == 200 and "RiskEngine Analysis Report" in rc.text

    # Delete.
    d = client.delete(f"/api/runs/{run_id}")
    assert d.status_code == 200
    assert client.get(f"/api/runs/{run_id}").status_code == 404


def test_analyze_rejects_empty_positions():
    r = client.post("/api/analyze", json={"positions": [], "config": LOCAL_CONFIG})
    assert r.status_code == 400
