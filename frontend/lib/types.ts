/** Shared TypeScript types matching backend Pydantic schemas. */

export type SemanticDtype = "numeric" | "categorical" | "datetime" | "boolean" | "text";

export interface ColumnProfile {
  name: string;
  dtype: SemanticDtype;
  raw_dtype: string;
  missing: number;
  missing_pct: number;
  unique: number;
  sample_values: unknown[];
  min?: number | null;
  max?: number | null;
  mean?: number | null;
  std?: number | null;
}

export interface DatasetStats {
  rows: number;
  columns: number;
  numeric_columns: number;
  categorical_columns: number;
  datetime_columns: number;
  missing_values: number;
  missing_cells_pct: number;
  duplicate_rows: number;
  memory_bytes: number;
  memory_human: string;
}

export interface DatasetSummary {
  id: string;
  name: string;
  original_filename: string;
  rows: number;
  columns: number;
  file_size: number;
  created_at: string;
}

export interface DatasetDetail {
  id: string;
  name: string;
  original_filename: string;
  file_size: number;
  created_at: string;
  stats: DatasetStats;
  columns_profile: ColumnProfile[];
}

export interface DatasetPreview {
  columns: string[];
  rows: Record<string, unknown>[];
  total_rows: number;
  returned_rows: number;
}

export interface UploadResponse {
  id: string;
  name: string;
  rows: number;
  columns: number;
  message: string;
}

export interface CategoricalFilter {
  column: string;
  values: string[];
}
export interface NumericFilter {
  column: string;
  min: number;
  max: number;
}
export interface FilterOptions {
  categorical: CategoricalFilter[];
  numeric: NumericFilter[];
}

/** Filter payload sent back to the API. */
export type FilterMap = Record<string, string[] | { min?: number; max?: number }>;

export interface ChartSpec {
  id: string;
  title: string;
  kind: string;
  // Plotly figure JSON — passed straight into react-plotly.js
  figure: { data: unknown[]; layout: Record<string, unknown> };
  // Which column(s)/role this chart was built from — used by the Explain Chart feature.
  columns?: Record<string, unknown>;
}
export interface ChartsResponse {
  count: number;
  charts: ChartSpec[];
}

/** Explain Chart */
export type ExplainConfidence = "Low" | "Medium" | "High";

export interface ChartExplainResponse {
  overview: string;
  key_findings: string[];
  business_interpretation: string;
  potential_risks: string[];
  recommendations: string[];
  confidence: ExplainConfidence;
  confidence_reason: string;
}

/** Data Detective */
export type InsightSeverity = "Low" | "Medium" | "High";

export interface InsightCard {
  id: string;
  title: string;
  category: string;
  severity: InsightSeverity;
  explanation: string;
  why_it_matters: string;
  suggested_action: string;
  chart: ChartSpec | null;
}

export interface DetectiveResponse {
  count: number;
  insights: InsightCard[];
}

/** Business Health Score */
export type ScoreStatus = "Excellent" | "Good" | "Fair" | "Poor";

export interface ScoreFactor {
  label: string;
  detail: string;
  impact: number;
}

export interface SubScore {
  key: string;
  label: string;
  score: number;
  weight: number;
  status: ScoreStatus;
  factors: ScoreFactor[];
}

export interface HealthScoreResponse {
  overall_score: number;
  status: ScoreStatus;
  sub_scores: SubScore[];
  top_factors: ScoreFactor[];
  suggestions: string[];
}

/** Executive Summary */
export interface SummarySection {
  key: string;
  title: string;
  paragraphs: string[];
  items: string[];
}

export interface SummaryHighlights {
  records: number;
  variables: number;
  quality_score: number;
  quality_status: ScoreStatus;
  primary_measure: string | null;
  primary_dimension: string | null;
}

export interface ExecutiveSummaryResponse {
  highlights: SummaryHighlights;
  sections: SummarySection[];
  dataset_title?: string;
  dataset_description?: string;
}

/** AI Recommendations */
export type RecommendationPriority = "Low" | "Medium" | "High" | "Critical";

export interface RecommendationEvidence {
  related_chart_id: string | null;
  metrics: { label: string; value: string }[];
  columns: string[];
}

export interface Recommendation {
  id: string;
  title: string;
  summary: string;
  explanation: string;
  why_generated: string;
  expected_impact: string;
  confidence: number;
  priority: RecommendationPriority;
  category: string;
  section: string;
  next_action: string;
  evidence: RecommendationEvidence;
}

export interface RecommendationsResponse {
  count: number;
  recommendations: Recommendation[];
}
