import { useEffect, useState } from "react";
import { useApp } from "../hooks/useApp";
import { api } from "../services/api";
import { Alert, Badge, Button, EmptyState, Panel } from "../components/ui";
import { fmtCurrency, fmtNum, fmtPct } from "../services/format";
import type { RunSummary } from "../types";

export function Reports() {
  const { result, runAnalysis, loading } = useApp();
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => api.listRuns().then(setRuns).catch(() => setError("Could not load saved runs."));
  useEffect(() => {
    refresh();
  }, []);

  const saveCurrent = async () => {
    if (!result) {
      setError("Run an analysis before saving.");
      return;
    }
    const r = await runAnalysis({ save: true, name: name.trim() || "Untitled run" });
    if (r) {
      setMsg("Analysis saved.");
      setName("");
      refresh();
    }
  };

  const remove = async (id: number) => {
    await api.deleteRun(id);
    setSelected((s) => {
      const n = new Set(s);
      n.delete(id);
      return n;
    });
    refresh();
  };

  const toggle = (id: number) => {
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const download = (id: number, fmt: "csv" | "json") => {
    const a = document.createElement("a");
    a.href = api.exportUrl(id, fmt);
    a.click();
  };

  const compareRuns = runs.filter((r) => selected.has(r.id));

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Reports</h1>
          <p className="text-sm text-muted mt-0.5">Save, compare, export, and manage analysis runs.</p>
        </div>
        <div className="flex gap-2 items-center">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Run name"
            className="bg-transparent border border-edge rounded-md px-2.5 py-1.5 text-sm outline-none focus:border-accent"
          />
          <Button variant="primary" size="sm" onClick={saveCurrent} disabled={loading || !result}>
            {loading ? "Saving…" : "Save current run"}
          </Button>
        </div>
      </div>

      {msg && <Alert tone="accent" onClose={() => setMsg(null)}>{msg}</Alert>}
      {error && <Alert onClose={() => setError(null)}>{error}</Alert>}
      {!result && <p className="text-xs text-muted">Tip: run an analysis on the Portfolio page to enable saving.</p>}

      {compareRuns.length >= 2 && (
        <Panel title="Comparison" subtitle={`${compareRuns.length} runs selected`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-2xs uppercase tracking-wider text-faint border-b border-edge">
                  <th className="text-left font-medium px-4 py-2">Metric</th>
                  {compareRuns.map((r) => (
                    <th key={r.id} className="text-right font-medium px-3 py-2">{r.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {([
                  ["Portfolio value", (r: RunSummary) => fmtCurrency(r.current_value ?? 0)],
                  ["Ann. return", (r: RunSummary) => fmtPct(r.ann_return ?? 0)],
                  ["Ann. volatility", (r: RunSummary) => fmtPct(r.ann_vol ?? 0)],
                  ["Sharpe", (r: RunSummary) => fmtNum(r.sharpe ?? 0)],
                  ["Max drawdown", (r: RunSummary) => fmtPct(r.max_drawdown ?? 0)],
                  ["95% VaR", (r: RunSummary) => fmtPct(r.var_95 ?? 0)],
                  ["95% ES", (r: RunSummary) => fmtPct(r.es_95 ?? 0)],
                ] as const).map(([label, fn]) => (
                  <tr key={label} className="border-b border-edge/60">
                    <td className="px-4 py-2 text-muted">{label}</td>
                    {compareRuns.map((r) => (
                      <td key={r.id} className="px-3 py-2 text-right tnum">{fn(r)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel title="Saved runs" subtitle="Select two or more to compare">
        {runs.length === 0 ? (
          <EmptyState title="No saved runs" message="Save an analysis to review or compare it later." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-2xs uppercase tracking-wider text-faint border-b border-edge">
                  <th className="px-4 py-2 w-8" />
                  <th className="text-left font-medium px-2 py-2">Name</th>
                  <th className="text-left font-medium px-2 py-2">Saved</th>
                  <th className="text-right font-medium px-2 py-2">Value</th>
                  <th className="text-right font-medium px-2 py-2">Ann. ret</th>
                  <th className="text-right font-medium px-2 py-2">Vol</th>
                  <th className="text-right font-medium px-2 py-2">Sharpe</th>
                  <th className="text-right font-medium px-2 py-2">95% VaR</th>
                  <th className="text-right font-medium px-4 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id} className="border-b border-edge/60 hover:bg-edge/20">
                    <td className="px-4 py-2">
                      <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
                    </td>
                    <td className="px-2 py-2 font-medium">
                      {r.name} <Badge>{r.source ?? "—"}</Badge>
                    </td>
                    <td className="px-2 py-2 text-muted text-xs tnum">{new Date(r.created_at).toLocaleString()}</td>
                    <td className="px-2 py-2 text-right tnum">{fmtCurrency(r.current_value ?? 0)}</td>
                    <td className="px-2 py-2 text-right tnum">{fmtPct(r.ann_return ?? 0)}</td>
                    <td className="px-2 py-2 text-right tnum">{fmtPct(r.ann_vol ?? 0)}</td>
                    <td className="px-2 py-2 text-right tnum">{fmtNum(r.sharpe ?? 0)}</td>
                    <td className="px-2 py-2 text-right tnum text-warn">{fmtPct(r.var_95 ?? 0)}</td>
                    <td className="px-4 py-2 text-right whitespace-nowrap">
                      <button onClick={() => download(r.id, "csv")} className="text-xs text-accent hover:underline mr-2">CSV</button>
                      <button onClick={() => download(r.id, "json")} className="text-xs text-accent hover:underline mr-2">JSON</button>
                      <button onClick={() => remove(r.id)} className="text-xs text-negative hover:underline">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
