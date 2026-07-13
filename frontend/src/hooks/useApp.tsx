import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api } from "../services/api";
import type { AnalysisConfig, AnalysisResult, Position } from "../types";

const DEFAULT_CONFIG: AnalysisConfig = {
  data_mode: "local",
  start: null,
  end: null,
  benchmark: "SPY",
  risk_free_rate: 0.04,
  mc_simulations: 50000,
  mc_horizon: 1,
  mc_seed: 42,
  price_csv: null,
  benchmark_csv: null,
};

interface AppState {
  positions: Position[];
  setPositions: (p: Position[]) => void;
  config: AnalysisConfig;
  setConfig: (c: Partial<AnalysisConfig>) => void;
  result: AnalysisResult | null;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  runAnalysis: (opts?: { save?: boolean; name?: string }) => Promise<AnalysisResult | null>;
  loadSample: () => Promise<void>;
  lastRunId: number | null;
}

const Ctx = createContext<AppState | null>(null);

const loadStored = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [positions, setPositionsState] = useState<Position[]>(() =>
    loadStored<Position[]>("re_positions", []),
  );
  const [config, setConfigState] = useState<AnalysisConfig>(() => ({
    ...DEFAULT_CONFIG,
    ...loadStored<Partial<AnalysisConfig>>("re_config", {}),
    price_csv: null, // never persist large CSV blobs
    benchmark_csv: null,
  }));
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRunId, setLastRunId] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem("re_positions", JSON.stringify(positions));
  }, [positions]);

  useEffect(() => {
    const { price_csv, benchmark_csv, ...persistable } = config;
    void price_csv;
    void benchmark_csv;
    localStorage.setItem("re_config", JSON.stringify(persistable));
  }, [config]);

  const setPositions = useCallback((p: Position[]) => setPositionsState(p), []);
  const setConfig = useCallback(
    (c: Partial<AnalysisConfig>) => setConfigState((prev) => ({ ...prev, ...c })),
    [],
  );
  const clearError = useCallback(() => setError(null), []);

  const resolveConfig = useCallback(async (cfg: AnalysisConfig): Promise<AnalysisConfig> => {
    // In local mode with no uploaded price file, fall back to bundled sample prices.
    if (cfg.data_mode === "local" && !cfg.price_csv) {
      const csv = await api.samplePrices();
      return { ...cfg, price_csv: csv };
    }
    return cfg;
  }, []);

  const runAnalysis = useCallback(
    async (opts?: { save?: boolean; name?: string }) => {
      if (positions.length === 0) {
        setError("Add or upload portfolio positions first.");
        return null;
      }
      setLoading(true);
      setError(null);
      try {
        const cfg = await resolveConfig(config);
        const res = await api.analyze(positions, cfg, opts?.save ?? false, opts?.name);
        setResult(res.result);
        setLastRunId(res.run_id);
        return res.result;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Analysis failed.");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [positions, config, resolveConfig],
  );

  const loadSample = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.samplePortfolio();
      setPositionsState(res.positions);
      setConfigState((prev) => ({ ...prev, data_mode: "local" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load sample portfolio.");
    } finally {
      setLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      positions,
      setPositions,
      config,
      setConfig,
      result,
      loading,
      error,
      clearError,
      runAnalysis,
      loadSample,
      lastRunId,
    }),
    [positions, setPositions, config, setConfig, result, loading, error, clearError, runAnalysis, loadSample, lastRunId],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
