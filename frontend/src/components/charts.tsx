import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useChartTheme, tooltipStyle } from "./chartTheme";
import { fmtDateShort, fmtNum, fmtPct } from "../services/format";
import type { AnalysisResult, MonteCarlo } from "../types";

const H = 260;

function ChartFrame({ children, height = H }: { children: React.ReactElement; height?: number }) {
  return (
    <div style={{ width: "100%", height }} className="px-1 py-2">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

const pctTick = (v: number) => `${(v * 100).toFixed(0)}%`;

// --- Portfolio performance ------------------------------------------------- //
export function PerformanceChart({ data, hasBenchmark }: { data: AnalysisResult["timeseries"]["performance"]; hasBenchmark: boolean }) {
  const t = useChartTheme();
  return (
    <ChartFrame>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDateShort} tick={{ fill: t.axis, fontSize: 11 }} minTickGap={44} stroke={t.grid} />
        <YAxis tickFormatter={pctTick} tick={{ fill: t.axis, fontSize: 11 }} width={48} stroke={t.grid} />
        <Tooltip
          {...tooltipStyle(t)}
          formatter={(v: number, n: string) => [fmtPct(v), n === "portfolio" ? "Portfolio" : "Benchmark"]}
          labelFormatter={(l) => l}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="portfolio" name="Portfolio" stroke={t.accent} dot={false} strokeWidth={1.8} />
        {hasBenchmark && <Line type="monotone" dataKey="benchmark" name="Benchmark" stroke={t.muted} dot={false} strokeWidth={1.4} strokeDasharray="4 3" />}
      </LineChart>
    </ChartFrame>
  );
}

// --- Daily returns --------------------------------------------------------- //
export function ReturnsChart({ data }: { data: { date: string; ret: number }[] }) {
  const t = useChartTheme();
  return (
    <ChartFrame>
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDateShort} tick={{ fill: t.axis, fontSize: 11 }} minTickGap={44} stroke={t.grid} />
        <YAxis tickFormatter={pctTick} tick={{ fill: t.axis, fontSize: 11 }} width={48} stroke={t.grid} />
        <Tooltip {...tooltipStyle(t)} formatter={(v: number) => [fmtPct(v), "Return"]} />
        <ReferenceLine y={0} stroke={t.axis} />
        <Bar dataKey="ret" isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.ret >= 0 ? t.positive : t.negative} />
          ))}
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}

// --- Drawdown (underwater) ------------------------------------------------- //
export function DrawdownChart({ data }: { data: { date: string; drawdown: number }[] }) {
  const t = useChartTheme();
  return (
    <ChartFrame>
      <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="ddFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={t.negative} stopOpacity={0.05} />
            <stop offset="100%" stopColor={t.negative} stopOpacity={0.35} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDateShort} tick={{ fill: t.axis, fontSize: 11 }} minTickGap={44} stroke={t.grid} />
        <YAxis tickFormatter={pctTick} tick={{ fill: t.axis, fontSize: 11 }} width={48} stroke={t.grid} />
        <Tooltip {...tooltipStyle(t)} formatter={(v: number) => [fmtPct(v), "Drawdown"]} />
        <Area type="monotone" dataKey="drawdown" stroke={t.negative} strokeWidth={1.4} fill="url(#ddFill)" />
      </AreaChart>
    </ChartFrame>
  );
}

// --- Return distribution histogram ----------------------------------------- //
function histToData(hist: { bins: number[]; counts: number[] }) {
  return hist.counts.map((c, i) => ({
    mid: (hist.bins[i] + hist.bins[i + 1]) / 2,
    count: c,
  }));
}

export function DistributionChart({ hist }: { hist: { bins: number[]; counts: number[] } }) {
  const t = useChartTheme();
  const data = histToData(hist);
  return (
    <ChartFrame>
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="mid" tickFormatter={(v) => `${(v * 100).toFixed(1)}%`} tick={{ fill: t.axis, fontSize: 11 }} minTickGap={30} stroke={t.grid} />
        <YAxis tick={{ fill: t.axis, fontSize: 11 }} width={40} stroke={t.grid} />
        <Tooltip {...tooltipStyle(t)} formatter={(v: number) => [fmtNum(v, 0), "Days"]} labelFormatter={(l: number) => `Return ${fmtPct(l)}`} />
        <ReferenceLine x={0} stroke={t.axis} />
        <Bar dataKey="count" isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.mid >= 0 ? t.positive : t.negative} />
          ))}
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}

// --- Rolling volatility ---------------------------------------------------- //
export function RollingVolChart({ data }: { data: { date: string; vol: number }[] }) {
  const t = useChartTheme();
  return (
    <ChartFrame>
      <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="volFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={t.accent} stopOpacity={0.3} />
            <stop offset="100%" stopColor={t.accent} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDateShort} tick={{ fill: t.axis, fontSize: 11 }} minTickGap={44} stroke={t.grid} />
        <YAxis tickFormatter={pctTick} tick={{ fill: t.axis, fontSize: 11 }} width={48} stroke={t.grid} />
        <Tooltip {...tooltipStyle(t)} formatter={(v: number) => [fmtPct(v), "Ann. volatility"]} />
        <Area type="monotone" dataKey="vol" stroke={t.accent} strokeWidth={1.5} fill="url(#volFill)" />
      </AreaChart>
    </ChartFrame>
  );
}

