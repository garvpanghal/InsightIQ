"""AI Context Builder — prepares structured, JSON-safe context for the AI
reasoning layer.

Gemini (or any provider) NEVER receives a raw DataFrame. Every AI feature
should call `build_context()` to get a compact, pre-digested summary of the
dataset instead of passing rows/columns directly — this keeps prompts small,
keeps the model from ever seeing raw customer data it doesn't need to see,
and gives every feature the exact same view of "what's true about this
dataset" so responses stop being inconsistent between features.

This module does NOT recompute analytics. It reuses, verbatim:
  - `profiler.compute_stats` / `profile_all`     -> overview, quality, per-column metadata
  - `viz_service._classify_columns`              -> numeric/categorical/datetime/text buckets
  - `viz_service._apply_filters`                 -> same filter semantics as every other feature
  - `detective_service.analyze_dataset`          -> Data Detective findings
  - `detective_service._iqr_outlier_mask`        -> same outlier definition used everywhere else
  - `health_score_service.compute_health_score`  -> Business Health Score

The only new logic here is reshaping those existing results (plus a couple
of small, self-contained computations — correlation pairs and a basic trend
check, following the same pattern already used inline in
`health_score_service.py` / `executive_summary_service.py`) into one
compact JSON document.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd

from app.services import detective_service, health_score_service
from app.services.viz_service import _apply_filters, _classify_columns
from app.utils.profiler import compute_stats, profile_all

MAX_TOP_CATEGORIES = 8
MAX_CORRELATION_PAIRS = 5
MAX_DETECTIVE_FINDINGS = 8


def _categorical_summaries(df: pd.DataFrame, categorical_cols: List[str]) -> List[Dict[str, Any]]:
    summaries = []
    total = len(df)
    for col in categorical_cols:
        vc = df[col].dropna().astype(str).value_counts()
        if vc.empty:
            continue
        top = [
            {"value": v, "count": int(c), "pct": round(c / total * 100, 1)}
            for v, c in vc.head(MAX_TOP_CATEGORIES).items()
        ]
        summaries.append({"column": col, "distinct_values": int(vc.shape[0]), "top_values": top})
    return summaries


def _outlier_summary(df: pd.DataFrame, numeric_cols: List[str]) -> List[Dict[str, Any]]:
    outliers = []
    for col in numeric_cols:
        s = df[col]
        total = int(s.notna().sum())
        if total == 0:
            continue
        mask = detective_service._iqr_outlier_mask(s)
        pct = round(float(mask.sum()) / total * 100, 2)
        if pct > 0.5:
            outliers.append({"column": col, "outlier_pct": pct})
    outliers.sort(key=lambda o: o["outlier_pct"], reverse=True)
    return outliers


def _correlation_pairs(df: pd.DataFrame, numeric_cols: List[str]) -> List[Dict[str, Any]]:
    if len(numeric_cols) < 2:
        return []
    try:
        corr = df[numeric_cols].corr(numeric_only=True)
    except Exception:
        return []
    pairs = []
    for i, a in enumerate(corr.columns):
        for b in corr.columns[i + 1:]:
            val = corr.loc[a, b]
            if pd.notna(val) and abs(val) >= 0.4:
                pairs.append({"column_a": a, "column_b": b, "correlation": round(float(val), 3)})
    pairs.sort(key=lambda p: abs(p["correlation"]), reverse=True)
    return pairs[:MAX_CORRELATION_PAIRS]


def _dominant_trends(df: pd.DataFrame, groups: Dict[str, List[str]]) -> List[Dict[str, Any]]:
    """Basic first-half-vs-second-half trend check for the first datetime +
    numeric column pair, if any exist. Mirrors the lightweight approach
    already used inline in `recommendation_service.py` / `executive_summary_service.py`."""
    if not groups["datetime"] or not groups["numeric"]:
        return []
    dt_col = groups["datetime"][0]
    trends = []
    for num_col in groups["numeric"][:3]:
        try:
            tmp = df[[dt_col, num_col]].copy()
            tmp[dt_col] = pd.to_datetime(tmp[dt_col], errors="coerce")
            tmp = tmp.dropna().sort_values(dt_col)
            if len(tmp) < 10:
                continue
            series = tmp.set_index(dt_col)[num_col].resample("ME").mean()
            series = series.dropna()
            if len(series) < 3:
                continue
            first_half = series.iloc[: len(series) // 2].mean()
            second_half = series.iloc[len(series) // 2:].mean()
            if not first_half or np.isnan(first_half):
                continue
            change_pct = round(float((second_half - first_half) / abs(first_half) * 100), 1)
            if abs(change_pct) >= 10:
                trends.append({
                    "column": num_col,
                    "direction": "increasing" if change_pct > 0 else "decreasing",
                    "change_pct": change_pct,
                })
        except Exception:
            continue
    return trends


def _condensed_detective_findings(insights: List[dict]) -> List[Dict[str, Any]]:
    """Strip the embedded chart figure (large, irrelevant to the model) and
    keep only the fields useful as reasoning context."""
    condensed = []
    for i in insights[:MAX_DETECTIVE_FINDINGS]:
        condensed.append({
            "title": i["title"],
            "category": i["category"],
            "severity": i["severity"],
            "explanation": i["explanation"],
            "why_it_matters": i["why_it_matters"],
        })
    return condensed


def build_context(
    df: pd.DataFrame,
    *,
    filters: Optional[Dict[str, Any]] = None,
    selected_chart: Optional[Dict[str, Any]] = None,
    stats: Optional[Dict[str, Any]] = None,
    profiles: Optional[List[Dict[str, Any]]] = None,
    groups: Optional[Dict[str, List[str]]] = None,
    insights: Optional[List[Dict[str, Any]]] = None,
    health: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Build the full structured, JSON-safe context for the AI reasoning layer.

    Args:
        df: the dataset's DataFrame. Never leaves this function — only the
            derived JSON below does.
        filters: optional filter dict (same shape used by every other
            feature's `_apply_filters`), so AI reasoning reflects whatever
            slice of data the user is currently looking at.
        selected_chart: optional ChartSpec-shaped dict (`kind`/`columns`) —
            when provided (e.g. from Explain Chart), the context includes
            which chart is currently selected so the model can focus on it.
        stats / profiles / groups / insights / health: optional precomputed
            analysis. When supplied, the expensive recomputation is skipped —
            callers that already ran these (e.g. the Executive Summary service)
            pass them through so nothing is computed twice. When any is omitted
            it is computed from ``df`` exactly as before.
    """
    # If the caller already computed the heavy analysis, they applied filters
    # themselves — skip both the filter pass and the recomputation.
    precomputed = all(x is not None for x in (stats, profiles, groups, insights, health))
    filtered = df if precomputed else _apply_filters(df, filters)
    if filtered.empty:
        return {
            "dataset_overview": {"rows": 0, "columns": df.shape[1] if df is not None else 0},
            "note": "No records match the currently applied filters.",
            "filters_applied": filters or None,
            "selected_chart": selected_chart,
        }

    if stats is None:
        stats = compute_stats(filtered)
    if profiles is None:
        profiles = profile_all(filtered)
    if groups is None:
        groups = _classify_columns(filtered)
    if insights is None:
        insights = detective_service.analyze_dataset(filtered)
    if health is None:
        health = health_score_service.compute_health_score(filtered, filters=None)  # already filtered above

    dataset_overview = {
        "row_count": stats["rows"],
        "column_count": stats["columns"],
        "numeric_column_count": stats["numeric_columns"],
        "categorical_column_count": stats["categorical_columns"],
        "datetime_column_count": stats["datetime_columns"],
    }

    dataset_quality = {
        "missing_values": stats["missing_values"],
        "missing_cells_pct": stats["missing_cells_pct"],
        "duplicate_rows": stats["duplicate_rows"],
        "duplicate_rows_pct": round(stats["duplicate_rows"] / max(1, stats["rows"]) * 100, 2),
    }

    business_health_score = {
        "overall_score": health["overall_score"],
        "status": health["status"],
        "sub_scores": [
            {"label": s["label"], "score": s["score"], "status": s["status"]}
            for s in health["sub_scores"]
        ],
    }

    column_metadata = [
        {
            "name": p["name"],
            "type": p["dtype"],
            "missing_pct": p["missing_pct"],
            "unique_values": p["unique"],
        }
        for p in profiles
    ]

    numeric_statistics = [
        {"column": p["name"], "min": p.get("min"), "max": p.get("max"), "mean": p.get("mean"), "std": p.get("std")}
        for p in profiles if p["dtype"] == "numeric"
    ]

    return {
        "dataset_overview": dataset_overview,
        "dataset_quality": dataset_quality,
        "business_health_score": business_health_score,
        "column_metadata": column_metadata,
        "numeric_statistics": numeric_statistics,
        "categorical_summaries": _categorical_summaries(filtered, groups["categorical"]),
        "outliers": _outlier_summary(filtered, groups["numeric"]),
        "correlations": _correlation_pairs(filtered, groups["numeric"]),
        "dominant_trends": _dominant_trends(filtered, groups),
        "data_detective_findings": _condensed_detective_findings(insights),
        "filters_applied": filters or None,
        "selected_chart": selected_chart,
    }
