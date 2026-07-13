import { useTheme } from "../hooks/useTheme";

// Theme-aware chart palette. A restrained, colour-blind-friendly categorical
// set is used for series; grid/axis colours track light vs dark.
export interface ChartTheme {
  axis: string;
  grid: string;
  accent: string;
  positive: string;
  negative: string;
  warn: string;
  muted: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  categorical: string[];
}

const LIGHT: ChartTheme = {
  axis: "#64748b",
  grid: "#e2e8f0",
  accent: "#2563eb",
  positive: "#168559",
  negative: "#c53030",
  warn: "#b47814",
  muted: "#94a3b8",
  tooltipBg: "#ffffff",
  tooltipBorder: "#e2e8f0",
  tooltipText: "#0f172a",
  categorical: [
    "#2563eb", "#0891b2", "#16a34a", "#ca8a04", "#dc2626",
    "#7c3aed", "#db2777", "#0d9488", "#ea580c", "#4f46e5",
    "#65a30d", "#9333ea",
  ],
};

const DARK: ChartTheme = {
  axis: "#64748b",
  grid: "#20293a",
  accent: "#60a5fa",
  positive: "#34d399",
  negative: "#f87171",
  warn: "#eab308",
  muted: "#64748b",
  tooltipBg: "#10151f",
  tooltipBorder: "#20293a",
  tooltipText: "#e2e8f0",
  categorical: [
    "#60a5fa", "#22d3ee", "#4ade80", "#facc15", "#f87171",
    "#a78bfa", "#f472b6", "#2dd4bf", "#fb923c", "#818cf8",
    "#a3e635", "#c084fc",
  ],
};

export function useChartTheme(): ChartTheme {
  const { theme } = useTheme();
  return theme === "dark" ? DARK : LIGHT;
}

// Shared tooltip container style factory.
export function tooltipStyle(t: ChartTheme) {
  return {
    contentStyle: {
      background: t.tooltipBg,
      border: `1px solid ${t.tooltipBorder}`,
      borderRadius: 8,
      fontSize: 12,
      color: t.tooltipText,
      boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
    },
    labelStyle: { color: t.tooltipText, fontWeight: 600, marginBottom: 2 },
    itemStyle: { color: t.tooltipText },
  };
}