// --- Rolling Sharpe -------------------------------------------------------- //
export function RollingSharpeChart({ data }: { data: { date: string; sharpe: number }[] }) {
  const t = useChartTheme();
  return (
    <ChartFrame>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDateShort} tick={{ fill: t.axis, fontSize: 11 }} minTickGap={44} stroke={t.grid} />
        <YAxis tickFormatter={(v) => fmtNum(v, 1)} tick={{ fill: t.axis, fontSize: 11 }} width={40} stroke={t.grid} />
        <Tooltip {...tooltipStyle(t)} formatter={(v: number) => [fmtNum(v, 2), "Sharpe (63d)"]} />
        <ReferenceLine y={0} stroke={t.axis} />
        <Line type="monotone" dataKey="sharpe" stroke={t.accent} dot={false} strokeWidth={1.6} />
      </LineChart>
    </ChartFrame>
  );
}

// --- Sector / asset exposure (horizontal bars) ----------------------------- //
export function ExposureBars({
  data,
  colorByIndex = false,
  height = H,
}: {
  data: { label: string; weight: number }[];
  colorByIndex?: boolean;
  height?: number;
}) {
  const t = useChartTheme();
  return (
    <ChartFrame height={height}>
      <BarChart layout="vertical" data={data} margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tickFormatter={pctTick} tick={{ fill: t.axis, fontSize: 11 }} stroke={t.grid} />
        <YAxis type="category" dataKey="label" tick={{ fill: t.axis, fontSize: 11 }} width={96} stroke={t.grid} />
        <Tooltip {...tooltipStyle(t)} formatter={(v: number) => [fmtPct(v), "Weight"]} cursor={{ fill: t.grid, opacity: 0.3 }} />
        <Bar dataKey="weight" isAnimationActive={false} radius={[0, 3, 3, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={colorByIndex ? t.categorical[i % t.categorical.length] : t.accent} />
          ))}
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}

// --- Risk contribution: weight vs risk % ----------------------------------- //
export function RiskContribChart({ data }: { data: { label: string; weight: number; risk: number }[] }) {
  const t = useChartTheme();
  return (
    <ChartFrame height={Math.max(H, data.length * 28)}>
      <BarChart layout="vertical" data={data} margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tickFormatter={pctTick} tick={{ fill: t.axis, fontSize: 11 }} stroke={t.grid} />
        <YAxis type="category" dataKey="label" tick={{ fill: t.axis, fontSize: 11 }} width={64} stroke={t.grid} />
        <Tooltip {...tooltipStyle(t)} formatter={(v: number, n: string) => [fmtPct(v), n === "weight" ? "Weight" : "Risk share"]} cursor={{ fill: t.grid, opacity: 0.3 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="weight" name="Weight" fill={t.muted} isAnimationActive={false} radius={[0, 3, 3, 0]} />
        <Bar dataKey="risk" name="Risk share" fill={t.accent} isAnimationActive={false} radius={[0, 3, 3, 0]} />
      </BarChart>
    </ChartFrame>
  );
}

// --- VaR method comparison (grouped bars) ---------------------------------- //
export function VaRComparisonChart({
  data,
}: {
  data: { label: string; var: number; es: number }[];
}) {
  const t = useChartTheme();
  return (
    <ChartFrame>
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: t.axis, fontSize: 11 }} stroke={t.grid} />
        <YAxis tickFormatter={pctTick} tick={{ fill: t.axis, fontSize: 11 }} width={48} stroke={t.grid} />
        <Tooltip {...tooltipStyle(t)} formatter={(v: number, n: string) => [fmtPct(v), n === "var" ? "VaR" : "Exp. Shortfall"]} cursor={{ fill: t.grid, opacity: 0.3 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="var" name="VaR" fill={t.accent} isAnimationActive={false} radius={[3, 3, 0, 0]} />
        <Bar dataKey="es" name="Exp. Shortfall" fill={t.negative} isAnimationActive={false} radius={[3, 3, 0, 0]} />
      </BarChart>
    </ChartFrame>
  );
}

// --- Monte Carlo distribution ---------------------------------------------- //
export function MonteCarloChart({ mc, varLevel }: { mc: MonteCarlo; varLevel: number }) {
  const t = useChartTheme();
  const data = histToData(mc.histogram);
  const varReturn = -mc.var[String(varLevel)];
  return (
    <ChartFrame height={300}>
      <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="mid" tickFormatter={(v) => `${(v * 100).toFixed(1)}%`} tick={{ fill: t.axis, fontSize: 11 }} minTickGap={30} stroke={t.grid} />
        <YAxis tick={{ fill: t.axis, fontSize: 11 }} width={44} stroke={t.grid} />
        <Tooltip {...tooltipStyle(t)} formatter={(v: number) => [fmtNum(v, 0), "Simulations"]} labelFormatter={(l: number) => `Return ${fmtPct(l)}`} />
        <ReferenceLine x={0} stroke={t.axis} />
        <ReferenceLine
          x={varReturn}
          stroke={t.negative}
          strokeDasharray="4 3"
          label={{ value: `VaR ${varLevel}%`, fill: t.negative, fontSize: 11, position: "top" }}
        />
        <Bar dataKey="count" isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.mid < varReturn ? t.negative : t.accent} />
          ))}
        </Bar>
      </ComposedChart>
    </ChartFrame>
  );
}

