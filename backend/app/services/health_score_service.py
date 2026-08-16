"""Business Health Score — a weighted-heuristic quality/reliability score for a dataset.

Pure, stateless: DataFrame in, a JSON-safe score breakdown out. Mirrors the
style of `viz_service.py` / `detective_service.py` (no DB/IO side effects).

Design is deliberately modular: each sub-score is its own small function that
returns `(score_0_to_100, factors, suggestions)`. Adding a new metric later
means adding one function and one entry in `_SUB_SCORE_WEIGHTS` /
`_SUB_SCORE_FUNCS` — nothing else needs to change.

Wherever possible this reuses existing analysis rather than re-implementing
it:
  - `profiler.compute_stats` / `profile_all`   -> missingness, duplicates, dtypes
  - `viz_service._classify_columns`            -> numeric/categorical/datetime buckets
  - `viz_service._apply_filters`               -> same filter semantics as charts
  - `detective_service._iqr_outlier_mask`      -> same outlier definition as Data Detective
  - `detective_service.analyze_dataset`        -> feeds the Risk sub-score directly
"""
from __future__ import annotations

from typing import Any, Callable, Dict, List, Optional, Tuple

import pandas as pd

from app.services import detective_service
from app.services.viz_service import _apply_filters, _classify_columns
from app.utils.profiler import compute_stats, profile_all

Factor = Dict[str, Any]      # {"label": str, "detail": str, "impact": int (negative)}
SubScoreResult = Tuple[float, List[Factor], List[str]]

# Overall score = weighted sum of sub-scores. Weights sum to 1.0.
_SUB_SCORE_WEIGHTS: Dict[str, float] = {
    "completeness": 0.25,
    "consistency": 0.20,
    "data_quality": 0.20,
    "reliability": 0.20,
    "risk": 0.15,
}

_SEVERITY_DEDUCTION = {"High": 15, "Medium": 8, "Low": 3}


def _clip(x: float) -> float:
    return max(0.0, min(100.0, x))


def _status(score: float) -> str:
    if score >= 90:
        return "Excellent"
    if score >= 75:
        return "Good"
    if score >= 55:
        return "Fair"
    return "Poor"


def _score_completeness(df: pd.DataFrame, stats: dict, profiles: List[dict]) -> SubScoreResult:
    """Missing values / null percentage / overall data completeness."""
    score = 100.0
    factors: List[Factor] = []
    suggestions: List[str] = []

    missing_pct = stats["missing_cells_pct"]
    if missing_pct > 0:
        deduction = min(60.0, missing_pct * 1.5)
        score -= deduction
        factors.append({
            "label": "Missing values",
            "detail": f"{stats['missing_values']} missing cells ({missing_pct:.1f}% of all data).",
            "impact": -round(deduction),
        })
        suggestions.append("Impute, backfill, or drop columns/rows with heavy missingness.")

    heavy_cols = [p["name"] for p in profiles if p["missing_pct"] > 50]
    if heavy_cols:
        deduction = min(20.0, len(heavy_cols) * 5)
        score -= deduction
        factors.append({
            "label": "Columns mostly empty",
            "detail": f"{len(heavy_cols)} column(s) are over 50% missing: {', '.join(heavy_cols[:5])}.",
            "impact": -round(deduction),
        })
        suggestions.append("Consider dropping columns that are mostly null rather than imputing them.")

    return _clip(score), factors, suggestions


def _score_consistency(df: pd.DataFrame, profiles: List[dict], groups: Dict[str, List[str]]) -> SubScoreResult:
    """Column consistency, invalid/mixed data types, constant-value columns."""
    score = 100.0
    factors: List[Factor] = []
    suggestions: List[str] = []
    total_cols = max(1, len(df.columns))

    constant_cols = [c for c in df.columns if df[c].nunique(dropna=True) <= 1]
    if constant_cols:
        deduction = min(30.0, len(constant_cols) / total_cols * 100)
        score -= deduction
        factors.append({
            "label": "Constant-value columns",
            "detail": f"{len(constant_cols)} column(s) contain only a single value: "
                      f"{', '.join(constant_cols[:5])}.",
            "impact": -round(deduction),
        })
        suggestions.append("Drop constant-value columns — they carry no analytical signal.")

    # Columns that look like numbers stored as text, or otherwise inconsistently typed.
    invalid_cols = []
    for col in groups["categorical"] + groups["text"]:
        s = df[col].dropna()
        if len(s) < 10:
            continue
        parsed = pd.to_numeric(s, errors="coerce")
        parse_rate = parsed.notna().mean()
        if 0.05 < parse_rate < 0.95:
            invalid_cols.append(col)
    if invalid_cols:
        deduction = min(25.0, len(invalid_cols) * 8)
        score -= deduction
        factors.append({
            "label": "Inconsistent data types",
            "detail": f"{len(invalid_cols)} column(s) mix numeric and non-numeric values: "
                      f"{', '.join(invalid_cols[:5])}.",
            "impact": -round(deduction),
        })
        suggestions.append("Standardize mixed-type columns to a single consistent type.")

    text_ratio = len(groups["text"]) / total_cols
    if text_ratio > 0.3:
        deduction = min(15.0, text_ratio * 20)
        score -= deduction
        factors.append({
            "label": "Unclassified / free-text columns",
            "detail": f"{len(groups['text'])} of {total_cols} columns don't fit a clear numeric, "
                      f"categorical, or datetime pattern.",
            "impact": -round(deduction),
        })

    return _clip(score), factors, suggestions


