import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useApp } from "../hooks/useApp";
import { useTheme } from "../hooks/useTheme";
import { Button } from "./ui";
import { fmtCurrency } from "../services/format";

const NAV = [
  { to: "/portfolio", label: "Portfolio", icon: "M4 6h16M4 12h16M4 18h10" },
  { to: "/dashboard", label: "Dashboard", icon: "M3 3v18h18M7 14l3-3 3 3 4-5" },
  { to: "/var", label: "Value at Risk", icon: "M3 12h4l3 8 4-16 3 8h4" },
  { to: "/stress", label: "Stress Testing", icon: "M12 2v6m0 0l3-3m-3 3L9 5m3 13v-6m0 0l3 3m-3-3l-3 3" },
  { to: "/reports", label: "Reports", icon: "M9 12h6M9 16h6M7 4h10a2 2 0 012 2v14l-3-2-2 2-2-2-2 2-2-2V6a2 2 0 012-2z" },
];

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      className="w-8 h-8 grid place-items-center rounded-md border border-edge text-muted hover:text-ink transition-colors"
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === "dark" ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
        </svg>
      )}
    </button>
  );
}

export function Layout() {
  const { result, loading, runAnalysis, positions } = useApp();
  const navigate = useNavigate();

  const onRun = async () => {
    const r = await runAnalysis();
    if (r) navigate("/dashboard");
  };

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 border-r border-edge bg-panel/50 hidden md:flex flex-col">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 px-4 h-14 border-b border-edge"
        >
          <div className="w-6 h-6 rounded bg-accent grid place-items-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
              <path d="M3 17l6-6 4 4 8-8" />
            </svg>
          </div>
          <span className="font-semibold text-ink tracking-tight">RiskEngine</span>
        </button>

        <nav className="flex-1 p-2 space-y-0.5">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                  isActive ? "bg-accent/12 text-accent font-medium" : "text-muted hover:text-ink hover:bg-edge/40"
                }`
              }
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d={item.icon} />
              </svg>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-edge text-xs">
          <div className="text-faint">Positions</div>
          <div className="text-ink font-medium tnum">{positions.length} holdings</div>
          {result && (
            <>
              <div className="text-faint mt-2">Portfolio value</div>
              <div className="text-ink font-medium tnum">{fmtCurrency(result.portfolio.current_value)}</div>
            </>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 border-b border-edge flex items-center justify-between px-4 md:px-6 bg-surface/80 backdrop-blur sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button className="md:hidden font-semibold" onClick={() => navigate("/")}>
              RiskEngine
            </button>
            {result && (
              <span className="text-xs text-muted tnum hidden sm:inline">
                {result.meta.start} → {result.meta.end} · {result.meta.n_assets} assets ·{" "}
                {result.meta.n_observations} obs · {result.meta.runtime_seconds.toFixed(3)}s
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="primary" size="sm" onClick={onRun} disabled={loading || positions.length === 0}>
              {loading ? "Running…" : "Run analysis"}
            </Button>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
