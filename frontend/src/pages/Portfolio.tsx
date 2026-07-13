import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../hooks/useApp";
import { api } from "../services/api";
import { Alert, Badge, Button, Panel } from "../components/ui";
import { fmtCurrency } from "../services/format";
import type { Position } from "../types";

const BLANK: Position = { ticker: "", quantity: 0, purchase_price: 0, sector: "Unclassified" };

export function Portfolio() {
  const { positions, setPositions, config, setConfig, runAnalysis, loading } = useApp();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const priceFileRef = useRef<HTMLInputElement>(null);

  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "valid" | "invalid">(positions.length ? "valid" : "idle");
  const [priceFileName, setPriceFileName] = useState<string | null>(null);

  const costBasis = positions.reduce((s, p) => s + p.quantity * p.purchase_price, 0);

  const onUpload = async (file: File) => {
    try {
      const res = await api.validate(file);
      setErrors(res.errors);
      setWarnings(res.warnings);
      if (res.valid) {
        setPositions(res.positions);
        setStatus("valid");
      } else {
        setStatus("invalid");
      }
    } catch (e) {
      setErrors([e instanceof Error ? e.message : "Upload failed."]);
      setStatus("invalid");
    }
  };

  const onPriceUpload = async (file: File) => {
    const text = await file.text();
    setConfig({ price_csv: text, data_mode: "local" });
    setPriceFileName(file.name);
  };

  const updateRow = (i: number, patch: Partial<Position>) => {
    const next = positions.map((p, j) => (j === i ? { ...p, ...patch } : p));
    setPositions(next);
  };
  const addRow = () => setPositions([...positions, { ...BLANK }]);
  const removeRow = (i: number) => setPositions(positions.filter((_, j) => j !== i));

  const onRun = async () => {
    const r = await runAnalysis();
    if (r) navigate("/dashboard");
  };

  const downloadTemplate = () => {
    const csv =
      "ticker,quantity,purchase_price,sector\nAAPL,20,185.50,Technology\nMSFT,15,410.25,Technology\nJPM,30,198.10,Financials\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "portfolio_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Portfolio</h1>
          <p className="text-sm text-muted mt-0.5">Upload positions or edit them directly, then run analysis.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={downloadTemplate}>Download template</Button>
          <Button size="sm" onClick={() => fileRef.current?.click()}>Upload CSV</Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])}
          />
        </div>
      </div>

      {status === "valid" && errors.length === 0 && (
        <Alert tone="accent">Portfolio validated — {positions.length} positions loaded.</Alert>
      )}
      {errors.length > 0 && (
        <Alert tone="negative" onClose={() => setErrors([])}>
          <div className="font-medium mb-1">Validation errors</div>
          <ul className="list-disc list-inside space-y-0.5 text-xs">
            {errors.slice(0, 12).map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </Alert>
      )}
      {warnings.length > 0 && (
        <Alert tone="warn" onClose={() => setWarnings([])}>
          <ul className="list-disc list-inside space-y-0.5 text-xs">
            {warnings.slice(0, 6).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </Alert>
      )}

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Positions table */}
        <Panel
          className="lg:col-span-2"
          title="Positions"
          subtitle={`${positions.length} holdings · cost basis ${fmtCurrency(costBasis)}`}
          actions={
            <Button size="sm" variant="ghost" onClick={addRow}>
              + Add row
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-2xs uppercase tracking-wider text-faint border-b border-edge">
                  <th className="text-left font-medium px-4 py-2">Ticker</th>
                  <th className="text-right font-medium px-2 py-2">Quantity</th>
                  <th className="text-right font-medium px-2 py-2">Purchase price</th>
                  <th className="text-left font-medium px-2 py-2">Sector</th>
                  <th className="text-right font-medium px-2 py-2">Cost</th>
                  <th className="px-2" />
                </tr>
              </thead>
              <tbody>
                {positions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center text-muted text-sm py-10">
                      No positions yet. Upload a CSV, add rows, or load the sample portfolio.
                    </td>
                  </tr>
                )}
                {positions.map((p, i) => (
                  <tr key={i} className="border-b border-edge/60 hover:bg-edge/20">
                    <td className="px-4 py-1.5">
                      <input
                        value={p.ticker}
                        onChange={(e) => updateRow(i, { ticker: e.target.value.toUpperCase() })}
                        className="w-20 bg-transparent font-medium tnum outline-none focus:text-accent"
                        placeholder="TICK"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <input
                        type="number"
                        value={p.quantity || ""}
                        onChange={(e) => updateRow(i, { quantity: parseFloat(e.target.value) || 0 })}
                        className="w-24 bg-transparent text-right tnum outline-none focus:text-accent"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <input
                        type="number"
                        value={p.purchase_price || ""}
                        onChange={(e) => updateRow(i, { purchase_price: parseFloat(e.target.value) || 0 })}
                        className="w-24 bg-transparent text-right tnum outline-none focus:text-accent"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        value={p.sector}
                        onChange={(e) => updateRow(i, { sector: e.target.value })}
                        className="w-32 bg-transparent outline-none focus:text-accent"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right tnum text-muted">
                      {fmtCurrency(p.quantity * p.purchase_price)}
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <button onClick={() => removeRow(i)} className="text-faint hover:text-negative text-xs">
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {/* Config */}
        <div className="space-y-5">
          <Panel title="Data source">
            <div className="p-4 space-y-3 text-sm">
              <div className="flex gap-2">
                <button
                  onClick={() => setConfig({ data_mode: "local" })}
                  className={`flex-1 px-3 py-2 rounded-md border text-xs font-medium ${
                    config.data_mode === "local" ? "border-accent text-accent bg-accent/10" : "border-edge text-muted"
                  }`}
                >
                  Local / Sample
                </button>
                <button
                  onClick={() => setConfig({ data_mode: "auto" })}
                  className={`flex-1 px-3 py-2 rounded-md border text-xs font-medium ${
                    config.data_mode === "auto" ? "border-accent text-accent bg-accent/10" : "border-edge text-muted"
                  }`}
                >
                  Yahoo Finance
                </button>
              </div>

              {config.data_mode === "local" ? (
                <div className="space-y-2">
                  <p className="text-xs text-muted">
                    Upload a historical price CSV (date column + one column per ticker), or leave
                    empty to use the bundled sample prices.
                  </p>
                  <Button size="sm" onClick={() => priceFileRef.current?.click()}>
                    {priceFileName ?? "Upload price CSV"}
                  </Button>
                  <input
                    ref={priceFileRef}
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && onPriceUpload(e.target.files[0])}
                  />
                  {priceFileName && (
                    <button
                      className="text-2xs text-faint hover:text-negative ml-2"
                      onClick={() => {
                        setConfig({ price_csv: null });
                        setPriceFileName(null);
                      }}
                    >
                      clear
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted">
                  Prices are downloaded from Yahoo Finance and cached locally. Requires internet
                  access on the backend.
                </p>
              )}
            </div>
          </Panel>

          <Panel title="Analysis settings">
            <div className="p-4 space-y-3 text-sm">
              <Field label="Benchmark">
                <input
                  value={config.benchmark ?? ""}
                  onChange={(e) => setConfig({ benchmark: e.target.value.toUpperCase() || null })}
                  placeholder="SPY"
                  className="input"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Start date">
                  <input
                    type="date"
                    value={config.start ?? ""}
                    onChange={(e) => setConfig({ start: e.target.value || null })}
                    className="input"
                  />
                </Field>
                <Field label="End date">
                  <input
                    type="date"
                    value={config.end ?? ""}
                    onChange={(e) => setConfig({ end: e.target.value || null })}
                    className="input"
                  />
                </Field>
              </div>
              <Field label={`Risk-free rate (${(config.risk_free_rate * 100).toFixed(1)}%)`}>
                <input
                  type="number"
                  step="0.005"
                  value={config.risk_free_rate}
                  onChange={(e) => setConfig({ risk_free_rate: parseFloat(e.target.value) || 0 })}
                  className="input"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="MC simulations">
                  <input
                    type="number"
                    step="1000"
                    value={config.mc_simulations}
                    onChange={(e) => setConfig({ mc_simulations: parseInt(e.target.value) || 10000 })}
                    className="input"
                  />
                </Field>
                <Field label="MC horizon (days)">
                  <input
                    type="number"
                    value={config.mc_horizon}
                    onChange={(e) => setConfig({ mc_horizon: parseInt(e.target.value) || 1 })}
                    className="input"
                  />
                </Field>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-muted">Seed {config.mc_seed} · reproducible</span>
                <Badge tone="accent">{config.data_mode === "auto" ? "Live data" : "Local data"}</Badge>
              </div>
            </div>
          </Panel>

          <Button variant="primary" className="w-full" onClick={onRun} disabled={loading || positions.length === 0}>
            {loading ? "Running analysis…" : "Run analysis"}
          </Button>
        </div>
      </div>

      <style>{`.input{width:100%;background:transparent;border:1px solid rgb(var(--edge));border-radius:6px;padding:6px 8px;font-size:13px;outline:none}.input:focus{border-color:rgb(var(--accent))}`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-2xs uppercase tracking-wider text-faint">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
