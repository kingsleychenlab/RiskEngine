# RiskEngine

**A production-style portfolio risk analytics platform.** Upload positions, import
market data, and compute Value at Risk, Expected Shortfall, stress tests, exposure
analysis, and VaR backtests — every number derived from real, vectorized calculations
on real data. No placeholders, no fake analytics, no mock responses.

> ⚠️ **For research and educational use only. Not investment advice.**

---

## Overview

RiskEngine is a full-stack application built around a modular quantitative risk engine:

- **Backend** — Python + FastAPI. A separate module for each concern (returns, metrics,
  VaR, Monte Carlo, risk contribution, drawdown, stress, exposure, backtesting, market
  data, validation, reporting, persistence). NumPy-vectorized; handles 500+ assets, 10+
  years of daily data, and 100,000+ Monte Carlo paths in ~1 second.
- **Frontend** — React + TypeScript + Vite + Tailwind + Recharts. A clean, institutional
  analytics terminal with light/dark mode, loading skeletons, empty states, and precise
  currency/percentage formatting.
- **Two data modes** — automatic (Yahoo Finance via `yfinance`, cached to disk) or local
  (upload a historical price CSV). The app runs fully offline with local files or the
  bundled synthetic sample prices.

---

## Key features

| Area | Capabilities |
|------|--------------|
| **Portfolio** | CSV upload + validation, editable positions table, cost basis / market value, P&L |
| **Performance** | Daily/cumulative/annualized return, volatility, Sharpe, Sortino, Calmar, beta, alpha, tracking error, information ratio |
| **Value at Risk** | Historical, Parametric (Gaussian), Monte Carlo — at 90/95/99% over 1/5/10/20-day horizons |
| **Expected Shortfall** | ES (CVaR) for every VaR method |
| **Monte Carlo** | Multivariate-normal draws via Cholesky, configurable paths/horizon/seed, loss probability, best/worst outcomes |
| **Risk contribution** | Marginal, component, and percentage risk; per-asset VaR contribution (Euler decomposition) |
| **Drawdown** | Full underwater series, max drawdown, top-5 episodes with peak/trough/recovery/duration |
| **Stress testing** | 10 built-in historical scenarios + a custom sector/market/volatility shock builder |
| **Exposure** | By asset & sector, long/short/gross/net, HHI concentration, effective holdings |
| **Backtesting** | Rolling VaR breach detection, Kupiec POF test, Basel traffic-light classification |
| **Reports** | Save runs to SQLite, compare runs side-by-side, export CSV/JSON, delete |

---

## Architecture

```text
RiskEngine/
├── backend/
│   ├── app/
│   │   ├── api/routes.py          # FastAPI endpoints
│   │   ├── core/                  # config + constants
│   │   ├── models/schemas.py      # Pydantic request/response models
│   │   ├── risk/                  # returns, metrics, var, monte_carlo, contribution, drawdown
│   │   ├── stress/                # scenarios + engine
│   │   ├── services/              # market_data, validation, exposure, backtest, reports, analysis
│   │   ├── database/db.py         # SQLite persistence
│   │   └── main.py                # app entry point
│   ├── tests/                     # pytest suite (52 tests)
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── components/            # Layout, ui, charts, correlation heatmap
│       ├── pages/                 # Landing, Portfolio, Dashboard, VaR, Stress, Reports
│       ├── hooks/                 # app state + theme providers
│       ├── services/              # API client + formatters
│       └── types/                 # shared TypeScript models
├── sample_data/                   # portfolio, prices, custom scenarios, price generator
├── reports/                       # example exported reports
├── docker-compose.yml
└── README.md
```

The analysis pipeline is orchestrated by `services/analysis.py`, which composes the
independent risk modules into a single JSON payload consumed by the API, database, and UI.

---

## Risk formulas

Let `r_t` be daily portfolio returns, `n` the number of observations, and
`A = 252` trading days per year.

**Portfolio value & return** (buy-and-hold, fixed share quantities `q_i`):

```
V_t = Σ_i q_i · P_{i,t}          r_t = V_t / V_{t-1} − 1          w_i = q_i·P_{i,T} / Σ_j q_j·P_{j,T}
```

**Portfolio variance** (weights `w`, asset covariance `Σ`):

```
σ_p² = wᵀ Σ w            σ_p = √(wᵀ Σ w)
```

