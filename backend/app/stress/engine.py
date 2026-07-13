"""Stress-test engine.

Applies a scenario's shocks to the current positions and reports estimated
portfolio, asset, and sector losses. Results are deterministic given the inputs
and are explicitly labelled as estimates based on the chosen assumptions.
"""
from __future__ import annotations

from dataclasses import dataclass, field

from .scenarios import Scenario


@dataclass
class AssetLoss:
    ticker: str
    sector: str
    market_value: float
    shock: float  # applied decimal shock
    loss: float  # negative = loss, positive = gain (currency)


@dataclass
class SectorLoss:
    sector: str
    market_value: float
    loss: float
    shock: float  # value-weighted average shock in the sector


@dataclass
class StressResult:
    scenario_key: str
    scenario_name: str
    description: str
    current_value: float
    stressed_value: float
    total_loss: float  # negative = loss
    pct_change: float  # total_loss / current_value
    volatility_shock: float
    asset_losses: list[AssetLoss] = field(default_factory=list)
    sector_losses: list[SectorLoss] = field(default_factory=list)
    largest_contributors: list[AssetLoss] = field(default_factory=list)
    is_estimate: bool = True


def _asset_shock(sector: str, shocks: dict[str, float], beta: float | None) -> float:
    """Resolve the shock for one asset.

    Sector-specific shocks take precedence. Otherwise the market shock is used,
    scaled by the asset beta when one is supplied.
    """
    if sector in shocks:
        return shocks[sector]
    market = shocks.get("Market", 0.0)
    if beta is not None:
        return beta * market
    return market


def run_stress(
    scenario: Scenario,
    positions: list[dict],
    betas: dict[str, float] | None = None,
) -> StressResult:
    """Run a single scenario.

    ``positions`` is a list of dicts with keys: ticker, sector, market_value.
    ``betas`` optionally maps ticker -> beta to scale the market shock.
    """
    betas = betas or {}
    shocks = scenario.shocks
    vol_shock = shocks.get("Volatility", 0.0)

    current_value = sum(p["market_value"] for p in positions)
    asset_losses: list[AssetLoss] = []
    sector_agg: dict[str, dict[str, float]] = {}

    for p in positions:
        ticker = p["ticker"]
        sector = p.get("sector") or "Unclassified"
        mv = float(p["market_value"])
        shock = _asset_shock(sector, shocks, betas.get(ticker))
        loss = mv * shock
        asset_losses.append(
            AssetLoss(ticker=ticker, sector=sector, market_value=mv, shock=shock, loss=loss)
        )
        agg = sector_agg.setdefault(sector, {"mv": 0.0, "loss": 0.0})
        agg["mv"] += mv
        agg["loss"] += loss

    total_loss = sum(a.loss for a in asset_losses)
    stressed_value = current_value + total_loss

    sector_losses = [
        SectorLoss(
            sector=sec,
            market_value=agg["mv"],
            loss=agg["loss"],
            shock=(agg["loss"] / agg["mv"]) if agg["mv"] else 0.0,
        )
        for sec, agg in sorted(sector_agg.items(), key=lambda kv: kv[1]["loss"])
    ]

    largest = sorted(asset_losses, key=lambda a: a.loss)[:10]

    return StressResult(
        scenario_key=scenario.key,
        scenario_name=scenario.name,
        description=scenario.description,
        current_value=current_value,
        stressed_value=stressed_value,
        total_loss=total_loss,
        pct_change=(total_loss / current_value) if current_value else 0.0,
        volatility_shock=vol_shock,
        asset_losses=asset_losses,
        sector_losses=sector_losses,
        largest_contributors=largest,
    )


def run_custom_stress(
    shocks: dict[str, float],
    positions: list[dict],
    name: str = "Custom Scenario",
    betas: dict[str, float] | None = None,
) -> StressResult:
    """Run a user-defined scenario from a raw shock dictionary."""
    scenario = Scenario(
        key="custom",
        name=name,
        description="User-defined scenario. Results are estimates based on the specified shocks.",
        shocks=shocks,
    )
    return run_stress(scenario, positions, betas)
