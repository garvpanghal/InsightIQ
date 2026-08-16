"""Data Detective — automatic anomaly & pattern detection for a dataset.

Pure, stateless functions: DataFrame in, a list of JSON-safe "insight card"
dicts out. Mirrors the style of `viz_service.py` (no DB/IO side effects) so it
can be reused/tested independently of the HTTP layer.

Each insight dict is shaped like:
    {
      "id": str,
      "title": str,
      "category": str,
      "severity": "Low" | "Medium" | "High",
      "explanation": str,
      "why_it_matters": str,
      "suggested_action": str,
      "chart": <ChartSpec-shaped dict> | None,
    }
"""
from __future__ import annotations

import math
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
import plotly.express as px

from app.services.viz_service import _fig_to_json, _classify_columns

MAX_INSIGHTS = 20
_SEVERITY_ORDER = {"High": 0, "Medium": 1, "Low": 2}


def _safe(v: Any) -> Any:
    """Numpy/NaN-safe scalar conversion for JSON serialization."""
    if v is None:
        return None
    if isinstance(v, (np.integer,)):
        return int(v)
    if isinstance(v, (np.floating,)):
        f = float(v)
        return None if math.isnan(f) or math.isinf(f) else f
    if isinstance(v, (np.bool_,)):
        return bool(v)
    if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
        return None
    return v


