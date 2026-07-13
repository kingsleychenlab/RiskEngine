"""Portfolio validation tests."""
from __future__ import annotations

from app.services.validation import validate_portfolio_csv

GOOD = "ticker,quantity,purchase_price,sector\nAAPL,20,185.50,Technology\nMSFT,15,410.25,Technology\n"


def test_valid_portfolio_parses():
    r = validate_portfolio_csv(GOOD)
    assert r.valid
    assert len(r.positions) == 2
    assert r.positions[0].ticker == "AAPL"
    assert r.positions[0].sector == "Technology"
    assert not r.errors


def test_empty_file():
    r = validate_portfolio_csv("")
    assert not r.valid
    assert any("empty" in e.lower() for e in r.errors)


def test_missing_column():
    r = validate_portfolio_csv("ticker,quantity\nAAPL,10\n")
    assert not r.valid
    assert any("purchase_price" in e for e in r.errors)


def test_invalid_number():
    r = validate_portfolio_csv("ticker,quantity,purchase_price\nAAPL,abc,185\n")
    assert not r.valid
    assert any("not a valid number" in e for e in r.errors)


def test_duplicate_ticker():
    csv = "ticker,quantity,purchase_price\nAAPL,10,100\nAAPL,5,110\n"
    r = validate_portfolio_csv(csv)
    assert not r.valid
    assert any("duplicate" in e.lower() for e in r.errors)


def test_negative_quantity():
    r = validate_portfolio_csv("ticker,quantity,purchase_price\nAAPL,-5,100\n")
    assert not r.valid
    assert any("negative" in e.lower() for e in r.errors)


def test_nonpositive_price():
    r = validate_portfolio_csv("ticker,quantity,purchase_price\nAAPL,5,0\n")
    assert not r.valid
    assert any("positive" in e.lower() for e in r.errors)


def test_missing_sector_warns_but_valid():
    r = validate_portfolio_csv("ticker,quantity,purchase_price\nAAPL,5,100\n")
    assert r.valid
    assert r.positions[0].sector == "Unclassified"
    assert r.warnings
