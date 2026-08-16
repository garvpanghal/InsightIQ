"""Auto-visualization service — picks sensible Plotly charts for a DataFrame.

Returns a list of chart specs, each shaped like:
    {
      "id": "hist_col",
      "title": "Distribution of price",
      "kind": "histogram",
      "figure": <plotly json dict>,
      "columns": {"x": "price"}   # which column(s)/role this chart was built from
    }

The frontend renders `figure` directly with react-plotly.js. `columns` is
additive metadata (added for the "Explain Chart" feature — see
`chart_explain_service.py`) describing exactly which column(s) underlie the
chart, keyed by their role (x/y/names/color/columns). This avoids having to
re-derive column selection from a chart's `id` string elsewhere in the code.
"""
from __future__ import annotations

import json
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
import plotly.express as px
import plotly.io as pio

from app.utils.profiler import _semantic_dtype

MAX_CHARTS = 12
MAX_CATEGORIES = 15          # top-N for bar/pie
MAX_POINTS = 5000            # cap scatter/line for perf


def _fig_to_json(fig) -> Dict[str, Any]:
    """Serialize a Plotly figure to a plain dict."""
    fig.update_layout(
        margin=dict(l=40, r=20, t=50, b=40),
        template="plotly_white",
        title_font_size=15,
        font=dict(family="Inter, system-ui, sans-serif", size=12),
    )
    return json.loads(pio.to_json(fig))


def _classify_columns(df: pd.DataFrame) -> Dict[str, List[str]]:
    """Bucket columns by semantic type."""
    groups = {"numeric": [], "categorical": [], "datetime": [], "boolean": [], "text": []}
    for c in df.columns:
        groups.setdefault(_semantic_dtype(df[c]), []).append(c)
    return groups


def _apply_filters(df: pd.DataFrame, filters: Optional[Dict[str, Any]]) -> pd.DataFrame:
    """Apply optional filter dict from the frontend.

    Filter shape:
        { "column_name": ["value1", "value2"], ... }        # categorical -> isin
        { "column_name": {"min": 10, "max": 99} }            # numeric range
    """
    if not filters:
        return df
    out = df
    for col, spec in filters.items():
        if col not in out.columns:
            continue
        if isinstance(spec, list):
            if spec:
                out = out[out[col].astype(str).isin([str(x) for x in spec])]
        elif isinstance(spec, dict):
            lo, hi = spec.get("min"), spec.get("max")
            if lo is not None:
                out = out[out[col] >= lo]
            if hi is not None:
                out = out[out[col] <= hi]
    return out


