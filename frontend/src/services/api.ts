import type {
  AnalysisConfig,
  AnalysisResult,
  Position,
  RunSummary,
  ScenarioInfo,
  StressResult,
  ValidationResponse,
} from "../types";

const BASE = "/api";

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail ?? JSON.stringify(body);
    } catch {
      /* keep statusText */
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  async health(): Promise<{ status: string }> {
    return handle(await fetch(`${BASE}/health`));
  },

  async samplePortfolio(): Promise<ValidationResponse> {
    return handle(await fetch(`${BASE}/sample-portfolio`));
  },

  async samplePrices(): Promise<string> {
    const res = await fetch(`${BASE}/sample-prices`);
    if (!res.ok) throw new Error("Could not load sample prices.");
    return res.text();
  },

  async validate(file: File): Promise<ValidationResponse> {
    const form = new FormData();
    form.append("file", file);
    return handle(await fetch(`${BASE}/validate`, { method: "POST", body: form }));
  },

  async analyze(
    positions: Position[],
    config: AnalysisConfig,
    save = false,
    name?: string,
  ): Promise<{ run_id: number | null; result: AnalysisResult }> {
    return handle(
      await fetch(`${BASE}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ positions, config, save, name }),
      }),
    );
  },

  async scenarios(): Promise<ScenarioInfo[]> {
    return handle(await fetch(`${BASE}/scenarios`));
  },

  async stress(
    positions: Position[],
    scenarioKeys: string[],
    customShocks?: Record<string, number>,
    customName?: string,
    latestPrices?: Record<string, number>,
  ): Promise<{ results: StressResult[] }> {
    return handle(
      await fetch(`${BASE}/stress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          positions,
          scenario_keys: scenarioKeys,
          custom_shocks: customShocks,
          custom_name: customName,
          latest_prices: latestPrices,
        }),
      }),
    );
  },

  async listRuns(): Promise<RunSummary[]> {
    return handle(await fetch(`${BASE}/runs`));
  },

  async getRun(id: number): Promise<{ id: number; name: string; result: AnalysisResult }> {
    return handle(await fetch(`${BASE}/runs/${id}`));
  },

  async deleteRun(id: number): Promise<{ deleted: number }> {
    return handle(await fetch(`${BASE}/runs/${id}`, { method: "DELETE" }));
  },

  exportUrl(id: number, fmt: "csv" | "json"): string {
    return `${BASE}/runs/${id}/export?fmt=${fmt}`;
  },
};
