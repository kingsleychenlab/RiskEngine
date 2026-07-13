import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../hooks/useApp";
import { Badge, Button, EmptyState, Metric, Panel } from "../components/ui";
import { BreachChart, HistogramVaRChart, ParametricCurve, VaRComparisonChart } from "../components/charts";
import { fmtNum, fmtPct } from "../services/format";
import type { VaREntry } from "../types";

const CONFIDENCES = [0.9, 0.95, 0.99];
const HORIZONS = [1, 5, 10, 20];
const METHODS = ["historical", "parametric", "monte_carlo"] as const;
type Method = (typeof METHODS)[number];

export function VaRPage() {
  const { result } = useApp();
  const navigate = useNavigate();
  const [conf, setConf] = useState(0.95);
  const [horizon, setHorizon] = useState(1);
  const [method, setMethod] = useState<Method>("historical");

  const returnsStats = useMemo(() => {
    if (!result) return { mean: 0, std: 0 };
    const rs = result.timeseries.returns.map((r) => r.ret);
    const mean = rs.reduce((a, b) => a + b, 0) / rs.length;
    const variance = rs.reduce((a, b) => a + (b - mean) ** 2, 0) / (rs.length - 1);
    return { mean, std: Math.sqrt(variance) };
  }, [result]);

  if (!result) {
    return (
      <Panel>
        <EmptyState
          title="No analysis yet"
          message="Run an analysis to compute Value at Risk across methods, confidence levels, and horizons."
          action={<Button variant="primary" onClick={() => navigate("/portfolio")}>Go to portfolio</Button>}
        />
      </Panel>
    );
  }

  const grid = result.var.grid;
  const find = (mth: string): VaREntry | undefined =>
    grid.find((g) => g.method === mth && g.confidence === conf && g.horizon_days === horizon);

  const hist = find("historical");
  const param = find("parametric");
  const confLabel = String(Math.round(conf * 100));
  const mcVar = result.var.monte_carlo.var[confLabel] ?? 0;
  const mcEs = result.var.monte_carlo.expected_shortfall[confLabel] ?? 0;
  const mcHorizon = result.var.monte_carlo.horizon_days;

  const comparison = [
    { label: "Historical", var: hist?.var ?? 0, es: hist?.expected_shortfall ?? 0 },
    { label: "Parametric", var: param?.var ?? 0, es: param?.expected_shortfall ?? 0 },
    { label: `Monte Carlo (${mcHorizon}d)`, var: mcVar, es: mcEs },
  ];

  // Horizon-scaled VaR return level for the distribution markers.
  const scale = Math.sqrt(horizon);
  const histVarReturn = -(hist?.var ?? 0);
  const paramVarReturn = -(param?.var ?? 0);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Value at Risk</h1>
          <p className="text-sm text-muted mt-0.5">
            Loss thresholds & Expected Shortfall across three estimation methods.
          </p>
        </div>
        <Badge tone="accent">{result.var.monte_carlo.n_simulations.toLocaleString()} MC paths · seed {result.var.monte_carlo.seed}</Badge>
      </div>

      {/* Selectors */}
      <Panel>
        <div className="p-4 flex flex-wrap gap-6">
          <Selector label="Confidence" options={CONFIDENCES.map((c) => ({ v: c, l: `${Math.round(c * 100)}%` }))} value={conf} onChange={setConf} />
          <Selector label="Holding period" options={HORIZONS.map((h) => ({ v: h, l: `${h}d` }))} value={horizon} onChange={setHorizon} />
          <Selector label="Method (distribution)" options={METHODS.map((mth) => ({ v: mth, l: mth === "monte_carlo" ? "Monte Carlo" : mth[0].toUpperCase() + mth.slice(1) }))} value={method} onChange={setMethod} />
        </div>
      </Panel>

      {/* Method cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Metric label={`Historical VaR ${confLabel}% · ${horizon}d`} value={fmtPct(hist?.var ?? 0)} sub={`ES ${fmtPct(hist?.expected_shortfall ?? 0)}`} tone="warn" />
        <Metric label={`Parametric VaR ${confLabel}% · ${horizon}d`} value={fmtPct(param?.var ?? 0)} sub={`ES ${fmtPct(param?.expected_shortfall ?? 0)}`} tone="warn" />
        <Metric label={`Monte Carlo VaR ${confLabel}% · ${mcHorizon}d`} value={fmtPct(mcVar)} sub={`ES ${fmtPct(mcEs)}`} tone="warn" />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Panel title="VaR vs Expected Shortfall" subtitle={`By method · ${confLabel}% confidence`}>
          <VaRComparisonChart data={comparison} />
        </Panel>

        <Panel
          title={
            method === "historical" ? "Historical distribution"
              : method === "parametric" ? "Parametric (Gaussian) distribution"
                : "Monte Carlo distribution"
          }
          subtitle={
            method === "monte_carlo"
              ? `${result.var.monte_carlo.n_simulations.toLocaleString()} simulated ${mcHorizon}-day returns`
              : `Daily returns · ${confLabel}% VaR marked`
          }
        >
          {method === "historical" && (
            <HistogramVaRChart hist={result.timeseries.return_distribution} varReturn={histVarReturn} varLabel={`VaR ${confLabel}%`} yLabel="Days" />
          )}
          {method === "parametric" && (
            <ParametricCurve mean={returnsStats.mean} std={returnsStats.std} varReturn={paramVarReturn} varLabel={`VaR ${confLabel}%`} />
          )}
          {method === "monte_carlo" && (
            <HistogramVaRChart hist={result.var.monte_carlo.histogram} varReturn={-mcVar} varLabel={`VaR ${confLabel}%`} yLabel="Simulations" />
          )}
        </Panel>
      </div>

      {/* Backtest breaches */}
      <Panel
        title="VaR backtest & breaches"
        subtitle={`Rolling 95% historical VaR · ${result.backtest.breaches} breaches in ${result.backtest.observations} obs`}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={result.backtest.traffic_light === "green" ? "positive" : result.backtest.traffic_light === "yellow" ? "warn" : "negative"}>
              {result.backtest.traffic_light.toUpperCase()}
            </Badge>
            <Badge tone={result.backtest.kupiec_reject ? "negative" : "positive"}>
              Kupiec p={fmtNum(result.backtest.kupiec_p_value, 3)}
            </Badge>
          </div>
        }
      >
        <BreachChart series={result.backtest.var_series} />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-4 pb-4">
          <Mini label="Breach rate" value={fmtPct(result.backtest.breach_rate)} />
          <Mini label="Expected rate" value={fmtPct(result.backtest.expected_rate)} />
          <Mini label="Breaches" value={`${result.backtest.breaches} / ${result.backtest.observations}`} />
          <Mini label="Kupiec LR" value={fmtNum(result.backtest.kupiec_lr, 2)} />
        </div>
      </Panel>

      {/* Full grid */}
      <Panel title="Full VaR / ES grid" subtitle="All methods × confidence × horizon (loss as % of portfolio)">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-2xs uppercase tracking-wider text-faint border-b border-edge">
                <th className="text-left font-medium px-4 py-2">Method</th>
                <th className="text-right font-medium px-2 py-2">Confidence</th>
                <th className="text-right font-medium px-2 py-2">Horizon</th>
                <th className="text-right font-medium px-2 py-2">VaR</th>
                <th className="text-right font-medium px-4 py-2">Expected Shortfall</th>
              </tr>
            </thead>
            <tbody>
              {grid.map((g, i) => (
                <tr
                  key={i}
                  className={`border-b border-edge/60 ${g.confidence === conf && g.horizon_days === horizon ? "bg-accent/8" : ""}`}
                >
                  <td className="px-4 py-1.5 capitalize">{g.method}</td>
                  <td className="px-2 py-1.5 text-right tnum">{Math.round(g.confidence * 100)}%</td>
                  <td className="px-2 py-1.5 text-right tnum">{g.horizon_days}d</td>
                  <td className="px-2 py-1.5 text-right tnum text-warn">{fmtPct(g.var)}</td>
                  <td className="px-4 py-1.5 text-right tnum text-negative">{fmtPct(g.expected_shortfall)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <p className="text-2xs text-faint">
        Multi-day historical & Monte-Carlo VaR use the square-root-of-time rule; parametric VaR
        scales mean by h and volatility by √h. Sample horizon scale for markers: √{horizon} = {scale.toFixed(2)}.
      </p>
    </div>
  );
}

function Selector<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { v: T; l: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <div className="text-2xs uppercase tracking-wider text-faint mb-1.5">{label}</div>
      <div className="inline-flex rounded-md border border-edge overflow-hidden">
        {options.map((o) => (
          <button
            key={String(o.v)}
            onClick={() => onChange(o.v)}
            className={`px-3 py-1.5 text-xs font-medium border-r border-edge last:border-r-0 ${
              value === o.v ? "bg-accent text-white" : "text-muted hover:bg-edge/40"
            }`}
          >
            {o.l}
          </button>
        ))}
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-edge rounded-md px-3 py-2">
      <div className="text-2xs uppercase tracking-wider text-faint">{label}</div>
      <div className="text-sm font-semibold tnum mt-0.5">{value}</div>
    </div>
  );
}