def auto_visualize(df: pd.DataFrame, filters: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
    """Generate a curated list of the most useful charts for this dataset."""
    df = _apply_filters(df, filters)
    if df.empty:
        return []

    groups = _classify_columns(df)
    charts: List[Dict[str, Any]] = []

    # --- 1. Histograms for numeric columns (up to 4)
    for col in groups["numeric"][:4]:
        try:
            fig = px.histogram(df, x=col, nbins=30, title=f"Distribution of {col}",
                               color_discrete_sequence=["#7c3aed"])
            charts.append({"id": f"hist_{col}", "title": f"Distribution of {col}",
                           "kind": "histogram", "figure": _fig_to_json(fig),
                           "columns": {"x": col}})
        except Exception:
            continue

    # --- 2. Bar charts for top-N categories (up to 3)
    for col in groups["categorical"][:3]:
        try:
            counts = df[col].astype(str).value_counts().head(MAX_CATEGORIES).reset_index()
            counts.columns = [col, "count"]
            fig = px.bar(counts, x=col, y="count", title=f"Top values of {col}",
                         color_discrete_sequence=["#0ea5e9"])
            charts.append({"id": f"bar_{col}", "title": f"Top values of {col}",
                           "kind": "bar", "figure": _fig_to_json(fig),
                           "columns": {"x": col}})
        except Exception:
            continue

    # --- 3. Pie chart for the first low-cardinality categorical
    for col in groups["categorical"]:
        try:
            nunique = df[col].nunique(dropna=True)
            if 2 <= nunique <= 8:
                counts = df[col].astype(str).value_counts().reset_index()
                counts.columns = [col, "count"]
                fig = px.pie(counts, names=col, values="count", title=f"Share of {col}", hole=0.4)
                charts.append({"id": f"pie_{col}", "title": f"Share of {col}",
                               "kind": "pie", "figure": _fig_to_json(fig),
                               "columns": {"names": col}})
                break
        except Exception:
            continue

    # --- 4. Correlation heatmap (if ≥2 numeric cols)
    if len(groups["numeric"]) >= 2:
        try:
            corr = df[groups["numeric"]].corr(numeric_only=True).round(3)
            fig = px.imshow(corr, text_auto=True, aspect="auto",
                            color_continuous_scale="RdBu_r", zmin=-1, zmax=1,
                            title="Correlation heatmap")
            charts.append({"id": "corr_heatmap", "title": "Correlation heatmap",
                           "kind": "heatmap", "figure": _fig_to_json(fig),
                           "columns": {"columns": groups["numeric"]}})
        except Exception:
            pass

    # --- 5. Scatter for the two strongest-correlated numeric pair
    if len(groups["numeric"]) >= 2:
        try:
            corr = df[groups["numeric"]].corr(numeric_only=True).abs()
            np.fill_diagonal(corr.values, 0)
            a, b = np.unravel_index(np.argmax(corr.values), corr.shape)
            col_a, col_b = corr.columns[a], corr.columns[b]
            sample = df.sample(min(len(df), MAX_POINTS), random_state=42)
            color_col = groups["categorical"][0] if groups["categorical"] else None
            fig = px.scatter(sample, x=col_a, y=col_b,
                             color=color_col,
                             title=f"{col_a} vs {col_b}",
                             opacity=0.7)
            charts.append({"id": f"scatter_{col_a}_{col_b}",
                           "title": f"{col_a} vs {col_b}",
                           "kind": "scatter", "figure": _fig_to_json(fig),
                           "columns": {"x": col_a, "y": col_b, "color": color_col}})
        except Exception:
            pass

    # --- 6. Line chart if a datetime column exists
    if groups["datetime"] and groups["numeric"]:
        try:
            dt = groups["datetime"][0]
            num = groups["numeric"][0]
            tmp = df[[dt, num]].copy()
            tmp[dt] = pd.to_datetime(tmp[dt], errors="coerce")
            tmp = tmp.dropna(subset=[dt]).sort_values(dt)
            if len(tmp) > MAX_POINTS:
                tmp = tmp.set_index(dt).resample("D")[num].mean().reset_index()
            fig = px.line(tmp, x=dt, y=num, title=f"{num} over time",
                          color_discrete_sequence=["#10b981"])
            charts.append({"id": f"line_{dt}_{num}", "title": f"{num} over time",
                           "kind": "line", "figure": _fig_to_json(fig),
                           "columns": {"x": dt, "y": num}})
        except Exception:
            pass

    # --- 7. Box plot: numeric grouped by first categorical
    if groups["numeric"] and groups["categorical"]:
        try:
            num = groups["numeric"][0]
            cat = groups["categorical"][0]
            if df[cat].nunique() <= MAX_CATEGORIES:
                fig = px.box(df, x=cat, y=num, title=f"{num} by {cat}",
                             color_discrete_sequence=["#f59e0b"])
                charts.append({"id": f"box_{num}_{cat}", "title": f"{num} by {cat}",
                               "kind": "box", "figure": _fig_to_json(fig),
                               "columns": {"x": cat, "y": num}})
        except Exception:
            pass

    return charts[:MAX_CHARTS]


def filter_options(df: pd.DataFrame) -> Dict[str, Any]:
    """Return the set of filterable options the frontend should render.

    - Categorical columns with ≤ 30 unique values → checkbox list
    - Numeric columns → min/max range slider
    """
    groups = _classify_columns(df)
    options: Dict[str, Any] = {"categorical": [], "numeric": []}

    for col in groups["categorical"] + groups["boolean"]:
        vals = df[col].dropna().astype(str).unique().tolist()
        if len(vals) <= 30:
            options["categorical"].append({"column": col, "values": sorted(vals)})

    for col in groups["numeric"]:
        s = df[col].dropna()
        if s.empty:
            continue
        try:
            options["numeric"].append({
                "column": col,
                "min": float(s.min()),
                "max": float(s.max()),
            })
        except Exception:
            continue

    return options