def _card(
    id: str,
    title: str,
    category: str,
    severity: str,
    explanation: str,
    why_it_matters: str,
    suggested_action: str,
    chart: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    return {
        "id": id,
        "title": title,
        "category": category,
        "severity": severity,
        "explanation": explanation,
        "why_it_matters": why_it_matters,
        "suggested_action": suggested_action,
        "chart": chart,
    }


def _iqr_outlier_mask(series: pd.Series) -> pd.Series:
    """Boolean mask of IQR-based outliers for a numeric series."""
    s = series.dropna()
    if len(s) < 5:
        return pd.Series(False, index=series.index)
    q1, q3 = s.quantile(0.25), s.quantile(0.75)
    iqr = q3 - q1
    if iqr == 0:
        return pd.Series(False, index=series.index)
    lo, hi = q1 - 1.5 * iqr, q3 + 1.5 * iqr
    return (series < lo) | (series > hi)


def _detect_outliers(df: pd.DataFrame, groups: Dict[str, List[str]]) -> List[Dict[str, Any]]:
    results = []
    scored = []
    for col in groups["numeric"]:
        mask = _iqr_outlier_mask(df[col])
        count = int(mask.sum())
        total = int(df[col].notna().sum())
        if total == 0 or count == 0:
            continue
        pct = count / total * 100
        if pct < 1.0:
            continue
        scored.append((pct, col, count, total))

    scored.sort(reverse=True)
    for pct, col, count, total in scored[:3]:
        severity = "High" if pct > 15 else "Medium" if pct > 5 else "Low"
        chart = None
        try:
            fig = px.box(df, y=col, title=f"Outliers in {col}", color_discrete_sequence=["#f59e0b"])
            chart = {"id": f"det_box_{col}", "title": f"Outliers in {col}", "kind": "box",
                     "figure": _fig_to_json(fig)}
        except Exception:
            pass
        results.append(_card(
            id=f"outliers_{col}",
            title=f"Outliers detected in '{col}'",
            category="outliers",
            severity=severity,
            explanation=(
                f"{count} of {total} values ({pct:.1f}%) in '{col}' fall outside the "
                f"normal range (1.5×IQR beyond the 25th/75th percentiles)."
            ),
            why_it_matters=(
                "Outliers can skew averages, distort correlations, and mislead models or "
                "dashboards if left unaddressed."
            ),
            suggested_action=(
                "Inspect these records manually — decide whether they're data-entry errors "
                "to fix, or genuine extreme values worth keeping."
            ),
            chart=chart,
        ))
    return results


def _detect_correlations(df: pd.DataFrame, groups: Dict[str, List[str]]) -> List[Dict[str, Any]]:
    results = []
    numeric = groups["numeric"]
    if len(numeric) < 2:
        return results
    try:
        corr = df[numeric].corr(numeric_only=True)
    except Exception:
        return results

    pairs = []
    for i, a in enumerate(corr.columns):
        for b in corr.columns[i + 1:]:
            val = corr.loc[a, b]
            if pd.isna(val):
                continue
            if abs(val) >= 0.8:
                pairs.append((abs(val), val, a, b))
    pairs.sort(reverse=True)

    for abs_val, val, a, b in pairs[:3]:
        severity = "High" if abs_val > 0.95 else "Medium" if abs_val > 0.9 else "Low"
        direction = "positively" if val > 0 else "negatively"
        chart = None
        try:
            sample = df[[a, b]].dropna()
            if len(sample) > 5000:
                sample = sample.sample(5000, random_state=42)
            fig = px.scatter(sample, x=a, y=b, title=f"{a} vs {b}", opacity=0.7)
            chart = {"id": f"det_scatter_{a}_{b}", "title": f"{a} vs {b}", "kind": "scatter",
                     "figure": _fig_to_json(fig)}
        except Exception:
            pass
        results.append(_card(
            id=f"corr_{a}_{b}",
            title=f"'{a}' and '{b}' are strongly {direction} correlated",
            category="correlation",
            severity=severity,
            explanation=f"Correlation coefficient of {val:.2f} between '{a}' and '{b}'.",
            why_it_matters=(
                "Highly correlated variables carry duplicate information, which can inflate "
                "the importance of a signal or cause instability in downstream models."
            ),
            suggested_action=(
                "Consider keeping only one of the two variables for modeling, or combine them "
                "into a single derived feature."
            ),
            chart=chart,
        ))
    return results


def _detect_skew(df: pd.DataFrame, groups: Dict[str, List[str]]) -> List[Dict[str, Any]]:
    results = []
    scored = []
    for col in groups["numeric"]:
        s = df[col].dropna()
        if len(s) < 10 or s.nunique() < 3:
            continue
        try:
            skew = float(s.skew())
        except Exception:
            continue
        if not math.isfinite(skew) or abs(skew) < 1.0:
            continue
        scored.append((abs(skew), skew, col))

    scored.sort(reverse=True)
    for abs_skew, skew, col in scored[:3]:
        severity = "High" if abs_skew > 2 else "Medium"
        direction = "right (long tail of high values)" if skew > 0 else "left (long tail of low values)"
        chart = None
        try:
            fig = px.histogram(df, x=col, nbins=30, title=f"Distribution of {col}",
                               color_discrete_sequence=["#7c3aed"])
            chart = {"id": f"det_hist_{col}", "title": f"Distribution of {col}", "kind": "histogram",
                     "figure": _fig_to_json(fig)}
        except Exception:
            pass
        results.append(_card(
            id=f"skew_{col}",
            title=f"'{col}' is heavily skewed",
            category="skew",
            severity=severity,
            explanation=f"Skewness of {skew:.2f} — the distribution is skewed {direction}.",
            why_it_matters=(
                "Skewed distributions can make the mean misleading and violate assumptions of "
                "many statistical tests and linear models."
            ),
            suggested_action=(
                "Consider a log or square-root transform, or use median-based statistics "
                "instead of the mean when summarizing this column."
            ),
            chart=chart,
        ))
    return results


def _detect_missing_patterns(df: pd.DataFrame) -> List[Dict[str, Any]]:
    total = len(df)
    if total == 0:
        return []
    missing_pct = (df.isna().sum() / total * 100).sort_values(ascending=False)
    offenders = missing_pct[missing_pct > 5]
    if offenders.empty:
        return []

    worst = float(offenders.iloc[0])
    severity = "High" if worst > 50 else "Medium" if worst > 20 else "Low"
    top = offenders.head(10)
    chart = None
    try:
        chart_df = top.reset_index()
        chart_df.columns = ["column", "missing_pct"]
        fig = px.bar(chart_df, x="column", y="missing_pct", title="Missing values by column",
                     color_discrete_sequence=["#ef4444"])
        chart = {"id": "det_missing_bar", "title": "Missing values by column", "kind": "bar",
                 "figure": _fig_to_json(fig)}
    except Exception:
        pass

    cols_list = ", ".join(f"'{c}' ({v:.1f}%)" for c, v in offenders.head(5).items())
    return [_card(
        id="missing_patterns",
        title="Significant missing data detected",
        category="missing",
        severity=severity,
        explanation=f"{len(offenders)} column(s) have more than 5% missing values, including {cols_list}.",
        why_it_matters=(
            "Columns with heavy missingness can bias analysis and break downstream models "
            "unless handled deliberately."
        ),
        suggested_action=(
            "Decide per column whether to impute, drop the column, or drop affected rows — "
            "avoid silently ignoring the gaps."
        ),
        chart=chart,
    )]


def _detect_duplicates(df: pd.DataFrame) -> List[Dict[str, Any]]:
    total = len(df)
    if total == 0:
        return []
    dup_count = int(df.duplicated().sum())
    if dup_count == 0:
        return []
    pct = dup_count / total * 100
    severity = "High" if pct > 10 else "Medium" if pct > 2 else "Low"
    return [_card(
        id="duplicate_rows",
        title="Duplicate rows found",
        category="duplicates",
        severity=severity,
        explanation=f"{dup_count} of {total} rows ({pct:.1f}%) are exact duplicates of another row.",
        why_it_matters=(
            "Duplicate rows can silently double-count values in sums, averages, and charts, "
            "inflating metrics."
        ),
        suggested_action="Review and remove unintended duplicates before relying on aggregate metrics.",
        chart=None,
    )]


def _detect_rare_categories(df: pd.DataFrame, groups: Dict[str, List[str]]) -> List[Dict[str, Any]]:
    results = []
    scored = []
    total = len(df)
    if total == 0:
        return []
    for col in groups["categorical"]:
        vc = df[col].dropna().astype(str).value_counts()
        if vc.empty:
            continue
        rare = vc[vc / total < 0.01]
        if rare.empty or len(vc) < 3:
            continue
        scored.append((len(rare), col, vc, rare))

    scored.sort(key=lambda x: x[0], reverse=True)
    for rare_count, col, vc, rare in scored[:3]:
        pct_of_categories = rare_count / len(vc) * 100
        severity = "Medium" if pct_of_categories > 50 else "Low"
        chart = None
        try:
            counts = vc.head(15).reset_index()
            counts.columns = [col, "count"]
            fig = px.bar(counts, x=col, y="count", title=f"Category frequency: {col}",
                         color_discrete_sequence=["#0ea5e9"])
            chart = {"id": f"det_rare_{col}", "title": f"Category frequency: {col}", "kind": "bar",
                     "figure": _fig_to_json(fig)}
        except Exception:
            pass
        results.append(_card(
            id=f"rare_categories_{col}",
            title=f"Rare categories in '{col}'",
            category="rare_categories",
            severity=severity,
            explanation=(
                f"{rare_count} of {len(vc)} distinct values in '{col}' each make up less than "
                f"1% of rows."
            ),
            why_it_matters=(
                "Rare categories can be noise, typos, or genuinely important edge cases — "
                "either way they're easy to miss in a quick scan."
            ),
            suggested_action=(
                "Check whether rare values are legitimate, need grouping into an 'Other' "
                "bucket, or indicate inconsistent data entry."
            ),
            chart=chart,
        ))
    return results


def _detect_time_series_spikes(df: pd.DataFrame, groups: Dict[str, List[str]]) -> List[Dict[str, Any]]:
    if not groups["datetime"] or not groups["numeric"]:
        return []
    dt_col = groups["datetime"][0]
    num_col = groups["numeric"][0]
    try:
        tmp = df[[dt_col, num_col]].copy()
        tmp[dt_col] = pd.to_datetime(tmp[dt_col], errors="coerce")
        tmp = tmp.dropna(subset=[dt_col, num_col]).sort_values(dt_col)
        if len(tmp) < 10:
            return []
        series = tmp.set_index(dt_col)[num_col].resample("D").mean().dropna()
        if len(series) < 5:
            return []
        pct_change = series.pct_change().replace([np.inf, -np.inf], np.nan).dropna()
        if pct_change.empty:
            return []
        std = pct_change.std()
        if not std or math.isnan(std) or std == 0:
            return []
        z = (pct_change - pct_change.mean()) / std
        spikes = z[z.abs() > 3]
        if spikes.empty:
            return []
        worst_date = spikes.abs().idxmax()
        worst_z = float(z.loc[worst_date])
        worst_pct = float(pct_change.loc[worst_date] * 100)
        severity = "High" if abs(worst_z) > 5 else "Medium"
        direction = "spike" if worst_pct > 0 else "drop"

        chart = None
        try:
            fig = px.line(series.reset_index(), x=dt_col, y=num_col,
                          title=f"{num_col} over time", color_discrete_sequence=["#10b981"])
            chart = {"id": f"det_spike_{num_col}", "title": f"{num_col} over time", "kind": "line",
                     "figure": _fig_to_json(fig)}
        except Exception:
            pass

        return [_card(
            id=f"spike_{num_col}",
            title=f"Sudden {direction} in '{num_col}'",
            category="time_series",
            severity=severity,
            explanation=(
                f"On {worst_date.date().isoformat()}, '{num_col}' changed by {worst_pct:.1f}% "
                f"day-over-day — far outside its typical daily fluctuation."
            ),
            why_it_matters=(
                "Unexplained spikes or drops often signal data pipeline issues, one-off "
                "events, or genuinely important business moments worth investigating."
            ),
            suggested_action=(
                "Cross-check this date against known events (outages, promotions, holidays) "
                "to confirm whether it's expected."
            ),
            chart=chart,
        )]
    except Exception:
        return []


def _detect_constant_columns(df: pd.DataFrame) -> List[Dict[str, Any]]:
    constant_cols = [c for c in df.columns if df[c].nunique(dropna=True) <= 1]
    if not constant_cols:
        return []
    cols_list = ", ".join(f"'{c}'" for c in constant_cols[:10])
    return [_card(
        id="constant_columns",
        title="Constant-value column(s) detected",
        category="constant_columns",
        severity="High",
        explanation=f"{len(constant_cols)} column(s) contain only a single distinct value: {cols_list}.",
        why_it_matters=(
            "Constant columns carry no information — they add noise to models and dashboards "
            "without contributing any signal."
        ),
        suggested_action="Consider dropping these columns unless they're needed for reference/joins.",
        chart=None,
    )]


def _detect_suspicious_records(df: pd.DataFrame, groups: Dict[str, List[str]]) -> List[Dict[str, Any]]:
    numeric = groups["numeric"]
    if len(numeric) < 3 or len(df) == 0:
        return []
    outlier_flags = pd.DataFrame({col: _iqr_outlier_mask(df[col]) for col in numeric})
    flag_counts = outlier_flags.sum(axis=1)
    threshold = max(3, int(len(numeric) * 0.5))
    suspicious = flag_counts[flag_counts >= threshold]
    if suspicious.empty:
        return []
    count = len(suspicious)
    pct = count / len(df) * 100
    severity = "High" if pct > 5 else "Medium" if pct > 1 else "Low"
    sample_idx = suspicious.sort_values(ascending=False).head(5).index.tolist()
    return [_card(
        id="suspicious_records",
        title="Suspicious multi-column outlier records",
        category="suspicious_records",
        severity=severity,
        explanation=(
            f"{count} row(s) ({pct:.1f}% of the dataset) are simultaneous outliers across "
            f"{threshold}+ numeric columns at once — for example row index "
            f"{', '.join(str(i) for i in sample_idx[:3])}."
        ),
        why_it_matters=(
            "A single-column outlier can be natural variance, but a row that's extreme across "
            "many columns simultaneously is more likely a data error, fraud, or a genuinely "
            "unusual case worth a closer look."
        ),
        suggested_action="Pull up these specific rows in the Preview tab and verify them manually.",
        chart=None,
    )]


def analyze_dataset(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Run all detectors and return a severity-sorted, capped list of insight cards."""
    if df.empty:
        return []

    groups = _classify_columns(df)

    insights: List[Dict[str, Any]] = []
    insights += _detect_constant_columns(df)
    insights += _detect_duplicates(df)
    insights += _detect_missing_patterns(df)
    insights += _detect_outliers(df, groups)
    insights += _detect_skew(df, groups)
    insights += _detect_correlations(df, groups)
    insights += _detect_rare_categories(df, groups)
    insights += _detect_time_series_spikes(df, groups)
    insights += _detect_suspicious_records(df, groups)

    # JSON-safety pass (defensive — chart figures already sanitized by _fig_to_json)
    for card in insights:
        card["severity"] = card["severity"] if card["severity"] in _SEVERITY_ORDER else "Low"

    insights.sort(key=lambda c: _SEVERITY_ORDER.get(c["severity"], 3))
    return insights[:MAX_INSIGHTS]