def _score_data_quality(df: pd.DataFrame, stats: dict, insight_count: int) -> SubScoreResult:
    """Duplicate rows + a light-touch overall-cleanliness composite."""
    score = 100.0
    factors: List[Factor] = []
    suggestions: List[str] = []

    total_rows = max(1, stats["rows"])
    dup_pct = stats["duplicate_rows"] / total_rows * 100
    if dup_pct > 0:
        deduction = min(40.0, dup_pct * 2)
        score -= deduction
        factors.append({
            "label": "Duplicate rows",
            "detail": f"{stats['duplicate_rows']} of {total_rows} rows ({dup_pct:.1f}%) are exact duplicates.",
            "impact": -round(deduction),
        })
        suggestions.append("Remove duplicate rows before relying on aggregate metrics.")

    if insight_count > 0:
        deduction = min(20.0, insight_count * 2)
        score -= deduction
        factors.append({
            "label": "Overall cleanliness",
            "detail": f"Data Detective flagged {insight_count} issue(s) across this dataset.",
            "impact": -round(deduction),
        })
        suggestions.append("Review the Data Detective tab for the full list of flagged issues.")

    return _clip(score), factors, suggestions


def _score_reliability(df: pd.DataFrame, groups: Dict[str, List[str]]) -> SubScoreResult:
    """Outliers + dataset balance (class imbalance in categorical columns)."""
    score = 100.0
    factors: List[Factor] = []
    suggestions: List[str] = []

    numeric = groups["numeric"]
    if numeric:
        outlier_pcts = []
        for col in numeric:
            mask = detective_service._iqr_outlier_mask(df[col])
            total = int(df[col].notna().sum())
            if total > 0:
                outlier_pcts.append(mask.sum() / total * 100)
        avg_outlier_pct = sum(outlier_pcts) / len(outlier_pcts) if outlier_pcts else 0.0
        if avg_outlier_pct > 1:
            deduction = min(35.0, avg_outlier_pct * 2)
            score -= deduction
            factors.append({
                "label": "Outliers present",
                "detail": f"Numeric columns average {avg_outlier_pct:.1f}% outlier values (IQR method).",
                "impact": -round(deduction),
            })
            suggestions.append("Investigate outlier records — confirm they're genuine, not data errors.")

    imbalanced_cols = []
    for col in groups["categorical"]:
        vc = df[col].dropna().astype(str).value_counts(normalize=True)
        if not vc.empty and vc.nunique() > 1 and vc.iloc[0] > 0.95:
            imbalanced_cols.append(col)
    if imbalanced_cols:
        deduction = min(20.0, len(imbalanced_cols) * 10)
        score -= deduction
        factors.append({
            "label": "Dataset imbalance",
            "detail": f"{len(imbalanced_cols)} categorical column(s) are dominated (>95%) by a single "
                      f"value: {', '.join(imbalanced_cols[:5])}.",
            "impact": -round(deduction),
        })
        suggestions.append("If used for modeling, consider resampling or stratifying imbalanced categories.")

    return _clip(score), factors, suggestions


