"""SQLite persistence for saved analysis runs.

Uses the stdlib ``sqlite3`` driver (no ORM) to keep the app dependency-light and
fully self-contained. Full analysis payloads are stored as JSON text.
"""
from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from ..core.config import get_settings

_SCHEMA = """
CREATE TABLE IF NOT EXISTS analysis_runs (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    created_at    TEXT NOT NULL,
    source        TEXT,
    n_assets      INTEGER,
    current_value REAL,
    ann_return    REAL,
    ann_vol       REAL,
    sharpe        REAL,
    max_drawdown  REAL,
    var_95        REAL,
    es_95         REAL,
    positions     TEXT NOT NULL,   -- JSON
    config        TEXT NOT NULL,   -- JSON
    result        TEXT NOT NULL    -- JSON (full analysis payload)
);
"""


def _connect() -> sqlite3.Connection:
    path: Path = get_settings().database_path
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _connect() as conn:
        conn.executescript(_SCHEMA)


def _summary_row(name: str, positions: list[dict], config: dict, result: dict) -> dict:
    m = result.get("metrics", {})
    pf = result.get("portfolio", {})
    # 95% / 1-day historical VaR + ES from the grid.
    var_95 = es_95 = 0.0
    for g in result.get("var", {}).get("grid", []):
        if g["method"] == "historical" and g["confidence"] == 0.95 and g["horizon_days"] == 1:
            var_95, es_95 = g["var"], g["expected_shortfall"]
            break
    return {
        "name": name,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "source": result.get("meta", {}).get("source"),
        "n_assets": result.get("meta", {}).get("n_assets"),
        "current_value": pf.get("current_value"),
        "ann_return": m.get("annualized_return"),
        "ann_vol": m.get("annualized_volatility"),
        "sharpe": m.get("sharpe_ratio"),
        "max_drawdown": m.get("max_drawdown"),
        "var_95": var_95,
        "es_95": es_95,
        "positions": json.dumps(positions),
        "config": json.dumps(config),
        "result": json.dumps(result),
    }


def save_run(name: str, positions: list[dict], config: dict, result: dict) -> int:
    init_db()
    row = _summary_row(name, positions, config, result)
    with _connect() as conn:
        cur = conn.execute(
            """
            INSERT INTO analysis_runs
                (name, created_at, source, n_assets, current_value, ann_return, ann_vol,
                 sharpe, max_drawdown, var_95, es_95, positions, config, result)
            VALUES
                (:name, :created_at, :source, :n_assets, :current_value, :ann_return, :ann_vol,
                 :sharpe, :max_drawdown, :var_95, :es_95, :positions, :config, :result)
            """,
            row,
        )
        return int(cur.lastrowid)


def list_runs() -> list[dict[str, Any]]:
    init_db()
    with _connect() as conn:
        rows = conn.execute(
            """
            SELECT id, name, created_at, source, n_assets, current_value, ann_return,
                   ann_vol, sharpe, max_drawdown, var_95, es_95
            FROM analysis_runs ORDER BY id DESC
            """
        ).fetchall()
    return [dict(r) for r in rows]


def get_run(run_id: int) -> dict[str, Any] | None:
    init_db()
    with _connect() as conn:
        row = conn.execute("SELECT * FROM analysis_runs WHERE id = ?", (run_id,)).fetchone()
    if row is None:
        return None
    d = dict(row)
    d["positions"] = json.loads(d["positions"])
    d["config"] = json.loads(d["config"])
    d["result"] = json.loads(d["result"])
    return d


def delete_run(run_id: int) -> bool:
    init_db()
    with _connect() as conn:
        cur = conn.execute("DELETE FROM analysis_runs WHERE id = ?", (run_id,))
        return cur.rowcount > 0
