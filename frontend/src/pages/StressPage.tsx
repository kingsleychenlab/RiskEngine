import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../hooks/useApp";
import { api } from "../services/api";
import { Alert, Badge, Button, EmptyState, Panel } from "../components/ui";
import { fmtCurrency, fmtSignedPct, signClass } from "../services/format";
import type { ScenarioInfo, StressResult } from "../types";

interface ShockRow {
  category: string;
  value: number; // percent, e.g. -15
}

export function StressPage() {
  const { positions, result } = useApp();
  const navigate = useNavigate();
  const [scenarios, setScenarios] = useState<ScenarioInfo[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [custom, setCustom] = useState<ShockRow[]>([
    { category: "Market", value: -12 },
    { category: "Technology", value: -15 },
  ]);
  const [customName, setCustomName] = useState("Custom Scenario");
  const [useCustom, setUseCustom] = useState(true);
  const [results, setResults] = useState<StressResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.scenarios().then(setScenarios).catch(() => setError("Could not load scenarios."));
  }, []);

  // Latest prices from the last analysis give accurate market values; otherwise
  // the backend falls back to purchase price.
  const latestPrices = useMemo(() => {
    if (!result) return undefined;
    const m: Record<string, number> = {};
    result.portfolio.positions.forEach((p) => (m[p.ticker] = p.latest_price));
    return m;
  }, [result]);

  const toggle = (key: string) => {
    const next = new Set(selected);
    next.has(key) ? next.delete(key) : next.add(key);
    setSelected(next);
  };

  const run = async () => {
    if (positions.length === 0) {
      setError("Add portfolio positions first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const customShocks = useCustom
        ? Object.fromEntries(custom.filter((r) => r.category.trim()).map((r) => [r.category.trim(), r.value / 100]))
        : undefined;
      const res = await api.stress(
        positions,
        Array.from(selected),
        customShocks && Object.keys(customShocks).length ? customShocks : undefined,
        customName,
        latestPrices,
      );
      setResults(res.results);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Stress test failed.");
    } finally {
      setLoading(false);
    }
  };

  if (positions.length === 0) {
    return (
      <Panel>
        <EmptyState
          title="No portfolio loaded"
          message="Load a portfolio to run historical and custom stress scenarios."
          action={<Button variant="primary" onClick={() => navigate("/portfolio")}>Go to portfolio</Button>}
        />
      </Panel>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Stress Testing</h1>
        <p className="text-sm text-muted mt-0.5">
          Apply historical or custom shocks to estimate portfolio impact.{" "}
          {!result && <span className="text-warn">Run an analysis first for live market values.</span>}
        </p>
      </div>

      {error && <Alert onClose={() => setError(null)}>{error}</Alert>}

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Scenario selection */}
        <Panel className="lg:col-span-2" title="Historical scenarios" subtitle="Select one or more stylized episodes">
          <div className="grid sm:grid-cols-2 gap-2 p-4">
            {scenarios.map((s) => (
              <button
                key={s.key}
                onClick={() => toggle(s.key)}
                className={`text-left border rounded-md p-3 transition-colors ${
                  selected.has(s.key) ? "border-accent bg-accent/10" : "border-edge hover:bg-edge/30"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{s.name}</span>
                  {selected.has(s.key) && <span className="text-accent text-xs">✓</span>}
                </div>
                <p className="text-2xs text-muted mt-1 leading-snug">{s.description}</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {Object.entries(s.shocks).slice(0, 4).map(([k, v]) => (
                    <span key={k} className="text-2xs tnum text-faint">
                      {k} {v > 0 ? "+" : ""}{(v * 100).toFixed(0)}%
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </Panel>

        {/* Custom builder */}
        <Panel title="Custom scenario builder">
          <div className="p-4 space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={useCustom} onChange={(e) => setUseCustom(e.target.checked)} />
              Include custom scenario
            </label>
            <input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              className="w-full bg-transparent border border-edge rounded-md px-2 py-1.5 text-sm outline-none focus:border-accent"
              placeholder="Scenario name"
            />
            <div className="space-y-2">
              {custom.map((row, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input
                    value={row.category}
                    onChange={(e) => setCustom(custom.map((r, j) => (j === i ? { ...r, category: e.target.value } : r)))}
                    className="flex-1 bg-transparent border border-edge rounded-md px-2 py-1.5 text-xs outline-none focus:border-accent"
                    placeholder="Sector / Market / Volatility"
                  />
                  <div className="flex items-center border border-edge rounded-md">
                    <input
                      type="number"
                      value={row.value}
                      onChange={(e) => setCustom(custom.map((r, j) => (j === i ? { ...r, value: parseFloat(e.target.value) || 0 } : r)))}
                      className="w-16 bg-transparent px-2 py-1.5 text-xs text-right tnum outline-none"
                    />
                    <span className="text-xs text-faint pr-2">%</span>
                  </div>
                  <button onClick={() => setCustom(custom.filter((_, j) => j !== i))} className="text-faint hover:text-negative text-xs">
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <Button size="sm" variant="ghost" onClick={() => setCustom([...custom, { category: "", value: 0 }])}>
              + Add shock
            </Button>
            <p className="text-2xs text-faint">
              Sector names override the Market shock for matching holdings. Volatility is informational.
            </p>
          </div>
        </Panel>
      </div>

      <Button variant="primary" onClick={run} disabled={loading || (selected.size === 0 && !useCustom)}>
        {loading ? "Running…" : "Run stress test"}
      </Button>

      {results.length > 0 && (
        <>
          <Alert tone="warn">
            Results are estimates based on the selected shock assumptions, not forecasts.
          </Alert>

          {/* Comparison table */}
          <Panel title="Scenario comparison" subtitle="Before vs after portfolio value">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-2xs uppercase tracking-wider text-faint border-b border-edge">
                    <th className="text-left font-medium px-4 py-2">Scenario</th>
                    <th className="text-right font-medium px-2 py-2">Current value</th>
                    <th className="text-right font-medium px-2 py-2">Stressed value</th>
                    <th className="text-right font-medium px-2 py-2">Loss</th>
                    <th className="text-right font-medium px-2 py-2">Drawdown</th>
                    <th className="text-right font-medium px-4 py-2">Vol shock</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.scenario_key + r.scenario_name} className="border-b border-edge/60">
                      <td className="px-4 py-2 font-medium">{r.scenario_name}</td>
                      <td className="px-2 py-2 text-right tnum">{fmtCurrency(r.current_value)}</td>
                      <td className="px-2 py-2 text-right tnum">{fmtCurrency(r.stressed_value)}</td>
                      <td className={`px-2 py-2 text-right tnum ${signClass(r.total_loss)}`}>{fmtCurrency(r.total_loss)}</td>
                      <td className={`px-2 py-2 text-right tnum ${signClass(r.pct_change)}`}>{fmtSignedPct(r.pct_change)}</td>
                      <td className="px-4 py-2 text-right tnum text-warn">{r.volatility_shock ? fmtSignedPct(r.volatility_shock, 0) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Per-scenario detail */}
          {results.map((r) => (
            <Panel key={"detail-" + r.scenario_key + r.scenario_name} title={r.scenario_name} subtitle={r.description}>
              <div className="grid md:grid-cols-2 gap-0 md:divide-x divide-edge">
                <div className="p-4">
                  <div className="text-2xs uppercase tracking-wider text-faint mb-2">Sector-level loss</div>
                  <table className="w-full text-sm">
                    <tbody>
                      {r.sector_losses.map((s) => (
                        <tr key={s.sector} className="border-b border-edge/50">
                          <td className="py-1.5">{s.sector}</td>
                          <td className="py-1.5 text-right tnum text-muted">{fmtSignedPct(s.shock, 0)}</td>
                          <td className={`py-1.5 text-right tnum ${signClass(s.loss)}`}>{fmtCurrency(s.loss)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="p-4">
                  <div className="text-2xs uppercase tracking-wider text-faint mb-2">Largest asset losses</div>
                  <table className="w-full text-sm">
                    <tbody>
                      {r.largest_contributors.slice(0, 6).map((a) => (
                        <tr key={a.ticker} className="border-b border-edge/50">
                          <td className="py-1.5 font-medium tnum">{a.ticker}</td>
                          <td className="py-1.5 text-muted">{a.sector}</td>
                          <td className="py-1.5 text-right tnum text-muted">{fmtSignedPct(a.shock, 0)}</td>
                          <td className={`py-1.5 text-right tnum ${signClass(a.loss)}`}>{fmtCurrency(a.loss)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="px-4 py-3 border-t border-edge flex items-center justify-between">
                <Badge tone="warn">Estimate</Badge>
                <span className="text-sm tnum">
                  Total impact: <span className={signClass(r.total_loss)}>{fmtCurrency(r.total_loss)} ({fmtSignedPct(r.pct_change)})</span>
                </span>
              </div>
            </Panel>
          ))}
        </>
      )}
    </div>
  );
}
