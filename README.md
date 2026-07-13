<div align="center">

# RiskEngine

### A production-style portfolio risk analytics platform

**Value at Risk · Expected Shortfall · Monte Carlo · Stress Testing · Exposure · VaR Backtesting**

Python · FastAPI · NumPy · Pandas · SciPy · statsmodels · yfinance · SQLite
React · TypeScript · Vite · Tailwind CSS · Recharts · Docker

</div>

> ⚠️ **For research and educational use only. Not investment advice.** Risk models are
> approximations and can materially understate real-world losses. See the
> [Disclaimer](#disclaimer).

RiskEngine lets you upload portfolio positions, import historical market data, and compute
a full suite of institutional risk analytics — **every figure derived from real, vectorized
calculations on real data**. There are no placeholder values, no fabricated analytics, and
no mock API responses anywhere in the finished application. The backend handles 500+ assets,
10+ years of daily history, and 100,000+ Monte Carlo paths in about one second.

---

## Table of contents

1. [Why RiskEngine](#why-riskengine)
2. [Feature tour](#feature-tour)
3. [Screenshots](#screenshots)
4. [Quick start](#quick-start)
5. [Installation (detailed)](#installation-detailed)
6. [Running the application](#running-the-application)
7. [Configuration reference](#configuration-reference)
8. [Data handling](#data-handling)
9. [CSV format reference](#csv-format-reference)
10. [Architecture](#architecture)
11. [The analysis pipeline, step by step](#the-analysis-pipeline-step-by-step)
12. [Quantitative methodology & formulas](#quantitative-methodology--formulas)
13. [Stress-testing methodology](#stress-testing-methodology)
14. [VaR backtesting methodology](#var-backtesting-methodology)
15. [Complete API reference](#complete-api-reference)
16. [Frontend guide](#frontend-guide)
17. [Testing](#testing)
18. [Performance & benchmarks](#performance--benchmarks)
19. [Project structure](#project-structure)
20. [Tech stack](#tech-stack)
21. [Troubleshooting & FAQ](#troubleshooting--faq)
22. [Known limitations](#known-limitations)
23. [Roadmap](#roadmap)
24. [Glossary](#glossary)
25. [Disclaimer](#disclaimer)

---

## Why RiskEngine

Most "risk dashboards" are static mockups: hard-coded numbers, random data behind pretty
charts, buttons that do nothing. RiskEngine is the opposite. It is a working system where:

- **Every calculation is real.** Returns, volatility, VaR, Expected Shortfall, Monte Carlo,
  risk contributions, drawdowns, stress losses, exposure, and Kupiec backtests are all
  computed from the price data you provide.
- **Every button works.** Upload, validate, analyze, stress-test, save, compare, export,
  and delete are all wired to real endpoints.
- **It runs anywhere.** Use live Yahoo Finance data, upload your own price CSVs, or use the
  bundled synthetic sample data to run completely offline.
- **It is engineered like production software.** Typed Pydantic models, a modular risk
  engine (one concern per module), a typed React front end, 52 automated tests with
  closed-form mathematical sanity checks, Docker packaging, and a documented API.

The design goal is a tool that resembles a modern institutional trading/analytics terminal:
large readable metrics, compact tables, subtle borders, restrained animation, light/dark
themes, proper empty states, loading skeletons, and precise currency/percentage formatting.

---

## Feature tour

### Portfolio management
- Upload a portfolio CSV or edit positions directly in an inline table.
- Strict validation with precise, row-level error messages (see [CSV format](#csv-format-reference)).
- Live cost-basis summary; per-position market value, weight, and P&L after analysis.
- Choose data source (Yahoo Finance vs local/sample), benchmark, date range, risk-free rate,
  and Monte Carlo settings (paths, horizon, seed).

### Performance & risk metrics
Current portfolio value · daily returns · cumulative returns · annualized return · annualized
volatility · Sharpe · Sortino · maximum drawdown · Calmar · beta · alpha · tracking error ·
information ratio · correlation matrix · covariance matrix.

### Value at Risk & Expected Shortfall
- Three estimators: **Historical**, **Parametric (Gaussian)**, **Monte Carlo**.
- Confidence levels **90% / 95% / 99%**; holding periods **1 / 5 / 10 / 20 days**.
- Expected Shortfall (CVaR) for every method, always `ES ≥ VaR`.
- A full 24-row VaR/ES grid (historical + parametric × 3 confidences × 4 horizons) plus the
  Monte Carlo distribution.

### Monte Carlo simulation
- Correlated multivariate-normal asset returns via **Cholesky decomposition** of the
  historical covariance matrix.
- Configurable simulation count (1k–500k), forecast horizon, and a reproducible random seed.
- Reports the simulated return distribution (histogram), loss probability, VaR, Expected
  Shortfall, and best/worst outcomes. Draws are batched to bound memory.

### Risk contribution
Marginal, component, and percentage risk contributions plus each asset's contribution to
portfolio volatility and to VaR, using the exact **Euler decomposition** (contributions sum
to portfolio volatility; percentages sum to 1).

### Drawdown analysis
Full underwater (drawdown) series, maximum drawdown, and the **top five drawdown episodes**
with peak (start) date, trough (bottom) date, recovery date, depth, time-to-bottom, and
total duration.

### Stress testing
Ten built-in historical/thematic scenarios plus a custom sector/market/volatility shock
builder. For each scenario: estimated portfolio loss, asset-level loss, sector-level loss,
new portfolio value, largest risk contributors, and percentage drawdown — all clearly
labelled as **estimates based on the selected assumptions**.

### Exposure analysis
Exposure by asset and sector, long/short/gross/net exposure, Herfindahl-Hirschman
concentration index (HHI), effective number of holdings (`1/HHI`), a qualitative
concentration label, and the largest positions.

### VaR backtesting
Rolling historical VaR breach detection, breach frequency vs expected, the **Kupiec
proportion-of-failures** likelihood-ratio test, a **Basel traffic-light** classification,
and a breach-timeline visualization.

### Reports & persistence
Save analysis runs to SQLite, list and compare runs side-by-side, export any run to CSV or
JSON, and delete saved runs.

---

## Screenshots

Run the app locally (see [Quick start](#quick-start)) and capture these views. Add images to
a `docs/` folder and link them here.

| View | What to capture |
|------|-----------------|
| Landing | Hero, feature list, dashboard preview |
| Portfolio | Editable table, validation banner, data-source & analysis settings |
| Dashboard | Summary cards, performance/returns/drawdown/distribution charts, rolling vol & Sharpe, exposure, risk contribution, correlation heatmap, positions table |
| Value at Risk | Method/confidence/horizon selectors, method cards, distributions, backtest breaches, full grid |
| Stress Testing | Scenario grid, custom builder, comparison table, per-scenario asset/sector losses |
| Reports | Saved runs, comparison table, CSV/JSON export |

```
docs/
├── landing.png
├── dashboard.png
├── var.png
├── stress.png
└── reports.png
```
```md
![Dashboard](docs/dashboard.png)
```

---

## Quick start

The fastest path — **fully offline**, using the bundled synthetic sample data:

```bash
# 1) Backend
cd backend
python3 -m venv .venv && source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 2) Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**, click **Load sample portfolio**, then **Run analysis**. The
default "Local / Sample" data mode needs no internet. Switch to "Yahoo Finance" for live data.

Prefer containers?

```bash
docker compose up --build
# Frontend → http://localhost:8080   Backend → http://localhost:8000
```

---

## Installation (detailed)

### Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Python | 3.11+ | 3.12/3.13/3.14 all work; wheels for NumPy/Pandas/SciPy required |
| Node.js | 18+ | 20 LTS recommended |
| npm | 9+ | Ships with Node |
| Docker (optional) | 24+ | For `docker compose` |

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate            # Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

`requirements.txt` pins:

```
fastapi · uvicorn[standard] · pydantic · python-multipart
numpy · pandas · scipy · statsmodels · yfinance
pytest · httpx
```

> **Offline note.** `yfinance` is only needed for *automatic* data mode. If you only ever use
> local/sample data, the app still runs — auto mode will simply return a clear error if the
> package or network is unavailable.

### Frontend

```bash
cd frontend
npm install
```

This installs React, React Router, Recharts, Vite, TypeScript, and Tailwind. A
`package-lock.json` is committed for reproducible installs.

---

## Running the application

### Development (hot reload)

**Backend** (from `backend/`, venv active):

```bash
uvicorn app.main:app --reload --port 8000
```
- API root: `http://localhost:8000/`
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

**Frontend** (from `frontend/`):

```bash
npm run dev
```
- App: `http://localhost:5173`
- The Vite dev server proxies `/api/*` → `http://127.0.0.1:8000` (see `vite.config.ts`), so
  the browser only ever talks to `:5173`.

### Production build (frontend)

```bash
cd frontend
npm run build        # type-checks (tsc --noEmit) then builds with Vite → dist/
npm run preview      # serve the production build locally
```

### Docker (full stack)

```bash
docker compose up --build
```
- `backend` — FastAPI on `:8000`, with a named volume `riskengine-data` for the SQLite DB
  and the price cache, and `sample_data/` mounted read-only.
- `frontend` — the Vite build served by nginx on `:8080`, proxying `/api/` to the `backend`
  service over the compose network (`frontend/nginx.conf`).
- Set `RISKENGINE_ENABLE_YFINANCE=1` (default in compose) to allow live downloads inside the
  container.

### Regenerating sample prices

```bash
python sample_data/generate_sample_prices.py     # writes sample_data/sample_prices.csv
```

---

## Configuration reference

All backend settings are read from environment variables (see `backend/app/core/config.py`).

| Variable | Default | Description |
|----------|---------|-------------|
| `RISKENGINE_DATA_DIR` | `backend/data` | Directory for the SQLite DB and price cache (created automatically). |
| `RISKENGINE_DB_PATH` | `<data>/riskengine.db` | Full path to the SQLite database file. |
| `RISKENGINE_SAMPLE_DIR` | `<repo>/sample_data` | Location of the bundled sample portfolio & prices. |
| `RISKENGINE_ENABLE_YFINANCE` | `1` | `1` enables automatic (Yahoo Finance) mode; `0` disables it. |
| `RISKENGINE_CACHE_TTL_HOURS` | `12` | Freshness window for cached price series before re-download. |
| `RISKENGINE_CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed CORS origins. |

Analysis defaults (see `AnalysisConfig` in `backend/app/models/schemas.py`):

| Field | Default | Range / values |
|-------|---------|----------------|
| `data_mode` | `auto` | `auto` \| `local` |
| `benchmark` | `SPY` | any ticker or `null` |
| `risk_free_rate` | `0.04` | annual decimal |
| `mc_simulations` | `50000` | `1000`–`500000` |
| `mc_horizon` | `1` | `1`–`252` days |
| `mc_seed` | `42` | any integer (reproducible) |

Fixed engine constants (`backend/app/core/constants.py`): 252 trading days/year; confidence
levels `{0.90, 0.95, 0.99}`; holding periods `{1, 5, 10, 20}`.

---

## Data handling

RiskEngine supports **two data modes**, selectable per analysis.

### Automatic mode (Yahoo Finance)

- Downloads **adjusted close** prices via `yfinance` (`auto_adjust=True`).
- **Disk caching:** each ticker's series is cached as a CSV under `<data>/cache/`. A cached
  series is reused while it is younger than `RISKENGINE_CACHE_TTL_HOURS`; otherwise it is
  re-downloaded. This avoids hammering the endpoint on every request.
- Missing tickers (no data returned) are reported in `meta.missing_tickers` and excluded
  from the analysis rather than silently zero-filled.

### Local mode (upload / offline)

- Provide a historical price CSV; the app parses it and runs entirely offline — **no external
  API is contacted**.
- If you select local mode but do not upload a file, the frontend automatically falls back to
  the bundled `sample_data/sample_prices.csv`.
- The benchmark can live in a dedicated CSV (`benchmark_csv`) or as a column in the main price
  CSV.

> **On the bundled sample prices.** `sample_data/sample_prices.csv` is **synthetic** —
> generated by a correlated geometric Brownian motion (`generate_sample_prices.py`) so the app
> is demonstrable without a network. It is *not* real market history. For real data, use
> automatic mode. This is genuine sample data for offline demos, not fabricated analytics
> injected at runtime; all calculations still run on whatever prices you supply.

---

## CSV format reference

### Portfolio CSV

```csv
ticker,quantity,purchase_price,sector
AAPL,20,185.50,Technology
MSFT,15,410.25,Technology
JPM,30,198.10,Financials
XOM,25,117.80,Energy
```

| Column | Required | Rules |
|--------|----------|-------|
| `ticker` | ✅ | Non-empty; upper-cased; must be unique |
| `quantity` | ✅ | Numeric; `≥ 0` (negative → error; zero → warning) |
| `purchase_price` | ✅ | Numeric; `> 0` |
| `sector` | ➖ | Optional; defaults to `Unclassified` (with a warning) |

**Validation errors surfaced to the user:**

| Condition | Message example |
|-----------|-----------------|
| Empty file | "The uploaded file is empty." |
| Unparseable CSV | "Could not parse the file as CSV. Check the formatting." |
| Missing column | "Missing required column(s): purchase_price." |
| Non-numeric value | "Row 4: quantity 'abc' is not a valid number." |
| Duplicate ticker | "Row 5: duplicate ticker 'AAPL' (first seen on row 2)." |
| Negative quantity | "Row 3: negative quantity (-5.0) is not allowed." |
| Non-positive price | "Row 6: purchase_price must be positive (got 0)." |

Warnings (non-fatal) cover a zero quantity or a missing `sector` column.

### Historical price CSV (local mode)

**Wide format** — a `date` column plus one price column per ticker:

```csv
date,SPY,AAPL,MSFT,JPM,XOM
2024-01-02,472.65,185.64,370.87,170.10,99.20
2024-01-03,470.10,184.25,370.60,169.55,99.80
```

**Long format** — `date, ticker, close` (also accepts `price` / `adj_close`):

```csv
date,ticker,close
2024-01-02,SPY,472.65
2024-01-02,AAPL,185.64
```

Dates must be ISO `YYYY-MM-DD` (parsing failures raise a clear "unsupported date format"
error). Non-numeric price cells are coerced to `NaN` and forward-filled; all-empty columns
are dropped.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│  Browser (React + TypeScript + Vite + Tailwind + Recharts)                 │
│                                                                            │
│  Landing · Portfolio · Dashboard · Value at Risk · Stress · Reports        │
│      │ React Context (positions, config, result) + Theme provider          │
│      ▼                                                                      │
│  services/api.ts  ──────────  fetch /api/* ───────────────┐                │
└───────────────────────────────────────────────────────────┼───────────────┘
                                                            proxy (dev) / nginx (docker)
┌───────────────────────────────────────────────────────────┼───────────────┐
│  FastAPI  (app/main.py → app/api/routes.py)                ▼               │
│                                                                            │
│  services/analysis.py  ── orchestrates ──────────────────────────────────  │
│     ├── risk/returns.py       (returns, weights, portfolio value)          │
│     ├── risk/metrics.py       (Sharpe, Sortino, beta, alpha, …)            │
│     ├── risk/var.py           (historical / parametric VaR + ES)           │
│     ├── risk/monte_carlo.py   (Cholesky MVN simulation)                    │
│     ├── risk/contribution.py  (Euler risk decomposition)                   │
│     ├── risk/drawdown.py      (underwater series + episodes)               │
│     ├── services/exposure.py  (HHI, gross/net, sectors)                    │
│     ├── services/backtest.py  (rolling VaR, Kupiec, traffic light)         │
│     └── stress/engine.py      (scenario application)                       │
│                                                                            │
│  services/market_data.py  ── yfinance (cached) │ local CSV                 │
│  services/validation.py   ── portfolio CSV → typed positions              │
│  services/reports.py      ── CSV / JSON export                            │
│  database/db.py           ── SQLite persistence (saved runs)              │
└──────────────────────────────────────────────────────────────────────────┘
```

### Backend module reference

| Module | Responsibility | Key functions |
|--------|----------------|---------------|
| `core/config.py` | Env-driven settings, path setup | `get_settings()` (cached) |
| `core/constants.py` | Trading days, confidences, horizons, defaults | — |
| `risk/returns.py` | Return construction & weights | `asset_simple_returns`, `portfolio_value_series`, `portfolio_returns_from_value`, `current_weights`, `cumulative_returns` |
| `risk/metrics.py` | Performance/risk statistics | `annualized_return/volatility`, `sharpe_ratio`, `sortino_ratio`, `max_drawdown`, `calmar_ratio`, `beta`, `alpha`, `tracking_error`, `information_ratio`, `correlation_matrix`, `covariance_matrix`, `rolling_volatility`, `rolling_sharpe` |
| `risk/var.py` | VaR & ES estimators | `empirical_var_es`, `historical_var`, `parametric_var`, `monte_carlo_var`, `var_grid` |
| `risk/monte_carlo.py` | MVN Monte Carlo | `simulate_portfolio` (Cholesky + batched draws) |
| `risk/contribution.py` | Risk decomposition | `risk_contributions` |
| `risk/drawdown.py` | Drawdown analysis | `drawdown_series`, `analyze_drawdowns` |
| `stress/scenarios.py` | 10 built-in scenarios | `list_scenarios`, `get_scenario` |
| `stress/engine.py` | Apply shocks to positions | `run_stress`, `run_custom_stress` |
| `services/exposure.py` | Exposure & concentration | `analyze_exposure` |
| `services/backtest.py` | VaR backtesting | `backtest_var` (Kupiec + traffic light) |
| `services/market_data.py` | Price loading (auto/local) + cache | `load_prices_auto`, `load_prices_from_csv`, `parse_price_csv` |
| `services/validation.py` | Portfolio CSV validation | `validate_portfolio_csv` |
| `services/reports.py` | Export | `to_json`, `to_csv` |
| `services/analysis.py` | Orchestrator | `run_full_analysis` |
| `database/db.py` | SQLite persistence | `init_db`, `save_run`, `list_runs`, `get_run`, `delete_run` |
| `models/schemas.py` | Pydantic request/response models | — |
| `api/routes.py` | HTTP endpoints | — |
| `main.py` | App factory, CORS, lifespan | — |

### Frontend module reference

| Path | Responsibility |
|------|----------------|
| `src/App.tsx` | Router + Theme/App providers |
| `src/hooks/useApp.tsx` | Global state: positions, config, result, `runAnalysis`, `loadSample` |
| `src/hooks/useTheme.tsx` | Light/dark theme provider (persisted) |
| `src/services/api.ts` | Typed API client |
| `src/services/format.ts` | Currency / percent / number / date formatters |
| `src/components/Layout.tsx` | Sidebar nav, header, Run-analysis button |
| `src/components/ui.tsx` | Panel, Metric, Button, Badge, Alert, EmptyState, Skeleton |
| `src/components/charts.tsx` | All Recharts visualizations (theme-aware) |
| `src/components/chartTheme.ts` | Light/dark chart palette |
| `src/components/CorrelationHeatmap.tsx` | Diverging-scale correlation grid |
| `src/pages/*` | Landing, Portfolio, Dashboard, VaRPage, StressPage, Reports |
| `src/types/index.ts` | TypeScript models mirroring API payloads |

---

## The analysis pipeline, step by step

`POST /api/analyze` runs `services/analysis.run_full_analysis`, which executes the following
(all vectorized with NumPy/Pandas):

1. **Load prices** — auto (yfinance, cached) or local CSV; align to the requested tickers and
   date range; report any tickers with no history.
2. **Build quantities & prices** — restrict to tickers with data; forward-fill gaps.
3. **Asset returns** — simple daily returns per asset (`P_t/P_{t−1} − 1`).
4. **Portfolio value series** — $V_t = \sum_i q_i P_{i,t}$ (true buy-and-hold; weights drift
   naturally with prices).
5. **Portfolio returns** — $r_t = V_t / V_{t-1} - 1$.
6. **Current weights & market values** — from the latest available price per asset.
7. **Position detail** — latest price, market value, weight, and P&L vs cost basis.
8. **Summary metrics** — annualized return/vol, Sharpe, Sortino, max drawdown, Calmar, and
   (if a benchmark overlaps) beta, alpha, tracking error, information ratio.
9. **Covariance & mean** — daily asset covariance `Σ` and mean vector `μ` for VaR/MC/contribution.
10. **VaR/ES grid** — historical + parametric across all confidence × horizon combinations.
11. **Monte Carlo** — `simulate_portfolio(μ, Σ, w, …)` → distribution, VaR, ES, loss prob,
    best/worst.
12. **Risk contribution** — Euler decomposition; per-asset VaR contribution scaled by the 95%
    1-day historical VaR.
13. **Drawdown analysis** — full series + top-5 episodes.
14. **Exposure** — HHI, gross/net/long/short, sector and asset breakdowns.
15. **Backtest** — rolling historical VaR breaches + Kupiec + traffic light.
16. **Matrices** — correlation and annualized covariance for display.
17. **Chart series** — cumulative performance (+ benchmark), daily returns, drawdown,
    rolling volatility (21d) and Sharpe (63d), and a return-distribution histogram.
18. **Timing** — total wall-clock runtime is measured and returned in `meta.runtime_seconds`.

The result is a single JSON payload (keys: `meta`, `portfolio`, `metrics`, `var`,
`risk_contribution`, `drawdown`, `exposure`, `backtest`, `correlation`, `covariance`,
`timeseries`) consumed by the API response, the database, and the UI.

---

## Quantitative methodology & formulas

> The equations below use GitHub-flavored LaTeX math and render on GitHub and in most
> Markdown previewers (e.g. VS Code). Each formula corresponds one-to-one with the code in
> `backend/app/risk/` and `backend/app/services/`.

**Notation.** $r_t$ = daily portfolio return; $n$ = number of return observations;
$A = 252$ (trading days per year); $w$ = vector of current portfolio weights;
$\Sigma$ = daily asset-return covariance matrix; $R_f$ = the annual risk-free rate you
supply, converted to a daily rate

$$r_f = (1 + R_f)^{1/A} - 1.$$

### Returns, value, and weights

For fixed share quantities $q_i$ and prices $P_{i,t}$ (latest date $T$):

$$V_t = \sum_i q_i\,P_{i,t}, \qquad r_t = \frac{V_t}{V_{t-1}} - 1, \qquad w_i = \frac{q_i\,P_{i,T}}{\sum_j q_j\,P_{j,T}}, \qquad C_t = \prod_{s \le t}(1 + r_s) - 1$$

Using the mark-to-market value series $V_t$ makes weights drift with prices automatically —
this is the true buy-and-hold return, not a fixed-weight approximation. $C_t$ is the
cumulative (compounded) return.

### Annualized return & volatility

$$R_{\text{ann}} = \left(\prod_{t=1}^{n}(1 + r_t)\right)^{A/n} - 1, \qquad \sigma_{\text{ann}} = \operatorname{stdev}(r_t)\,\sqrt{A}$$

$R_{\text{ann}}$ is the geometric compound annual growth rate; the sample standard deviation
uses $\text{ddof}=1$. If cumulative growth is non-positive (a total loss), the engine falls
back to arithmetic annualization to stay finite.

### Sharpe ratio

$$\text{Sharpe} = \frac{\operatorname{mean}(r_t - r_f)}{\operatorname{stdev}(r_t - r_f)}\,\sqrt{A}$$

Excess return per unit of total volatility, annualized. Returns $0$ when volatility is zero.

### Sortino ratio

$$\sigma_d = \sqrt{\operatorname{mean}\!\big(\min(r_t - r_f,\, 0)^2\big)}\,\sqrt{A}, \qquad \text{Sortino} = \frac{\operatorname{mean}(r_t - r_f)\,A}{\sigma_d}$$

Like Sharpe, but the denominator $\sigma_d$ (annualized downside deviation) penalizes only
returns below the target $r_f$, so upside variability is not treated as risk.

### Maximum drawdown & Calmar

$$W_t = \prod_{s \le t}(1 + r_s), \qquad \text{DD}_t = \frac{W_t}{\max_{s \le t} W_s} - 1 \le 0, \qquad \text{MDD} = \min_t \text{DD}_t, \qquad \text{Calmar} = \frac{R_{\text{ann}}}{\lvert \text{MDD}\rvert}$$

$W_t$ is the wealth index; MDD is the largest peak-to-trough decline. Calmar rewards return
per unit of worst-case loss.

### Beta & alpha (vs a benchmark $b$)

$$\beta = \frac{\operatorname{cov}(r_p,\, r_b)}{\operatorname{var}(r_b)}, \qquad \alpha = \Big(\operatorname{mean}(r_p) - \big[\,r_f + \beta\,(\operatorname{mean}(r_b) - r_f)\,\big]\Big)\,A$$

$\beta$ is market sensitivity; $\alpha$ (annualized Jensen's alpha) is the excess return
beyond what beta explains. Both require overlapping benchmark history.

### Tracking error & information ratio

$$a_t = r_{p,t} - r_{b,t}, \qquad \text{TE} = \operatorname{stdev}(a_t)\,\sqrt{A}, \qquad \text{IR} = \frac{\operatorname{mean}(a_t)\,A}{\text{TE}}$$

Tracking error is the annualized volatility of active returns $a_t$; the information ratio is
active return per unit of tracking error.

### Portfolio variance & covariance

$$\sigma_p^2 = w^{\top}\Sigma\,w, \qquad \sigma_p = \sqrt{w^{\top}\Sigma\,w}$$

The displayed covariance matrix is annualized ($\Sigma \cdot A$); the correlation matrix is
the Pearson correlation of daily returns.

### Value at Risk & Expected Shortfall

VaR and ES are reported as **positive loss fractions** of portfolio value; a 95% 1-day VaR of
$0.021$ means "we expect not to lose more than 2.1% on 95% of days." By construction
$\text{ES} \ge \text{VaR}$.

**Historical (empirical)** — at confidence $c$ with $\alpha = 1 - c$, using the empirical
$\alpha$-quantile $Q_\alpha(r)$:

$$\text{VaR}_c = -\,Q_\alpha(r), \qquad \text{ES}_c = -\,\operatorname{mean}\!\big(r \mid r \le Q_\alpha(r)\big)$$

No distributional assumption; captures the sample's fat tails and skew.

**Parametric (Gaussian)** — with $z_\alpha = \Phi^{-1}(\alpha)$ (negative), standard-normal
pdf $\varphi$, and sample mean/std $\mu,\sigma$:

$$\text{VaR}_c = -\big(\mu + \sigma\,z_\alpha\big), \qquad \text{ES}_c = -\Big(\mu - \sigma\,\tfrac{\varphi(z_\alpha)}{\alpha}\Big)$$

Fast and smooth; understates tail risk when returns are non-normal.

**Monte Carlo** — take the empirical $\text{VaR}_c$/$\text{ES}_c$ of the simulated portfolio
return distribution (below).

**Horizon scaling.** For an $h$-day holding period:

- **Historical:** square-root-of-time rule, $\text{VaR}_h = \text{VaR}_1\sqrt{h}$ (ES likewise).
- **Parametric:** scale the mean by $h$ and the volatility by $\sqrt{h}$, i.e. $\mu_h = \mu h$, $\sigma_h = \sigma\sqrt{h}$.
- **Monte Carlo:** the horizon is simulated **directly** by drawing from $\mathcal{N}(h\mu,\, h\Sigma)$ — no post-hoc scaling is applied.

All three assume i.i.d. daily returns.

### Monte Carlo simulation

Asset returns are modelled as multivariate normal, $R \sim \mathcal{N}(\mu, \Sigma)$. A
Cholesky factor $L$ (lower-triangular, with $L L^{\top} = \Sigma$) turns i.i.d.
standard-normal draws $Z$ into correlated returns. Assuming i.i.d. daily returns, the
cumulative $h$-day asset-return vector is approximately $\mathcal{N}(h\mu,\, h\Sigma)$, so a
single correlated draw yields a full horizon return with no per-day loop:

$$R_h = h\mu + Z\,\big(\sqrt{h}\,L\big)^{\top}, \qquad r_{\text{port}} = R_h\,w$$

where $Z$ is $n_{\text{sims}} \times N$ standard normal. Note $\operatorname{cov}\!\big(Z(\sqrt{h}L)^{\top}\big) = h\,L L^{\top} = h\Sigma$, as required.

- **Cholesky** with a jitter / eigenvalue-clip fallback for near-singular covariance.
- **Batched draws** (default 50k per batch) bound memory for very large simulation counts.
- **Reproducible** for a fixed seed (identical stream regardless of batch size).

Outputs: mean/median/std of simulated returns, loss probability $P(r < 0)$, best/worst
outcome, VaR & ES at each confidence, and a 60-bin histogram.

### Risk contribution (Euler decomposition)

Portfolio volatility $\sigma_p = \sqrt{w^{\top}\Sigma w}$ is homogeneous of degree 1 in $w$,
so Euler's theorem gives an exact additive split. With marginal (MCR), component (CCR), and
percentage (PCR) contributions:

$$\text{MCR}_i = \frac{(\Sigma w)_i}{\sigma_p} = \frac{\partial \sigma_p}{\partial w_i}, \qquad \text{CCR}_i = w_i\,\text{MCR}_i, \qquad \text{PCR}_i = \frac{\text{CCR}_i}{\sigma_p}$$

$$\sum_i \text{CCR}_i = \sigma_p, \qquad \sum_i \text{PCR}_i = 1, \qquad \text{VaRC}_i = \text{PCR}_i \cdot \text{VaR}_{\text{portfolio}}$$

Volatility figures are annualized ($\cdot\sqrt{A}$). Each asset's VaR contribution
$\text{VaRC}_i$ splits the portfolio VaR by its risk share. This reveals which holdings
actually drive risk — often very different from their capital weights.

### Exposure & concentration

With signed market values $MV_i$:

$$\text{Gross} = \sum_i \lvert MV_i\rvert, \quad \text{Net} = \sum_i MV_i, \quad \text{Long} = \!\!\sum_{MV_i > 0}\!\! MV_i, \quad \text{Short} = \!\!\sum_{MV_i < 0}\!\! MV_i$$

$$\text{HHI} = \sum_i \left(\frac{\lvert MV_i\rvert}{\text{Gross}}\right)^{\!2}, \qquad N_{\text{eff}} = \frac{1}{\text{HHI}}$$

The Herfindahl-Hirschman Index ranges from $1/N$ (perfectly diversified) to $1$ (a single
position). The effective number of holdings $N_{\text{eff}}$ is the count of equally-weighted
positions with the same concentration. The UI labels HHI qualitatively (Diversified →
Highly concentrated).

---

## Stress-testing methodology

A scenario is a dictionary of shocks by **sector**, plus a default **Market** shock and an
informational **Volatility** shock (which is displayed but not applied to prices). For each
holding $i$ with sector $s_i$ and market value $MV_i$:

$$\text{shock}_i = \begin{cases} \text{shock}_{s_i} & \text{if the scenario names sector } s_i \\[4pt] \beta_i \cdot \text{shock}_{\text{Market}} & \text{otherwise } (\beta_i \text{ defaults to } 1) \end{cases} \qquad \text{loss}_i = MV_i \cdot \text{shock}_i$$

The engine reports, per scenario: total portfolio loss, new (stressed) portfolio value,
percentage drawdown, sector-level losses (with value-weighted average shock), asset-level
losses, and the largest contributors. **Results are deterministic estimates based on the
chosen assumptions — not forecasts** — and are labelled as such throughout the UI.

**Built-in scenarios** (stylized calibrations, illustrative only): 2008 Financial Crisis,
March 2020 Crash, 2022 Interest-Rate Selloff, Dot-com Crash, Black Monday (1987), Volatility
Spike, Technology Sector Crash, Energy Price Shock, Interest-Rate Shock, Broad Market Decline.

**Custom scenarios** — specify any sector/market/volatility shocks, e.g.
```
Technology: −15%   Financials: −10%   Energy: +8%   Market: −12%   Volatility: +40%
```
See `sample_data/custom_scenarios.json` for ready-to-paste examples.

---

## VaR backtesting methodology

RiskEngine estimates a **rolling one-day historical VaR** from a trailing window and compares
it to the realized next-day return. A *breach* is a day whose loss exceeds the predicted VaR.

- **Breach frequency** — observed breaches vs the expected `(1 − c)` rate.
- **Kupiec proportion-of-failures (POF)** — a likelihood-ratio test of whether the observed
  number of breaches $x$ in $n$ observations matches the model's assumed exceedance
  probability $p = 1 - c$, where $\hat\pi = x/n$:

$$\text{LR}_{\text{POF}} = -2\ln\!\left[\frac{(1-p)^{\,n-x}\,p^{\,x}}{(1-\hat\pi)^{\,n-x}\,\hat\pi^{\,x}}\right] \;\sim\; \chi^2_1$$

  A p-value $< 0.05$ rejects the model as mis-calibrated.
- **Basel traffic light** — from the cumulative binomial probability of observing $x$
  breaches, $F(x) = \sum_{k=0}^{x}\binom{n}{k}p^k(1-p)^{n-k}$: green ($F < 0.95$), yellow
  ($0.95 \le F < 0.9999$), red ($F \ge 0.9999$).
- **Breach timeline** — the return series, the VaR threshold, and highlighted breach days.

---

## Complete API reference

Base path: **`/api`**. Interactive docs: **`/docs`** (Swagger), **`/redoc`**.

### `GET /health`
Health check. → `{"status":"ok","app":"RiskEngine"}`

### `GET /sample-portfolio`
Returns the bundled diversified sample portfolio, validated.
```json
{ "valid": true, "positions": [ { "ticker": "AAPL", "quantity": 40, "purchase_price": 185.5, "sector": "Technology" } ], "errors": [], "warnings": [] }
```

### `GET /sample-prices`
Returns the bundled synthetic price CSV as `text/plain`.

### `POST /validate`
Validate an uploaded portfolio CSV. **multipart/form-data**, field `file`.
```bash
curl -F "file=@sample_data/sample_portfolio.csv" http://localhost:8000/api/validate
```
→ `ValidationResponse` (`valid`, `positions[]`, `errors[]`, `warnings[]`).

### `POST /analyze`
Run the full analysis; optionally persist it.

**Request**
```json
{
  "positions": [
    {"ticker": "AAPL", "quantity": 40, "purchase_price": 185.5, "sector": "Technology"},
    {"ticker": "XOM",  "quantity": 45, "purchase_price": 117.8, "sector": "Energy"}
  ],
  "config": {
    "data_mode": "local",
    "benchmark": "SPY",
    "risk_free_rate": 0.04,
    "mc_simulations": 50000,
    "mc_horizon": 1,
    "mc_seed": 42,
    "price_csv": "date,SPY,AAPL,XOM\n2024-01-02,472.6,185.6,99.2\n..."
  },
  "save": false,
  "name": "My Run"
}
```
For `data_mode: "auto"`, omit `price_csv`; prices are fetched from Yahoo Finance.

**Response (abridged).** Real values from the two-position request above on the bundled
sample prices — `…` marks omitted array elements:
```json
{
  "run_id": null,
  "result": {
    "meta": {"source":"local","start":"2020-09-25","end":"2026-07-10","n_assets":2,
             "n_observations":1511,"missing_tickers":[],"benchmark":true,
             "risk_free_rate":0.04,"runtime_seconds":0.05},
    "portfolio": {"current_value":12423.05,"cost_basis":12721.0,"total_pnl":-297.95,
                  "total_pnl_pct":-0.0234,"positions":[ … ]},
    "metrics": {"annualized_return":0.037,"annualized_volatility":0.227,
                "sharpe_ratio":0.101,"sortino_ratio":0.145,"max_drawdown":-0.472,
                "calmar_ratio":0.078,"beta":0.243,"alpha":0.032, … },
    "var": {"grid":[{"method":"historical","confidence":0.95,"horizon_days":1,
                     "var":0.023,"expected_shortfall":0.029}, … 24 entries],
            "monte_carlo":{"n_simulations":50000,"seed":42,"loss_probability":0.494,
                           "var":{"90":…,"95":0.0239,"99":…},"histogram":{…}, … }},
    "risk_contribution": {"tickers":["AAPL","XOM"],"percentage":[ … ], … },
    "drawdown": {"max_drawdown":-0.472,"series":[…],"top_periods":[…]},
    "exposure": {"hhi":0.676,"effective_holdings":1.48, … },
    "backtest": {"breaches":79,"observations":1259,"kupiec_p_value":0.046,
                 "traffic_light":"yellow", … },
    "correlation": {"tickers":["AAPL","XOM"],"matrix":[[1.0, …],[…, 1.0]]},
    "covariance":  {"tickers":["AAPL","XOM"],"matrix":[[…]]},
    "timeseries":  {"performance":[…],"returns":[…],"drawdown":[…],
                    "rolling_volatility":[…],"rolling_sharpe":[…],
                    "return_distribution":{"bins":[…],"counts":[…]}}
  }
}
```
(This concentrated two-stock example intentionally lands in the *yellow* traffic-light zone,
illustrating how the Kupiec test flags a borderline model.) Set `"save": true` with a `name`
to persist the run and receive its `run_id`.

**Errors:** `400` (no positions / not enough overlapping history / bad local CSV), `502`
(Yahoo Finance unavailable in auto mode).

### `GET /scenarios`
List the 10 built-in stress scenarios (`key`, `name`, `description`, `shocks`).

### `POST /stress`
Run selected and/or custom scenarios.
```json
{
  "positions": [ … ],
  "scenario_keys": ["gfc_2008", "covid_2020"],
  "custom_shocks": {"Technology": -0.2, "Market": -0.1},
  "custom_name": "My Scenario",
  "latest_prices": {"AAPL": 190.2, "XOM": 101.5}
}
```
`latest_prices` (from a prior analysis) give accurate market values; otherwise purchase price
is used. → `{ "results": [ StressResult, … ] }`.

### `GET /runs`
List saved runs (summary rows: id, name, created_at, value, metrics, 95% VaR/ES).

### `GET /runs/{id}`
Fetch a saved run, including the full `result` payload.

### `DELETE /runs/{id}`
Delete a saved run. → `{"deleted": id}` (or `404`).

### `GET /runs/{id}/export?fmt=csv|json`
Download a saved run as a multi-section CSV or pretty-printed JSON (as a file attachment).

> **Note:** runs are saved via `POST /analyze` with `"save": true`. The frontend Reports page
> uses this by re-running the current configuration with the save flag set.

---

## Frontend guide

A five-step workflow:

1. **Landing** — click **Upload portfolio** or **Load sample portfolio**.
2. **Portfolio** — upload a CSV (validated instantly) or edit the inline table. Pick a data
   source (Yahoo Finance vs Local/Sample), benchmark, date range, risk-free rate, and Monte
   Carlo settings. Click **Run analysis**.
3. **Dashboard** — headline cards (value, ann. return, ann. vol, Sharpe, max drawdown, 95%
   VaR, 95% ES) and the full chart suite: performance vs benchmark, daily returns, drawdowns,
   return distribution, rolling volatility, rolling Sharpe, sector & asset exposure, risk
   contribution, correlation heatmap, top drawdowns, and the positions table.
4. **Value at Risk** — choose confidence / horizon / method; compare VaR vs ES across methods;
   inspect the historical, parametric, and Monte Carlo distributions; review the backtest and
   the full VaR/ES grid.
5. **Stress Testing** — select historical scenarios and/or build a custom one; review the
   before/after comparison and per-scenario asset & sector losses.
6. **Reports** — save the current run, select two or more to compare side-by-side, and export
   CSV/JSON or delete runs.

**Design details:** theme-aware charts (light/dark), tabular-number alignment, loading
skeletons, empty states with clear calls to action, precise currency/percentage formatting,
and analysis runtime shown in the header. State persists across page navigation (React
context) and survives reloads for positions/config (localStorage).

---

## Testing

52 backend tests (7 files) run in ~1.5s.

```bash
cd backend
source .venv/bin/activate
pytest                 # quiet
pytest -v              # verbose, per-test
pytest tests/test_var.py::test_parametric_var_closed_form
```

| File | Covers |
|------|--------|
| `test_validation.py` | Empty file, missing columns, invalid numbers, duplicates, negative quantity, non-positive price, missing-sector warning |
| `test_metrics.py` | Annualized return/vol, Sharpe, Sortino, max drawdown, beta=1 vs self, alpha=0 vs self, tracking error, portfolio value/weights, correlation diagonal |
| `test_var.py` | Historical VaR monotonic in confidence, **parametric VaR/ES vs closed form**, √-time scaling, ES = tail mean, parametric≈historical for normal data |
| `test_monte_carlo.py` | **Seed reproducibility**, seed independence, **MC VaR → analytic single-asset VaR**, batch-size invariance, loss-probability range |
| `test_contribution.py` | Component contributions sum to σ_p, percentages sum to 1, hand-computed 2-asset vol, VaR split |
| `test_stress_exposure_backtest.py` | Market/sector shock application, all 10 scenarios present, custom stress, HHI & effective holdings, long/short exposure, drawdown episodes, **Kupiec on well-calibrated data**, short-series handling |
| `test_api.py` | Health, validate upload, analyze (local mode), scenarios, stress, save→list→get→export→delete, empty-positions rejection |

The suite emphasizes **mathematical sanity checks against known/closed-form results** and uses
**fixed seeds** for all Monte Carlo tests. Frontend type-safety is enforced by
`npm run build` (`tsc --noEmit`).

---

## Performance & benchmarks

Measured on a developer laptop (Python 3.14, NumPy 2.5). Runtime is displayed in the app.

| Workload | Result |
|----------|--------|
| Sample portfolio (12 assets, ~1,500 days, 50k MC) | ~0.05–0.07 s |
| **500 assets × 2,520 days (10y) × 100,000 MC paths** | **~1.3 s** |

Engineering notes: all time-series math is NumPy-vectorized (no Python loops over days);
Monte Carlo draws a single correlated horizon vector per path (no per-day loop) and batches to
bound memory; the covariance Cholesky has a PSD fallback; per-ticker price caching avoids
repeat downloads.

---

## Project structure

```text
RiskEngine/
├── backend/
│   ├── app/
│   │   ├── api/routes.py            # FastAPI endpoints
│   │   ├── core/
│   │   │   ├── config.py            # env-driven settings
│   │   │   └── constants.py         # trading days, confidences, horizons
│   │   ├── models/schemas.py        # Pydantic request/response models
│   │   ├── risk/
│   │   │   ├── returns.py           # returns, weights, portfolio value
│   │   │   ├── metrics.py           # Sharpe, Sortino, beta, alpha, …
│   │   │   ├── var.py               # historical / parametric VaR + ES
│   │   │   ├── monte_carlo.py       # Cholesky MVN simulation
│   │   │   ├── contribution.py      # Euler risk decomposition
│   │   │   └── drawdown.py          # underwater series + episodes
│   │   ├── stress/
│   │   │   ├── scenarios.py         # 10 built-in scenarios
│   │   │   └── engine.py            # apply shocks
│   │   ├── services/
│   │   │   ├── market_data.py       # yfinance (cached) + local CSV
│   │   │   ├── validation.py        # portfolio CSV validation
│   │   │   ├── exposure.py          # HHI, gross/net, sectors
│   │   │   ├── backtest.py          # rolling VaR + Kupiec + traffic light
│   │   │   ├── reports.py           # CSV / JSON export
│   │   │   └── analysis.py          # orchestrator
│   │   ├── database/db.py           # SQLite persistence
│   │   └── main.py                  # app entry point
│   ├── tests/                       # 7 files · 52 tests
│   ├── requirements.txt
│   ├── pytest.ini
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/              # Layout, ui, charts, chartTheme, CorrelationHeatmap
│   │   ├── pages/                   # Landing, Portfolio, Dashboard, VaRPage, StressPage, Reports
│   │   ├── hooks/                   # useApp, useTheme
│   │   ├── services/                # api, format
│   │   ├── types/                   # shared TS models
│   │   ├── App.tsx · main.tsx · index.css
│   ├── package.json · vite.config.ts · tailwind.config.js · tsconfig.json
│   ├── nginx.conf                   # docker static serving + API proxy
│   └── Dockerfile
├── sample_data/
│   ├── sample_portfolio.csv         # 12 diversified holdings
│   ├── sample_prices.csv            # synthetic ~6y history (12 tickers + SPY)
│   ├── generate_sample_prices.py    # regenerate prices
│   └── custom_scenarios.json        # example custom stress scenarios
├── reports/
│   ├── sample_report.json           # example JSON export
│   └── sample_report.csv            # example CSV export
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## Tech stack

| Layer | Technologies |
|-------|--------------|
| **Backend** | Python, FastAPI, Uvicorn, Pydantic v2, python-multipart |
| **Quant** | NumPy, Pandas, SciPy, statsmodels |
| **Market data** | yfinance (free; unofficial Yahoo Finance) |
| **Persistence** | SQLite (stdlib `sqlite3`, no ORM) |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, Recharts, React Router |
| **Tooling** | Pytest, httpx (test client), Docker, nginx |

No paid APIs. No secrets or API keys are required or stored.

---

## Troubleshooting & FAQ

**`yfinance` returns no data / auto mode errors.** The Yahoo Finance endpoint is unofficial
and rate-limited. Retry, reduce the ticker count, or use **local mode** with a price CSV for
reproducibility. Cached data lives in `<data>/cache/`.

**"Not enough overlapping price history."** Your tickers don't share enough common dates.
Widen the date range or ensure the price CSV covers all tickers.

**Frontend can't reach the API.** In dev, ensure the backend is on `:8000` (the Vite proxy
target). In Docker, the nginx config proxies `/api/` to the `backend` service.

**Vite dev server not reachable at `127.0.0.1:5173`.** Vite binds to `localhost` (IPv6) by
default — browsers handle this fine. For IPv4 tooling, run `npm run dev -- --host 127.0.0.1`.

**Reset saved runs / cache.** Delete `backend/data/` (SQLite DB + cache) or the
`riskengine-data` Docker volume.

**Does it work fully offline?** Yes — use Local/Sample data mode. Only automatic mode needs
the network.

**Where are results stored?** Saved runs go to SQLite (`<data>/riskengine.db`). Unsaved
analyses live only in the browser session.

---

## Known limitations

- **Gaussian Monte Carlo** — assumes multivariate-normal returns; it does not model fat tails,
  skew, or volatility clustering. A Student-t or historical-bootstrap variant would improve
  tail estimates.
- **Multi-day horizon scaling** (√-time for historical/parametric VaR; direct
  $\mathcal{N}(h\mu, h\Sigma)$ simulation for Monte Carlo) assumes i.i.d. daily returns.
- **Stress scenarios are stylized, deterministic estimates**, not calibrated forecasts.
- **Beta/alpha** require a benchmark with overlapping history; otherwise they are omitted.
- **yfinance** depends on an unofficial endpoint; local mode is the reproducible path. Prices
  are cached with a configurable TTL.
- **Bundled `sample_prices.csv` is synthetic** (correlated GBM) for offline demos — not real
  market history. Use automatic mode for real data.
- **VaR contribution** inherits the volatility percentage split (a Gaussian approximation),
  not a separate tail-based attribution.

---

## Roadmap

Natural extensions for a deeper project:

- Student-t and historical-bootstrap Monte Carlo; EWMA/GARCH covariance.
- Cornish-Fisher (skew/kurtosis-adjusted) parametric VaR.
- Multi-factor stress models with estimated betas per asset.
- Incremental/component VaR attribution from the simulated distribution.
- Rolling parametric/MC VaR backtests and Christoffersen independence tests.
- Position-level P&L attribution and scenario P&L waterfalls.
- Auth + multi-user run storage; scheduled data refresh.

---

## Glossary

| Term | Meaning |
|------|---------|
| **VaR** | Value at Risk — the loss not exceeded with probability `c` over a horizon. |
| **ES / CVaR** | Expected Shortfall — the average loss *given* a VaR breach. |
| **Sharpe** | Excess return per unit of total volatility. |
| **Sortino** | Excess return per unit of downside volatility. |
| **Beta** | Sensitivity of the portfolio to benchmark moves. |
| **Alpha** | Return beyond what beta (market exposure) explains. |
| **Drawdown** | Decline from a prior peak in the wealth curve. |
| **Calmar** | Annualized return divided by the absolute max drawdown. |
| **HHI** | Herfindahl-Hirschman Index — sum of squared weights; a concentration measure. |
| **Kupiec POF** | Likelihood-ratio test of whether observed VaR breach frequency matches the model. |
| **Traffic light** | Basel breach-count zones (green/yellow/red) for model adequacy. |
| **Cholesky** | Factorization `Σ = L Lᵀ` used to generate correlated normal draws. |
| **Euler decomposition** | Exact additive split of portfolio risk into per-asset contributions. |

---

## Disclaimer

RiskEngine is provided for **research and educational purposes only**. It is not investment
advice, and nothing it produces should be relied upon for actual trading or risk-management
decisions. Risk models are approximations and can materially understate real-world losses.
Market data obtained via `yfinance` comes from an unofficial source and may be inaccurate,
delayed, or unavailable. Use at your own risk.
