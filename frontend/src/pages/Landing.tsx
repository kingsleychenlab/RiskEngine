import { useNavigate } from "react-router-dom";
import { useApp } from "../hooks/useApp";
import { useTheme } from "../hooks/useTheme";
import { Button } from "../components/ui";

const FEATURES = [
  "Historical, parametric & Monte Carlo VaR",
  "Expected Shortfall at 90 / 95 / 99%",
  "Risk-contribution decomposition",
  "10 historical stress scenarios + custom",
  "Exposure & concentration (HHI)",
  "Kupiec-tested VaR backtesting",
];

// A static, clearly-decorative preview of the dashboard chrome (no fabricated
// analytics — values render as placeholders until a real analysis is run).
function DashboardPreview() {
  return (
    <div className="rounded-xl border border-edge bg-panel overflow-hidden shadow-sm">
      <div className="h-9 border-b border-edge flex items-center gap-1.5 px-3">
        <span className="w-2.5 h-2.5 rounded-full bg-edge" />
        <span className="w-2.5 h-2.5 rounded-full bg-edge" />
        <span className="w-2.5 h-2.5 rounded-full bg-edge" />
        <span className="ml-3 text-2xs text-faint">RiskEngine · Dashboard</span>
      </div>
      <div className="p-3 grid grid-cols-4 gap-2">
        {["Value", "Ann. return", "Volatility", "Sharpe"].map((l) => (
          <div key={l} className="border border-edge rounded-md px-2 py-1.5">
            <div className="text-[9px] uppercase tracking-wider text-faint">{l}</div>
            <div className="text-sm font-semibold text-ink/40 tnum">— —</div>
          </div>
        ))}
      </div>
      <div className="px-3 pb-3">
        <svg viewBox="0 0 320 90" className="w-full h-24" preserveAspectRatio="none">
          <defs>
            <linearGradient id="pv" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity="0.25" />
              <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polyline
            points="0,70 30,60 60,66 90,48 120,52 150,38 180,44 210,28 240,34 270,20 300,26 320,14"
            fill="none"
            stroke="rgb(var(--accent))"
            strokeWidth="1.8"
          />
          <polygon
            points="0,70 30,60 60,66 90,48 120,52 150,38 180,44 210,28 240,34 270,20 300,26 320,14 320,90 0,90"
            fill="url(#pv)"
          />
        </svg>
      </div>
    </div>
  );
}

export function Landing() {
  const navigate = useNavigate();
  const { loadSample, loading } = useApp();
  const { theme, toggle } = useTheme();

  const onSample = async () => {
    await loadSample();
    navigate("/portfolio");
  };

  return (
    <div className="min-h-screen">
      <header className="h-14 flex items-center justify-between px-6 border-b border-edge">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-accent grid place-items-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
              <path d="M3 17l6-6 4 4 8-8" />
            </svg>
          </div>
          <span className="font-semibold tracking-tight">RiskEngine</span>
        </div>
        <button
          onClick={toggle}
          className="w-8 h-8 grid place-items-center rounded-md border border-edge text-muted hover:text-ink"
          title="Toggle theme"
        >
          {theme === "dark" ? "☀" : "☾"}
        </button>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 text-2xs font-medium text-accent bg-accent/10 px-2.5 py-1 rounded-full mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            Portfolio risk analytics
          </div>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-[1.1]">
            Institutional-grade risk analytics for any portfolio.
          </h1>
          <p className="mt-4 text-muted text-base leading-relaxed max-w-lg">
            Upload positions, import market data, and compute VaR, Expected Shortfall, stress
            tests, exposure, and backtests — every number derived from real calculations.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => navigate("/portfolio")}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 16V4m0 0L8 8m4-4l4 4M4 20h16" />
              </svg>
              Upload portfolio
            </Button>
            <Button onClick={onSample} disabled={loading}>
              {loading ? "Loading…" : "Load sample portfolio"}
            </Button>
          </div>

          <ul className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm text-muted">
                <svg className="mt-0.5 text-accent shrink-0" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="md:pl-6">
          <DashboardPreview />
          <p className="text-2xs text-faint mt-3 text-center">
            Preview — run an analysis to populate live metrics and charts.
          </p>
        </div>
      </div>

      <footer className="border-t border-edge py-6 text-center text-2xs text-faint">
        For research and educational use only. Not investment advice.
      </footer>
    </div>
  );
}
