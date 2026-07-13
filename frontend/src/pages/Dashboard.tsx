import { useNavigate } from "react-router-dom";
import { useApp } from "../hooks/useApp";
import { Badge, Button, EmptyState, Metric, Panel } from "../components/ui";
import {
  DistributionChart,
  DrawdownChart,
  ExposureBars,
  PerformanceChart,
  ReturnsChart,
  RiskContribChart,
  RollingSharpeChart,
  RollingVolChart,
} from "../components/charts";
import { CorrelationHeatmap } from "../components/CorrelationHeatmap";
import { fmtCurrency, fmtNum, fmtPct, fmtSignedPct, signClass } from "../services/format";
import type { VaREntry } from "../types";

function var95(grid: VaREntry[]): { var: number; es: number } {
  const e = grid.find((g) => g.method === "historical" && g.confidence === 0.95 && g.horizon_days === 1);
  return { var: e?.var ?? 0, es: e?.expected_shortfall ?? 0 };
}

export function Dashboard() {
  const { result } = useApp();
  const navigate = useNavigate();

  if (!result) {
    return (
      <Panel>
        <EmptyState
          title="No analysis yet"
          message="Load a portfolio and run an analysis to populate the dashboard with live risk metrics and charts."
          action={<Button variant="primary" onClick={() => navigate("/portfolio")}>Go to portfolio</Button>}
        />
      </Panel>
    );
  }

  const { metrics: m, portfolio: pf, exposure: ex, risk_contribution: rc, drawdown: dd } = result;
  const v = var95(result.var.grid);

  const sectorData = ex.sector_exposures.map((s) => ({ label: s.sector, weight: Math.abs(s.weight) }));
  const assetData = ex.asset_exposures
    .slice()
    .sort((a, b) => b.gross_weight - a.gross_weight)
    .slice(0, 12)
    .map((a) => ({ label: a.ticker, weight: a.gross_weight }));
  const rcData = rc.tickers.map((t, i) => ({ label: t, weight: rc.weights[i], risk: rc.percentage[i] }));

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted mt-0.5">
            {result.meta.n_assets} assets · {result.meta.n_observations} observations ·{" "}
            {result.meta.source === "auto" ? "Yahoo Finance" : "local data"}
          </p>
        </div>
        <Badge tone="accent">Computed in {result.meta.runtime_seconds.toFixed(3)}s</Badge>
      </div>

      {result.meta.missing_tickers.length > 0 && (
        <div className="text-xs text-warn">
          No price history for: {result.meta.missing_tickers.join(", ")} — excluded from analysis.
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        <Metric label="Portfolio value" value={fmtCurrency(pf.current_value)} sub={`${fmtSignedPct(pf.total_pnl_pct)} vs cost`} tone={pf.total_pnl >= 0 ? "positive" : "negative"} />
        <Metric label="Ann. return" value={fmtPct(m.annualized_return)} tone={m.annualized_return >= 0 ? "positive" : "negative"} />
        <Metric label="Ann. volatility" value={fmtPct(m.annualized_volatility)} />
        <Metric label="Sharpe" value={fmtNum(m.sharpe_ratio)} sub={`Sortino ${fmtNum(m.sortino_ratio)}`} />
        <Metric label="Max drawdown" value={fmtPct(m.max_drawdown)} tone="negative" sub={`Calmar ${fmtNum(m.calmar_ratio)}`} />
        <Metric label="95% VaR (1d)" value={fmtPct(v.var)} tone="warn" hint="Historical, 1-day" />
        <Metric label="95% ES (1d)" value={fmtPct(v.es)} tone="negative" hint="Expected Shortfall" />
      </div>

      {/* Performance + returns */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Panel title="Portfolio performance" subtitle="Cumulative return vs benchmark">
          <PerformanceChart data={result.timeseries.performance} hasBenchmark={result.meta.benchmark} />
        </Panel>
        <Panel title="Daily returns" subtitle="Green gains · red losses">
          <ReturnsChart data={result.timeseries.returns} />
        </Panel>
      </div>

      {/* Drawdown + distribution */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Panel title="Drawdowns" subtitle={`Worst ${fmtPct(dd.max_drawdown)}`}>
          <DrawdownChart data={result.timeseries.drawdown} />
        </Panel>
        <Panel title="Return distribution" subtitle="Daily return histogram">
          <DistributionChart hist={result.timeseries.return_distribution} />
        </Panel>
      </div>

      {/* Rolling stats */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Panel title="Rolling volatility" subtitle="21-day annualized">
          <RollingVolChart data={result.timeseries.rolling_volatility} />
        </Panel>
        <Panel title="Rolling Sharpe" subtitle="63-day window">
          <RollingSharpeChart data={result.timeseries.rolling_sharpe} />
        </Panel>
      </div>

      {/* Exposure + risk contribution */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Panel title="Sector exposure" subtitle="Weight by sector">
          <ExposureBars data={sectorData} colorByIndex height={Math.max(240, sectorData.length * 30)} />
        </Panel>
        <Panel title="Asset exposure" subtitle="Top holdings by gross weight">
          <ExposureBars data={assetData} height={Math.max(240, assetData.length * 26)} />
        </Panel>
        <Panel title="Risk contribution" subtitle="Weight vs share of portfolio risk">
          <RiskContribChart data={rcData} />
        </Panel>
      </div>

      {/* Correlation + drawdown table */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Panel title="Correlation matrix" subtitle="Daily-return correlations">
          <CorrelationHeatmap tickers={result.correlation.tickers} matrix={result.correlation.matrix} />
        </Panel>
        <Panel title="Top drawdown periods">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-2xs uppercase tracking-wider text-faint border-b border-edge">
                  <th className="text-left font-medium px-4 py-2">Peak</th>
                  <th className="text-left font-medium px-2 py-2">Trough</th>
                  <th className="text-left font-medium px-2 py-2">Recovery</th>
                  <th className="text-right font-medium px-2 py-2">Depth</th>
                  <th className="text-right font-medium px-4 py-2">Days</th>
                </tr>
              </thead>
              <tbody>
                {dd.top_periods.map((p, i) => (
                  <tr key={i} className="border-b border-edge/60">
                    <td className="px-4 py-2 tnum">{p.start}</td>
                    <td className="px-2 py-2 tnum text-muted">{p.bottom}</td>
                    <td className="px-2 py-2 tnum text-muted">{p.recovery ?? <Badge tone="warn">ongoing</Badge>}</td>
                    <td className="px-2 py-2 text-right tnum text-negative">{fmtPct(p.depth)}</td>
                    <td className="px-4 py-2 text-right tnum">{p.length_days}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      {/* Positions table */}
      <Panel title="Positions" subtitle={`${pf.positions.length} holdings`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-2xs uppercase tracking-wider text-faint border-b border-edge">
                <th className="text-left font-medium px-4 py-2">Ticker</th>
                <th className="text-left font-medium px-2 py-2">Sector</th>
                <th className="text-right font-medium px-2 py-2">Qty</th>
                <th className="text-right font-medium px-2 py-2">Price</th>
                <th className="text-right font-medium px-2 py-2">Market value</th>
                <th className="text-right font-medium px-2 py-2">Weight</th>
                <th className="text-right font-medium px-4 py-2">P/L</th>
              </tr>
            </thead>
            <tbody>
              {pf.positions.map((p) => (
                <tr key={p.ticker} className="border-b border-edge/60 hover:bg-edge/20">
                  <td className="px-4 py-2 font-medium tnum">{p.ticker}</td>
                  <td className="px-2 py-2 text-muted">{p.sector}</td>
                  <td className="px-2 py-2 text-right tnum">{fmtNum(p.quantity, 0)}</td>
                  <td className="px-2 py-2 text-right tnum">{fmtCurrency(p.latest_price, 2)}</td>
                  <td className="px-2 py-2 text-right tnum">{fmtCurrency(p.market_value)}</td>
                  <td className="px-2 py-2 text-right tnum">{fmtPct(p.weight)}</td>
                  <td className={`px-4 py-2 text-right tnum ${signClass(p.pnl)}`}>
                    {fmtCurrency(p.pnl)} <span className="text-2xs">({fmtSignedPct(p.pnl_pct)})</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
