/**
 * API client — thin fetch wrapper against the FastAPI backend.
 * Base URL is set via NEXT_PUBLIC_API_URL.
 */
import type {
  DatasetDetail,
  DatasetPreview,
  DatasetSummary,
  UploadResponse,
  FilterOptions,
  ChartsResponse,
  FilterMap,
  DetectiveResponse,
  HealthScoreResponse,
  ExecutiveSummaryResponse,
  ChartExplainResponse,
  RecommendationsResponse,
} from "./types";

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const j = await res.json();
      msg = j.detail || msg;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  async uploadDataset(file: File): Promise<UploadResponse> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${BASE}/datasets/upload`, { method: "POST", body: fd });
    return handle<UploadResponse>(res);
  },

  async listDatasets(): Promise<DatasetSummary[]> {
    return handle(await fetch(`${BASE}/datasets`, { cache: "no-store" }));
  },

  async getDataset(id: string): Promise<DatasetDetail> {
    return handle(await fetch(`${BASE}/datasets/${id}`, { cache: "no-store" }));
  },

  async previewDataset(id: string, rows = 50): Promise<DatasetPreview> {
    return handle(
      await fetch(`${BASE}/datasets/${id}/preview?rows=${rows}`, { cache: "no-store" }),
    );
  },

  async deleteDataset(id: string): Promise<void> {
    const res = await fetch(`${BASE}/datasets/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error(res.statusText);
  },

  async filterOptions(id: string): Promise<FilterOptions> {
    return handle(await fetch(`${BASE}/visualize/${id}/options`, { cache: "no-store" }));
  },

  async autoCharts(id: string, filters?: FilterMap): Promise<ChartsResponse> {
    const res = await fetch(`${BASE}/visualize/${id}/auto`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filters: filters ?? null }),
    });
    return handle<ChartsResponse>(res);
  },

  async getDetective(id: string): Promise<DetectiveResponse> {
    return handle(await fetch(`${BASE}/detective/${id}`, { cache: "no-store" }));
  },

  async getHealthScore(id: string, filters?: FilterMap): Promise<HealthScoreResponse> {
    const res = await fetch(`${BASE}/health-score/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filters: filters ?? null }),
    });
    return handle<HealthScoreResponse>(res);
  },

  async getExecutiveSummary(
    id: string,
    filters?: FilterMap,
    opts?: { use_ai?: boolean },
  ): Promise<ExecutiveSummaryResponse> {
    const res = await fetch(`${BASE}/executive-summary/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filters: filters ?? null, use_ai: opts?.use_ai ?? true }),
    });
    return handle<ExecutiveSummaryResponse>(res);
  },

  async explainChart(
    id: string,
    kind: string,
    columns: Record<string, unknown>,
    filters?: FilterMap,
  ): Promise<ChartExplainResponse> {
    const res = await fetch(`${BASE}/explain-chart/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, columns, filters: filters ?? null }),
    });
    return handle<ChartExplainResponse>(res);
  },

  async getRecommendations(
    id: string,
    filters?: FilterMap,
    opts?: { use_ai?: boolean },
  ): Promise<RecommendationsResponse> {
    const res = await fetch(`${BASE}/recommendations/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filters: filters ?? null, use_ai: opts?.use_ai ?? true }),
    });
    return handle<RecommendationsResponse>(res);
  },
};
