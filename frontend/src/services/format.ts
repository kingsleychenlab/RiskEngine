// Consistent number formatting for currency, percentages, and ratios.

export const fmtCurrency = (v: number | null | undefined, dp = 0): string => {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  return v.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  });
};

export const fmtPct = (v: number | null | undefined, dp = 2): string => {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  return `${(v * 100).toFixed(dp)}%`;
};

export const fmtSignedPct = (v: number | null | undefined, dp = 2): string => {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  const s = (v * 100).toFixed(dp);
  return `${v > 0 ? "+" : ""}${s}%`;
};

export const fmtNum = (v: number | null | undefined, dp = 2): string => {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  return v.toLocaleString("en-US", {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  });
};

export const fmtCompact = (v: number | null | undefined): string => {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  return v.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });
};

export const fmtDate = (d: string): string => {
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};

export const fmtDateShort = (d: string): string => {
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
};

export const signClass = (v: number): string =>
  v > 0 ? "text-positive" : v < 0 ? "text-negative" : "text-muted";