// --- Generic histogram with a VaR marker (historical / MC) ----------------- //
export function HistogramVaRChart({
  hist,
  varReturn,
  varLabel,
  yLabel,
}: {
  hist: { bins: number[]; counts: number[] };
  varReturn: number;
  varLabel: string;
  yLabel: string;
}) {
  const t = useChartTheme();
  const data = histToData(hist);
  return (
    <ChartFrame height={300}>
      <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="mid" tickFormatter={(v) => `${(v * 100).toFixed(1)}%`} tick={{ fill: t.axis, fontSize: 11 }} minTickGap={30} stroke={t.grid} />
        <YAxis tick={{ fill: t.axis, fontSize: 11 }} width={44} stroke={t.grid} />
        <Tooltip {...tooltipStyle(t)} formatter={(v: number) => [fmtNum(v, 0), yLabel]} labelFormatter={(l: number) => `Return ${fmtPct(l)}`} />
        <ReferenceLine x={0} stroke={t.axis} />
        <ReferenceLine x={varReturn} stroke={t.negative} strokeDasharray="4 3" label={{ value: varLabel, fill: t.negative, fontSize: 11, position: "top" }} />
        <Bar dataKey="count" isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.mid < varReturn ? t.negative : t.accent} />
          ))}
        </Bar>
      </ComposedChart>
    </ChartFrame>
  );
}

// --- Parametric (Gaussian) VaR curve --------------------------------------- //
function normalPdf(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

export function ParametricCurve({
  mean,
  std,
  varReturn,
  varLabel,
}: {
  mean: number;
  std: number;
  varReturn: number;
  varLabel: string;
}) {
  const t = useChartTheme();
  const lo = mean - 4 * std;
  const hi = mean + 4 * std;
  const n = 120;
  const data = Array.from({ length: n }, (_, i) => {
    const x = lo + ((hi - lo) * i) / (n - 1);
    return { x, density: normalPdf(x, mean, std), tail: x <= varReturn ? normalPdf(x, mean, std) : 0 };
  });
  return (
    <ChartFrame height={300}>
      <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="paramTail" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={t.negative} stopOpacity={0.5} />
            <stop offset="100%" stopColor={t.negative} stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="x" type="number" domain={[lo, hi]} tickFormatter={(v) => `${(v * 100).toFixed(1)}%`} tick={{ fill: t.axis, fontSize: 11 }} stroke={t.grid} />
        <YAxis tick={{ fill: t.axis, fontSize: 11 }} width={36} stroke={t.grid} tickFormatter={() => ""} />
        <Tooltip {...tooltipStyle(t)} formatter={(v: number) => [fmtNum(v, 2), "Density"]} labelFormatter={(l: number) => `Return ${fmtPct(l)}`} />
        <ReferenceLine x={0} stroke={t.axis} />
        <ReferenceLine x={varReturn} stroke={t.negative} strokeDasharray="4 3" label={{ value: varLabel, fill: t.negative, fontSize: 11, position: "top" }} />
        <Area type="monotone" dataKey="tail" stroke="none" fill="url(#paramTail)" isAnimationActive={false} />
        <Line type="monotone" dataKey="density" stroke={t.accent} dot={false} strokeWidth={1.8} isAnimationActive={false} />
      </ComposedChart>
    </ChartFrame>
  );
}

// --- VaR backtest breaches ------------------------------------------------- //
export function BreachChart({ series }: { series: { date: string; ret: number; var_threshold: number; breach: boolean }[] }) {
  const t = useChartTheme();
  const breaches = series.filter((s) => s.breach);
  return (
    <ChartFrame height={300}>
      <ComposedChart data={series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDateShort} tick={{ fill: t.axis, fontSize: 11 }} minTickGap={44} stroke={t.grid} />
        <YAxis tickFormatter={pctTick} tick={{ fill: t.axis, fontSize: 11 }} width={48} stroke={t.grid} />
        <Tooltip
          {...tooltipStyle(t)}
          formatter={(v: number, n: string) => [fmtPct(v), n === "ret" ? "Return" : "VaR threshold"]}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="ret" name="Daily return" stroke={t.muted} dot={false} strokeWidth={1} />
        <Line type="monotone" dataKey="var_threshold" name="VaR threshold" stroke={t.accent} dot={false} strokeWidth={1.4} />
        <Scatter data={breaches} dataKey="ret" name="Breach" fill={t.negative} />
      </ComposedChart>
    </ChartFrame>
  );
}