**Annualized return / volatility:**

```
R_ann = (Π (1 + r_t))^(A/n) − 1          σ_ann = stdev(r_t) · √A
```

**Sharpe ratio** (daily risk-free `r_f`):

```
Sharpe = mean(r_t − r_f) / stdev(r_t − r_f) · √A
```

**Sortino ratio** (downside deviation `σ_d` uses only returns below target):

```
σ_d = √(mean(min(r_t − r_f, 0)²)) · √A          Sortino = mean(r_t − r_f)·A / σ_d
```

**Maximum drawdown** (`W_t` = cumulative wealth):

```
MDD = min_t ( W_t / max_{s ≤ t} W_s − 1 )        Calmar = R_ann / |MDD|
```

**Historical VaR / Expected Shortfall** at confidence `c` (α = 1−c):

```
VaR_c = − quantile_α(r)          ES_c = − mean( r | r ≤ quantile_α(r) )
```

**Parametric (Gaussian) VaR / ES** (`z_α = Φ⁻¹(α)`, `φ` = standard normal pdf):

```
VaR_c = −(μ + σ · z_α)          ES_c = −(μ − σ · φ(z_α)/α)
```

**Marginal / component / percentage risk contribution** (Euler decomposition):

```
MCR_i = (Σ w)_i / σ_p          CCR_i = w_i · MCR_i          PCR_i = CCR_i / σ_p
Σ_i CCR_i = σ_p                Σ_i PCR_i = 1
```

Each asset's VaR contribution is `PCR_i · VaR_portfolio`.

---

## VaR methodology

- **Historical** — non-parametric empirical quantile of realized daily returns. Makes no
  distributional assumption; captures fat tails and skew present in the sample.
- **Parametric** — assumes returns are Gaussian and uses the closed-form quantile above.
  Fast and smooth, but understates tail risk when returns are non-normal.
- **Monte Carlo** — draws correlated asset returns from a multivariate normal
  `N(μ, Σ)` using a Cholesky factor of the historical covariance, aggregates to the
  portfolio, and takes the empirical quantile of the simulated distribution. Reproducible
  via a fixed seed.

**Horizon scaling.** Multi-day historical and Monte-Carlo VaR use the square-root-of-time
rule (`VaR_h = VaR_1·√h`); parametric VaR scales the mean by `h` and volatility by `√h`.
All figures are reported as positive loss fractions of portfolio value, with `ES ≥ VaR`.

**Backtesting.** A rolling historical VaR is estimated from a trailing window and compared
to realized next-day returns. Breaches feed the **Kupiec proportion-of-failures** test
(likelihood ratio vs χ²₁) and a **Basel traffic-light** zone (green/yellow/red) from the
cumulative binomial of the observed breach count.

---

## Stress-testing methodology

A scenario is a set of shocks by **sector**, plus a default **Market** shock and an
informational **Volatility** shock. For each holding:

```
shock_i = sector_shock            if the scenario names the holding's sector
        = β_i · Market_shock      otherwise (β_i defaults to 1)
loss_i  = market_value_i · shock_i
```

Portfolio, sector, and asset losses, the new portfolio value, percentage drawdown, and the
largest contributors are reported. **Results are deterministic estimates based on the
selected assumptions — not forecasts**, and are labelled as such in the UI.

Built-in scenarios: 2008 Financial Crisis, March 2020 Crash, 2022 Rate Selloff, Dot-com
Crash, Black Monday 1987, Volatility Spike, Technology Sector Crash, Energy Price Shock,
Interest-Rate Shock, Broad Market Decline. Shock magnitudes are stylized calibrations of
each episode and are illustrative only.

---

## Installation

Prerequisites: **Python 3.11+** and **Node 18+**.

```bash
# Backend
cd backend
python3 -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Frontend (separate terminal)
cd frontend
npm install
```

---

## Development commands

**Run the backend** (from `backend/`, venv active):

```bash
uvicorn app.main:app --reload --port 8000
# API docs: http://localhost:8000/docs
```

**Run the frontend** (from `frontend/`):

```bash
npm run dev
# App: http://localhost:5173   (proxies /api → http://127.0.0.1:8000)
```

Open http://localhost:5173, click **Load sample portfolio**, then **Run analysis**. The
default "Local / Sample" data mode uses the bundled synthetic prices, so it works with no
internet access. Switch to **Yahoo Finance** mode for live data.