def _score_risk(insights: List[dict]) -> SubScoreResult:
    """Severity-weighted rollup of Data Detective findings."""
    score = 100.0
    factors: List[Factor] = []
    suggestions: List[str] = []

    total_deduction = 0.0
    by_severity = {"High": 0, "Medium": 0, "Low": 0}
    for insight in insights:
        sev = insight.get("severity", "Low")
        by_severity[sev] = by_severity.get(sev, 0) + 1
        total_deduction += _SEVERITY_DEDUCTION.get(sev, 3)
    total_deduction = min(80.0, total_deduction)
    score -= total_deduction

    if any(by_severity.values()):
        parts = [f"{n} {sev}" for sev, n in by_severity.items() if n]
        factors.append({
            "label": "Flagged risk patterns",
            "detail": f"Data Detective found: {', '.join(parts)} severity finding(s).",
            "impact": -round(total_deduction),
        })
        if by_severity["High"]:
            suggestions.append("Address High-severity findings first — see the Data Detective tab.")

    return _clip(score), factors, suggestions


_SUB_SCORE_FUNCS: Dict[str, Callable[..., SubScoreResult]] = {
    "completeness": lambda ctx: _score_completeness(ctx["df"], ctx["stats"], ctx["profiles"]),
    "consistency": lambda ctx: _score_consistency(ctx["df"], ctx["profiles"], ctx["groups"]),
    "data_quality": lambda ctx: _score_data_quality(ctx["df"], ctx["stats"], len(ctx["insights"])),
    "reliability": lambda ctx: _score_reliability(ctx["df"], ctx["groups"]),
    "risk": lambda ctx: _score_risk(ctx["insights"]),
}

_LABELS = {
    "completeness": "Completeness",
    "consistency": "Consistency",
    "data_quality": "Data Quality",
    "reliability": "Reliability",
    "risk": "Risk",
}


def compute_health_score(
    df: pd.DataFrame,
    filters: Optional[Dict[str, Any]] = None,
    *,
    stats: Optional[Dict[str, Any]] = None,
    profiles: Optional[List[dict]] = None,
    groups: Optional[Dict[str, List[str]]] = None,
    insights: Optional[List[dict]] = None,
) -> Dict[str, Any]:
    """Compute the overall Business Health Score and its sub-scores.

    ``stats`` / ``profiles`` / ``groups`` / ``insights`` may be passed in when
    the caller already computed them (e.g. via ``analysis_bundle``) so the
    expensive detective / profiling work is not repeated. When any is omitted
    it is computed here exactly as before. When all four are supplied, ``df``
    is treated as already filtered.

    Returns a JSON-safe dict:
        {
          "overall_score": int,
          "status": "Excellent" | "Good" | "Fair" | "Poor",
          "sub_scores": [
            {"key", "label", "score", "weight", "status", "factors": [...]}
          ],
          "top_factors": [...],   # worst factors across all sub-scores, for the details panel
          "suggestions": [...],   # deduped, ordered by relevance
        }
    """
    precomputed = all(x is not None for x in (stats, profiles, groups, insights))
    df = df if precomputed else _apply_filters(df, filters)
    if df.empty:
        return {
            "overall_score": 0,
            "status": "Poor",
            "sub_scores": [],
            "top_factors": [{"label": "No data", "detail": "No rows match the current filters.", "impact": 0}],
            "suggestions": ["Clear filters to see the full dataset's health score."],
        }

    if stats is None:
        stats = compute_stats(df)
    if profiles is None:
        profiles = profile_all(df)
    if groups is None:
        groups = _classify_columns(df)
    if insights is None:
        insights = detective_service.analyze_dataset(df)

    ctx = {"df": df, "stats": stats, "profiles": profiles, "groups": groups, "insights": insights}

    sub_scores = []
    all_factors: List[Factor] = []
    all_suggestions: List[str] = []
    overall = 0.0

    for key, weight in _SUB_SCORE_WEIGHTS.items():
        score, factors, suggestions = _SUB_SCORE_FUNCS[key](ctx)
        overall += score * weight
        sub_scores.append({
            "key": key,
            "label": _LABELS[key],
            "score": round(score),
            "weight": weight,
            "status": _status(score),
            "factors": factors,
        })
        all_factors.extend(factors)
        all_suggestions.extend(suggestions)

    # Worst factors first (most negative impact), capped for a digestible details panel.
    all_factors.sort(key=lambda f: f["impact"])
    top_factors = all_factors[:8]

    # De-dupe suggestions while preserving order.
    seen = set()
    deduped_suggestions = []
    for s in all_suggestions:
        if s not in seen:
            seen.add(s)
            deduped_suggestions.append(s)

    return {
        "overall_score": round(overall),
        "status": _status(overall),
        "sub_scores": sub_scores,
        "top_factors": top_factors,
        "suggestions": deduped_suggestions[:6],
    }
