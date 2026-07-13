import { useTheme } from "../hooks/useTheme";

// Diverging colour scale: blue (negative) -> neutral -> red (positive).
function colorFor(v: number, dark: boolean): string {
  const mag = Math.min(Math.abs(v), 1);
  const neutral = dark ? [16, 21, 31] : [255, 255, 255];
  const pos = dark ? [248, 113, 113] : [220, 38, 38]; // red
  const neg = dark ? [96, 165, 250] : [37, 99, 235]; // blue
  const target = v >= 0 ? pos : neg;
  const mix = neutral.map((c, i) => Math.round(c + (target[i] - c) * mag));
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
}

export function CorrelationHeatmap({
  tickers,
  matrix,
}: {
  tickers: string[];
  matrix: number[][];
}) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const n = tickers.length;
  const cell = n > 16 ? 26 : n > 10 ? 34 : 44;

  return (
    <div className="overflow-x-auto px-4 py-3">
      <div className="inline-block">
        <table className="border-collapse">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-panel" />
              {tickers.map((tk) => (
                <th
                  key={tk}
                  className="text-2xs font-medium text-muted px-1 pb-1 tnum"
                  style={{ minWidth: cell }}
                >
                  {tk}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => (
              <tr key={tickers[i]}>
                <td className="sticky left-0 z-10 bg-panel text-2xs font-medium text-muted pr-2 text-right tnum whitespace-nowrap">
                  {tickers[i]}
                </td>
                {row.map((v, j) => {
                  const light = Math.abs(v) > 0.6;
                  return (
                    <td
                      key={j}
                      title={`${tickers[i]} · ${tickers[j]}: ${v.toFixed(2)}`}
                      className="text-center align-middle tnum"
                      style={{
                        width: cell,
                        height: cell,
                        background: colorFor(v, dark),
                        color: light ? "#fff" : dark ? "#94a3b8" : "#475569",
                        fontSize: n > 12 ? 9 : 10,
                        border: `1px solid ${dark ? "#0b0f18" : "#f1f5f9"}`,
                      }}
                    >
                      {n <= 14 ? v.toFixed(2) : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center gap-2 mt-3 text-2xs text-muted">
          <span>−1</span>
          <div
            className="h-2 w-40 rounded"
            style={{
              background: `linear-gradient(to right, ${colorFor(-1, dark)}, ${colorFor(0, dark)}, ${colorFor(1, dark)})`,
            }}
          />
          <span>+1</span>
          <span className="ml-2">Pearson correlation of daily returns</span>
        </div>
      </div>
    </div>
  );
}