**Run with Docker:**

```bash
docker compose up --build
# Frontend: http://localhost:8080   Backend: http://localhost:8000
```

**Regenerate sample prices:**

```bash
python sample_data/generate_sample_prices.py
```

---

## Portfolio CSV format

```csv
ticker,quantity,purchase_price,sector
AAPL,20,185.50,Technology
MSFT,15,410.25,Technology
JPM,30,198.10,Financials
XOM,25,117.80,Energy
```

Required columns: `ticker`, `quantity`, `purchase_price`. `sector` is optional
(defaults to *Unclassified*). Validation reports clear errors for: empty files, missing
columns, non-numeric values, duplicate tickers, negative quantities, non-positive prices,
and (during analysis) missing price history or unsupported date formats in price files.

**Historical price CSV** (local mode) — a `date` column plus one column of prices per
ticker (wide), or `date,ticker,close` rows (long). Dates must be ISO `YYYY-MM-DD`.

---

## API documentation

Base path `/api`. Interactive docs at `/docs` (Swagger) and `/redoc`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/health` | Service health check |
| `GET`  | `/sample-portfolio` | Bundled diversified sample portfolio |
| `GET`  | `/sample-prices` | Bundled synthetic historical prices (CSV) |
| `POST` | `/validate` | Validate an uploaded portfolio CSV (multipart) |
| `POST` | `/analyze` | Run the full analysis; optionally save the run |
| `GET`  | `/scenarios` | List built-in stress scenarios |
| `POST` | `/stress` | Run selected + custom stress scenarios |
| `GET`  | `/runs` | List saved runs |
| `GET`  | `/runs/{id}` | Fetch a saved run (full payload) |
| `DELETE` | `/runs/{id}` | Delete a saved run |
| `GET`  | `/runs/{id}/export?fmt=csv\|json` | Export a saved run |

---

## Testing

```bash
cd backend
source .venv/bin/activate
pytest                    # 52 tests
pytest -v                 # verbose
```

The suite covers portfolio validation, return/volatility/Sharpe/Sortino/drawdown metrics,
historical/parametric/Monte-Carlo VaR and ES, risk contribution, stress testing, exposure,
VaR backtesting (Kupiec), and all API endpoints. It includes **mathematical sanity checks
against closed-form results** (e.g. parametric VaR vs the Gaussian quantile, MC VaR
converging to the analytic single-asset VaR, component risk contributions summing to
portfolio volatility) and uses **fixed seeds** for all Monte Carlo tests.

Typecheck / build the frontend:

```bash
cd frontend
npm run build             # tsc --noEmit && vite build
```

---

## Screenshots

Run the app locally and capture:

- **Landing** — hero + dashboard preview
- **Portfolio** — editable positions table, validation, data-source & analysis settings
- **Dashboard** — summary cards, performance/returns/drawdown/distribution charts,
  rolling vol & Sharpe, sector/asset exposure, risk contribution, correlation heatmap
- **Value at Risk** — method/confidence/horizon selectors, distributions, backtest breaches
- **Stress Testing** — historical scenarios, custom builder, before/after comparison
- **Reports** — saved runs, comparison table, CSV/JSON export

_(Add images to a `docs/` folder and reference them here.)_

---

## Known limitations

- Monte Carlo assumes multivariate-normal returns; it does not model fat tails, skew, or
  volatility clustering (a Student-t or historical-bootstrap variant would improve tails).
- Multi-day VaR uses the square-root-of-time rule, which assumes i.i.d. returns.
- Stress scenarios are stylized, deterministic estimates — not calibrated forecasts.
- Beta/alpha require a benchmark with overlapping history; otherwise they are omitted.
- `yfinance` depends on an unofficial Yahoo Finance endpoint; use local mode for
  guaranteed reproducibility. Prices are cached on disk with a configurable TTL.
- The bundled `sample_prices.csv` is **synthetic** (correlated GBM) for offline demos —
  it is not real market history. Use Yahoo Finance mode for real data.

---

## Disclaimer

RiskEngine is provided for **research and educational purposes only**. It is not
investment advice, and nothing it produces should be relied upon for actual trading or
risk-management decisions. Risk models are approximations and can materially understate
real-world losses. Use at your own risk.
