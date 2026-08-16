"""DataFrame profiling helpers — used by the dashboard 'stats' endpoint."""
from __future__ import annotations

import math
from typing import Any, List

import numpy as np
import pandas as pd


def _human_bytes(n: int) -> str:
    """Human-readable byte size (e.g. 1.2 MB)."""
    for unit in ["B", "KB", "MB", "GB", "TB"]:
        if n < 1024.0:
            return f"{n:.1f} {unit}"
        n /= 1024.0
    return f"{n:.1f} PB"


def _semantic_dtype(series: pd.Series) -> str:
    """Map pandas dtype to a human semantic type used across the UI."""
    if pd.api.types.is_bool_dtype(series):
        return "boolean"
    if pd.api.types.is_datetime64_any_dtype(series):
        return "datetime"
    if pd.api.types.is_numeric_dtype(series):
        return "numeric"
    # Try to detect if an object column is actually datetime-like
    if series.dtype == object:
        non_null = series.dropna().head(50)
        if len(non_null) > 0:
            try:
                import warnings
                with warnings.catch_warnings():
                    warnings.simplefilter("ignore")
                    parsed = pd.to_datetime(non_null, errors="coerce")
                if parsed.notna().mean() >= 0.9:
                    return "datetime"
            except (ValueError, TypeError):
                pass
    # Heuristic: <50 unique values → categorical
    nunique = series.nunique(dropna=True)
    if nunique > 0 and nunique <= max(50, int(len(series) * 0.05)):
        return "categorical"
    return "text"


def _safe_num(x: Any) -> Any:
    """Convert numpy scalar → Python scalar; NaN/Inf → None (JSON-safe)."""
    if x is None:
        return None
    if isinstance(x, (np.integer,)):
        return int(x)
    if isinstance(x, (np.floating,)):
        f = float(x)
        return None if math.isnan(f) or math.isinf(f) else f
    if isinstance(x, (np.bool_,)):
        return bool(x)
    if isinstance(x, float):
        return None if math.isnan(x) or math.isinf(x) else x
    return x


def profile_column(series: pd.Series) -> dict:
    """Compute per-column profile for the dashboard."""
    semantic = _semantic_dtype(series)
    missing = int(series.isna().sum())
    total = len(series)
    profile = {
        "name": str(series.name),
        "dtype": semantic,
        "raw_dtype": str(series.dtype),
        "missing": missing,
        "missing_pct": round((missing / total) * 100, 2) if total else 0.0,
        "unique": int(series.nunique(dropna=True)),
        "sample_values": [
            _safe_num(v) for v in series.dropna().head(5).tolist()
        ],
    }
    if semantic == "numeric":
        profile.update({
            "min": _safe_num(series.min()),
            "max": _safe_num(series.max()),
            "mean": _safe_num(series.mean()),
            "std": _safe_num(series.std()),
        })
    return profile


def compute_stats(df: pd.DataFrame) -> dict:
    """Compute aggregate dataset statistics."""
    total_cells = df.shape[0] * df.shape[1] if df.size else 0
    missing = int(df.isna().sum().sum())
    numeric = sum(1 for c in df.columns if _semantic_dtype(df[c]) == "numeric")
    datetime_c = sum(1 for c in df.columns if _semantic_dtype(df[c]) == "datetime")
    categorical = sum(1 for c in df.columns if _semantic_dtype(df[c]) in ("categorical", "boolean"))
    mem = int(df.memory_usage(deep=True).sum())
    return {
        "rows": int(df.shape[0]),
        "columns": int(df.shape[1]),
        "numeric_columns": numeric,
        "categorical_columns": categorical,
        "datetime_columns": datetime_c,
        "missing_values": missing,
        "missing_cells_pct": round((missing / total_cells) * 100, 2) if total_cells else 0.0,
        "duplicate_rows": int(df.duplicated().sum()),
        "memory_bytes": mem,
        "memory_human": _human_bytes(mem),
    }


def profile_all(df: pd.DataFrame) -> List[dict]:
    """Profile every column."""
    return [profile_column(df[c]) for c in df.columns]
