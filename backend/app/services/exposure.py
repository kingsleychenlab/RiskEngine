"""Portfolio exposure and concentration analysis."""
from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class AssetExposure:
    ticker: str
    sector: str
    market_value: float
    weight: float  # signed net weight (market_value / net_value)
    gross_weight: float  # |market_value| / gross_value


@dataclass
class SectorExposure:
    sector: str
    market_value: float
    weight: float


@dataclass
class ExposureAnalysis:
    total_value: float  # net value
    gross_exposure: float
    net_exposure: float
    long_exposure: float
    short_exposure: float
    hhi: float  # Herfindahl-Hirschman index on gross weights (0..1)
    effective_holdings: float  # 1 / HHI
    concentration_label: str
    asset_exposures: list[AssetExposure] = field(default_factory=list)
    sector_exposures: list[SectorExposure] = field(default_factory=list)
    largest_positions: list[AssetExposure] = field(default_factory=list)


def _concentration_label(hhi: float) -> str:
    """Map an HHI value to a qualitative concentration description."""
    if hhi < 0.10:
        return "Diversified"
    if hhi < 0.18:
        return "Moderately concentrated"
    if hhi < 0.25:
        return "Concentrated"
    return "Highly concentrated"


def analyze_exposure(positions: list[dict]) -> ExposureAnalysis:
    """Compute exposure & concentration statistics.

    ``positions``: list of dicts with keys ticker, sector, market_value.
    Signed market values support long/short portfolios.
    """
    net_value = sum(p["market_value"] for p in positions)
    gross_value = sum(abs(p["market_value"]) for p in positions)
    long_exposure = sum(p["market_value"] for p in positions if p["market_value"] > 0)
    short_exposure = sum(p["market_value"] for p in positions if p["market_value"] < 0)

    asset_exposures: list[AssetExposure] = []
    sector_agg: dict[str, float] = {}
    hhi = 0.0
    for p in positions:
        mv = float(p["market_value"])
        sector = p.get("sector") or "Unclassified"
        gross_w = abs(mv) / gross_value if gross_value else 0.0
        hhi += gross_w ** 2
        asset_exposures.append(
            AssetExposure(
                ticker=p["ticker"],
                sector=sector,
                market_value=mv,
                weight=mv / net_value if net_value else 0.0,
                gross_weight=gross_w,
            )
        )
        sector_agg[sector] = sector_agg.get(sector, 0.0) + mv

    sector_exposures = [
        SectorExposure(
            sector=sec,
            market_value=mv,
            weight=mv / net_value if net_value else 0.0,
        )
        for sec, mv in sorted(sector_agg.items(), key=lambda kv: -abs(kv[1]))
    ]

    largest = sorted(asset_exposures, key=lambda a: -a.gross_weight)[:10]
    effective = (1.0 / hhi) if hhi > 0 else 0.0

    return ExposureAnalysis(
        total_value=net_value,
        gross_exposure=gross_value,
        net_exposure=net_value,
        long_exposure=long_exposure,
        short_exposure=short_exposure,
        hhi=hhi,
        effective_holdings=effective,
        concentration_label=_concentration_label(hhi),
        asset_exposures=asset_exposures,
        sector_exposures=sector_exposures,
        largest_positions=largest,
    )
