"""Shared, deterministic analysis bundle.

Several services (Health Score, Recommendations, Executive Summary, AI Context
Builder) independently repeat the same expensive deterministic analysis —
profiling, column classification, Data Detective, Health Score, and
column-role inference. This module computes all of it ONCE per
``(dataset, filters)`` and lets those services accept the precomputed pieces
instead of recomputing.

The bundle is cached via ``analysis_cache`` (see ``app.core.cache``) keyed by
``(dataset_id, "analysis", filters)`` so the dashboard's parallel requests
share a single computation. It is invalidated with every other cache when the
dataset is deleted.

The bundle intentionally carries the *filtered* DataFrame so services that
need the working frame (Health Score sub-scores, recommendation builders)
operate on the exact same slice the numbers were computed from.
"""
from __future__ import annotations

from typing import Any, Dict, Optional

import pandas as pd

from app.core.cache import analysis_cache
from app.services import detective_service, health_score_service
from app.services.column_roles import (
    find_dimension_column,
    find_measure_column,
    find_segment_column,
)
from app.services.viz_service import _apply_filters, _classify_columns
from app.utils.profiler import compute_stats, profile_all

CACHE_FEATURE = "analysis"

_EMPTY_GROUPS = {
    "numeric": [], "categorical": [], "datetime": [], "boolean": [], "text": [],
}


def build_analysis_bundle(df: pd.DataFrame, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Compute the shared deterministic analysis for a (possibly filtered) frame."""
    filtered = _apply_filters(df, filters)
    if filtered.empty:
        return {
            "df": filtered,
            "stats": None,
            "profiles": [],
            "groups": dict(_EMPTY_GROUPS),
            "insights": [],
            "health": None,
            "measure": None,
            "dimension": None,
            "segment": None,
        }

    stats = compute_stats(filtered)
    profiles = profile_all(filtered)
    groups = _classify_columns(filtered)
    insights = detective_service.analyze_dataset(filtered)
    # Pass the precomputed pieces back in so the Health Score does not repeat
    # the detective / profiling work it would otherwise run itself.
    health = health_score_service.compute_health_score(
        filtered,
        stats=stats,
        profiles=profiles,
        groups=groups,
        insights=insights,
    )
    measure = find_measure_column(filtered, groups)
    dimension = find_dimension_column(filtered, groups)
    segment = find_segment_column(filtered, groups, exclude=dimension)

    return {
        "df": filtered,
        "stats": stats,
        "profiles": profiles,
        "groups": groups,
        "insights": insights,
        "health": health,
        "measure": measure,
        "dimension": dimension,
        "segment": segment,
    }


def get_analysis_bundle(
    dataset_id: str,
    df: pd.DataFrame,
    filters: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Return the analysis bundle for (dataset_id, filters), computing + caching it if absent."""
    cached = analysis_cache.get(dataset_id, CACHE_FEATURE, filters)
    if cached is not None:
        return cached
    bundle = build_analysis_bundle(df, filters)
    analysis_cache.set(dataset_id, CACHE_FEATURE, filters, bundle)
    return bundle
