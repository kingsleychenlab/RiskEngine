// TypeScript models mirroring the RiskEngine API payloads.

export interface Position {
  ticker: string;
  quantity: number;
  purchase_price: number;
  sector: string;
}

export interface ValidationResponse {
  valid: boolean;
  positions: Position[];
  errors: string[];
  warnings: string[];
}

export interface AnalysisConfig {
  data_mode: "auto" | "local";
  start?: string | null;
  end?: string | null;
  benchmark?: string | null;
  risk_free_rate: number;
  mc_simulations: number;
  mc_horizon: number;
  mc_seed: number;
  price_csv?: string | null;
  benchmark_csv?: string | null;
}

export interface PositionDetail {
  ticker: string;
  sector: string;
  quantity: number;
  purchase_price: number;
  latest_price: number;
  market_value: number;
  weight: number;
  pnl: number;
  pnl_pct: number;
}

export interface Metrics {
  annualized_return: number;
  annualized_volatility: number;
  sharpe_ratio: number;
  sortino_ratio: number;
  max_drawdown: number;
  calmar_ratio: number;
  cumulative_return: number;
  beta?: number;
  alpha?: number;
  tracking_error?: number;
  information_ratio?: number;
}

export interface VaREntry {
  method: string;
  confidence: number;
  horizon_days: number;
  var: number;
  expected_shortfall: number;
}

export interface MonteCarlo {
  n_simulations: number;
  horizon_days: number;
  seed: number;
  mean_return: number;
  median_return: number;
  std_return: number;
  loss_probability: number;
  best_case: number;
  worst_case: number;
  var: Record<string, number>;
  expected_shortfall: Record<string, number>;
  histogram: { bins: number[]; counts: number[] };
}

export interface RiskContribution {
  tickers: string[];
  weights: number[];
  marginal: number[];
  component: number[];
  percentage: number[];
  var_contribution: number[];
  portfolio_volatility: number;
}

export interface DrawdownPeriod {
  start: string;
  bottom: string;
  recovery: string | null;
  depth: number;
  length_days: number;
  to_bottom_days: number;
  recovered: boolean;
}

export interface Exposure {
  total_value: number;
  gross_exposure: number;
  net_exposure: number;
  long_exposure: number;
  short_exposure: number;
  hhi: number;
  effective_holdings: number;
  concentration_label: string;
  asset_exposures: {
    ticker: string;
    sector: string;
    market_value: number;
    weight: number;
    gross_weight: number;
  }[];
  sector_exposures: { sector: string; market_value: number; weight: number }[];
  largest_positions: {
    ticker: string;
    sector: string;
    market_value: number;
    weight: number;
    gross_weight: number;
  }[];
}

export interface Backtest {
  confidence: number;
  window: number;
  observations: number;
  breaches: number;
  expected_breaches: number;
  breach_rate: number;
  expected_rate: number;
  kupiec_lr: number;
  kupiec_p_value: number;
  kupiec_reject: boolean;
  traffic_light: string;
  var_series: { date: string; ret: number; var_threshold: number; breach: boolean }[];
  breach_list: { date: string; actual_return: number; var_threshold: number }[];
}

export interface TimePoint {
  date: string;
  [key: string]: number | string | null;
}

export interface AnalysisResult {
  meta: {
    source: string;
    start: string;
    end: string;
    n_assets: number;
    n_observations: number;
    missing_tickers: string[];
    benchmark: boolean;
    risk_free_rate: number;
    runtime_seconds: number;
  };
  portfolio: {
    current_value: number;
    cost_basis: number;
    total_pnl: number;
    total_pnl_pct: number;
    positions: PositionDetail[];
  };
  metrics: Metrics;
  var: { grid: VaREntry[]; monte_carlo: MonteCarlo };
  risk_contribution: RiskContribution;
  drawdown: {
    max_drawdown: number;
    series: { date: string; drawdown: number }[];
    top_periods: DrawdownPeriod[];
  };
  exposure: Exposure;
  backtest: Backtest;
  correlation: { tickers: string[]; matrix: number[][] };
  covariance: { tickers: string[]; matrix: number[][] };
  timeseries: {
    performance: TimePoint[];
    returns: { date: string; ret: number }[];
    drawdown: { date: string; drawdown: number }[];
    rolling_volatility: { date: string; vol: number }[];
    rolling_sharpe: { date: string; sharpe: number }[];
    return_distribution: { bins: number[]; counts: number[] };
  };
}

export interface StressAssetLoss {
  ticker: string;
  sector: string;
  market_value: number;
  shock: number;
  loss: number;
}

export interface StressResult {
  scenario_key: string;
  scenario_name: string;
  description: string;
  current_value: number;
  stressed_value: number;
  total_loss: number;
  pct_change: number;
  volatility_shock: number;
  asset_losses: StressAssetLoss[];
  sector_losses: { sector: string; market_value: number; loss: number; shock: number }[];
  largest_contributors: StressAssetLoss[];
  is_estimate: boolean;
}

export interface ScenarioInfo {
  key: string;
  name: string;
  description: string;
  shocks: Record<string, number>;
}

export interface RunSummary {
  id: number;
  name: string;
  created_at: string;
  source: string | null;
  n_assets: number | null;
  current_value: number | null;
  ann_return: number | null;
  ann_vol: number | null;
  sharpe: number | null;
  max_drawdown: number | null;
  var_95: number | null;
  es_95: number | null;
}
