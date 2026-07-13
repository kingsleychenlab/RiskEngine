"""Built-in historical & thematic stress scenarios.

Shocks are expressed as decimal returns applied to positions. ``Market`` is the
default shock for any sector not explicitly named; sector keys override it.
``Volatility`` is an informational shock to the risk environment and is not
applied to prices directly. All figures are approximate, stylized calibrations
of the referenced episodes and are intended for illustration only.
"""
from __future__ import annotations

from dataclasses import dataclass


@dataclass
class Scenario:
    key: str
    name: str
    description: str
    shocks: dict[str, float]  # sector / "Market" / "Volatility" -> decimal shock


BUILTIN_SCENARIOS: dict[str, Scenario] = {
    s.key: s
    for s in [
        Scenario(
            "gfc_2008",
            "2008 Financial Crisis",
            "Global banking crisis and deleveraging (peak-to-trough, 2007-2009).",
            {
                "Market": -0.40,
                "Financials": -0.55,
                "Technology": -0.43,
                "Energy": -0.40,
                "Real Estate": -0.60,
                "Consumer Discretionary": -0.45,
                "Volatility": 1.50,
            },
        ),
        Scenario(
            "covid_2020",
            "March 2020 Market Crash",
            "COVID-19 liquidity shock and fastest bear market on record.",
            {
                "Market": -0.34,
                "Technology": -0.30,
                "Financials": -0.42,
                "Energy": -0.55,
                "Industrials": -0.40,
                "Volatility": 3.00,
            },
        ),
        Scenario(
            "rates_2022",
            "2022 Interest-Rate Selloff",
            "Aggressive Fed hiking cycle; long-duration assets repriced sharply.",
            {
                "Market": -0.20,
                "Technology": -0.33,
                "Financials": -0.15,
                "Energy": 0.45,
                "Utilities": -0.10,
                "Volatility": 0.60,
            },
        ),
        Scenario(
            "dotcom_2000",
            "Dot-com Crash",
            "Bursting of the technology/internet bubble (2000-2002).",
            {
                "Market": -0.49,
                "Technology": -0.78,
                "Financials": -0.20,
                "Energy": 0.10,
                "Volatility": 0.80,
            },
        ),
        Scenario(
            "black_monday_1987",
            "Black Monday (1987)",
            "Single-day global equity crash of October 19, 1987.",
            {"Market": -0.22, "Volatility": 1.00},
        ),
        Scenario(
            "vol_spike",
            "Volatility Spike",
            "Sudden risk-off shock with a sharp jump in implied volatility.",
            {"Market": -0.10, "Volatility": 0.80},
        ),
        Scenario(
            "tech_crash",
            "Technology Sector Crash",
            "Idiosyncratic collapse in technology valuations.",
            {"Technology": -0.30, "Market": -0.08},
        ),
        Scenario(
            "energy_shock",
            "Energy Price Shock",
            "Disorderly decline in energy prices.",
            {"Energy": -0.25, "Market": -0.05},
        ),
        Scenario(
            "rate_shock",
            "Interest-Rate Shock",
            "Abrupt upward repricing of rates hitting rate-sensitive sectors.",
            {"Financials": -0.12, "Technology": -0.15, "Utilities": -0.14, "Market": -0.10},
        ),
        Scenario(
            "broad_decline",
            "Broad Market Decline",
            "Uniform market-wide correction across all sectors.",
            {"Market": -0.15},
        ),
    ]
}


def list_scenarios() -> list[Scenario]:
    return list(BUILTIN_SCENARIOS.values())


def get_scenario(key: str) -> Scenario | None:
    return BUILTIN_SCENARIOS.get(key)
