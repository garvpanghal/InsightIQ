"""Explain Chart — dynamic, data-grounded explanations for any generated chart.

Pure, stateless: DataFrame + chart metadata in, a JSON-safe explanation out.
Mirrors the style of `detective_service.py` / `health_score_service.py` /
`executive_summary_service.py` (no DB/IO side effects).

Every chart produced by `viz_service.auto_visualize` now carries a `columns`
metadata dict describing exactly which column(s) it was built from (see that
module's docstring). This service uses that metadata to re-derive the exact
data slice behind a chart and interpret it — it never explains what a bar or
pie chart *is*, only what the underlying data *shows*.

Design is modular by chart kind: one `_explain_<kind>` function per supported
kind, dispatched through `_EXPLAINERS`. Adding a new chart kind later means
adding one function and one registry entry — nothing else changes.

Reuses rather than re-implements:
  - `viz_service._apply_filters`               -> explain the same filtered slice the user sees
  - `profiler.profile_column`                  -> per-column min/max/mean/std/missingness
  - `detective_service._iqr_outlier_mask`       -> same outlier definition used everywhere else
"""
from __future__ import annotations

from typing import Any, Callable, Dict, List, Optional

import pandas as pd

from app.services import detective_service
from app.services.ai import build_context, run_ai
from app.services.viz_service import _apply_filters
from app.utils.profiler import profile_column

ExplainResult = Dict[str, Any]


# ---------------------------------------------------------------------------
# Shared helpers
# ---------------------------------------------------------------------------

def _numeric_profile(df: pd.DataFrame, col: str) -> Optional[Dict[str, Any]]:
    """Common numeric summary reused by every explainer that touches a measure column."""
    if col not in df.columns:
        return None
    s = df[col].dropna()
    if s.empty:
        return None
    prof = profile_column(df[col])
    mask = detective_service._iqr_outlier_mask(df[col])
    return {
        "col": col,
        "n": int(len(s)),
        "mean": float(s.mean()),
        "median": float(s.median()),
        "std": float(s.std()) if len(s) > 1 else 0.0,
        "min": prof["min"],
        "max": prof["max"],
        "skew": float(s.skew()) if len(s) >= 3 and s.nunique() > 2 else 0.0,
        "outlier_pct": float(mask.sum()) / len(s) * 100 if len(s) else 0.0,
        "missing_pct": prof["missing_pct"],
    }


def _confidence(n: int, missing_pct: float) -> tuple[str, str]:
    """Confidence level derived from sample size + missingness of the columns actually used."""
    if n >= 200 and missing_pct < 5:
        return "High", f"Based on {n:,} records with minimal missing data ({missing_pct:.1f}%)."
    if n >= 50 and missing_pct < 20:
        return "Medium", f"Based on {n:,} records with moderate missing data ({missing_pct:.1f}%)."
    reason = f"Based on only {n:,} record(s)"
    reason += f" with substantial missing data ({missing_pct:.1f}%)." if missing_pct >= 20 else "."
    return "Low", reason + " Treat conclusions with caution."


def _empty_result(reason: str = "No data is available to explain for this chart.") -> ExplainResult:
    return {
        "overview": reason,
        "key_findings": [],
        "business_interpretation": "",
        "potential_risks": [],
        "recommendations": [],
        "confidence": "Low",
        "confidence_reason": "No records were available to analyze.",
    }


# ---------------------------------------------------------------------------
# Per-kind explainers
# ---------------------------------------------------------------------------

def _explain_histogram(df: pd.DataFrame, columns: Dict[str, Any]) -> ExplainResult:
    col = columns.get("x")
    p = _numeric_profile(df, col) if col else None
    if not p:
        return _empty_result()

    overview = (
        f"This histogram shows how '{col}' is distributed across {p['n']:,} records, "
        f"ranging from {p['min']:.2f} to {p['max']:.2f}."
    )
    key_findings = [
        f"Most values cluster around {p['mean']:.2f}, with a median of {p['median']:.2f} "
        f"and a typical spread of ±{p['std']:.2f}.",
    ]
    risks: List[str] = []
    if abs(p["skew"]) > 1:
        direction = "high" if p["skew"] > 0 else "low"
        key_findings.append(
            f"The distribution is skewed toward {direction} values (skew={p['skew']:.2f}), meaning the "
            f"average is pulled away from what's typical for most records."
        )
        risks.append(f"Because '{col}' is skewed, the mean may overstate what a 'typical' record looks like.")
    if p["outlier_pct"] > 1:
        key_findings.append(
            f"{p['outlier_pct']:.1f}% of values fall outside the normal range, indicating a meaningful "
            f"number of extreme records."
        )
        risks.append(f"Outliers in '{col}' can distort averages and any model trained on this field.")
    if p["missing_pct"] > 5:
        risks.append(f"{p['missing_pct']:.1f}% of '{col}' values are missing, which may bias this distribution.")

    business_interpretation = (
        f"'{col}' behaves like a {'right-skewed' if p['skew'] > 1 else 'left-skewed' if p['skew'] < -1 else 'roughly symmetric'} "
        f"metric — {'a small number of unusually large values pull the average up' if p['skew'] > 1 else 'a small number of unusually small values pull the average down' if p['skew'] < -1 else 'the average is a reasonably fair summary of this field'}."
    )
    recommendations = []
    if abs(p["skew"]) > 1:
        recommendations.append(f"Consider using the median instead of the mean when summarizing '{col}'.")
    if p["outlier_pct"] > 1:
        recommendations.append(f"Review the extreme values in '{col}' to confirm they're genuine.")
    if not recommendations:
        recommendations.append(f"'{col}' looks well-behaved — safe to summarize with standard averages.")

    conf, conf_reason = _confidence(p["n"], p["missing_pct"])
    return {
        "overview": overview, "key_findings": key_findings, "business_interpretation": business_interpretation,
        "potential_risks": risks, "recommendations": recommendations,
        "confidence": conf, "confidence_reason": conf_reason,
    }


def _explain_bar(df: pd.DataFrame, columns: Dict[str, Any]) -> ExplainResult:
    col = columns.get("x")
    if not col or col not in df.columns:
        return _empty_result()
    s = df[col].dropna().astype(str)
    if s.empty:
        return _empty_result()
    vc = s.value_counts()
    total = len(s)
    top_name, top_count = vc.index[0], int(vc.iloc[0])
    top_share = top_count / total * 100
    avg_share = 100 / len(vc)

    overview = f"This chart ranks the values of '{col}' by frequency across {total:,} records."
    key_findings = [
        f"'{top_name}' is the most common value, appearing {top_count:,} times ({top_share:.0f}% of records)."
    ]
    if len(vc) > 1:
        bottom_name, bottom_count = vc.index[-1], int(vc.iloc[-1])
        key_findings.append(
            f"'{bottom_name}' is the least common shown, with only {bottom_count:,} occurrence(s)."
        )
    risks = []
    business_interpretation = (
        f"'{top_name}' dominates this field." if top_share > avg_share * 2 else
        f"No single value dominates '{col}' — the top category only modestly exceeds an even split."
    )
    if top_share > 60:
        risks.append(f"Heavy concentration in '{top_name}' means insights here may not generalize to other values.")
    recommendations = [
        f"Investigate why '{top_name}' dominates — it likely drives most outcomes tied to '{col}'."
        if top_share > avg_share * 2 else
        f"Consider grouping the smallest categories in '{col}' together if you have many low-frequency values."
    ]
    missing_pct = round(df[col].isna().mean() * 100, 2)
    conf, conf_reason = _confidence(total, missing_pct)
    return {
        "overview": overview, "key_findings": key_findings, "business_interpretation": business_interpretation,
        "potential_risks": risks, "recommendations": recommendations,
        "confidence": conf, "confidence_reason": conf_reason,
    }


def _explain_pie(df: pd.DataFrame, columns: Dict[str, Any]) -> ExplainResult:
    col = columns.get("names")
    if not col or col not in df.columns:
        return _empty_result()
    s = df[col].dropna().astype(str)
    if s.empty:
        return _empty_result()
    vc = s.value_counts(normalize=True) * 100
    total = len(s)
    top_name, top_pct = vc.index[0], vc.iloc[0]

    overview = f"This chart shows how {total:,} records split across the categories of '{col}'."
    key_findings = [f"'{top_name}' contributes the largest share, at {top_pct:.0f}% of all records."]
    if len(vc) > 1:
        smallest_name, smallest_pct = vc.index[-1], vc.iloc[-1]
        key_findings.append(f"'{smallest_name}' is the smallest slice, at just {smallest_pct:.1f}%.")

    risks = []
    if top_pct > 60:
        business_interpretation = f"'{top_name}' represents a majority of the data — this segment effectively defines the overall picture."
        risks.append(f"With '{top_name}' this dominant, metrics for the whole dataset will mostly reflect this one group.")
    elif top_pct < 100 / len(vc) * 1.5:
        business_interpretation = f"Contribution is fairly evenly spread across the categories of '{col}', with no single group dominating."
    else:
        business_interpretation = f"'{top_name}' leads but does not dominate — the remaining categories still contribute meaningfully."

    recommendations = [
        f"Segment further analysis by '{col}' — the categories behave differently enough to warrant separate treatment."
        if top_pct < 70 else
        f"Any strategy focused on '{col}' should prioritize '{top_name}' given its outsized share."
    ]
    missing_pct = round(df[col].isna().mean() * 100, 2)
    conf, conf_reason = _confidence(total, missing_pct)
    return {
        "overview": overview, "key_findings": key_findings, "business_interpretation": business_interpretation,
        "potential_risks": risks, "recommendations": recommendations,
        "confidence": conf, "confidence_reason": conf_reason,
    }


def _explain_scatter(df: pd.DataFrame, columns: Dict[str, Any]) -> ExplainResult:
    x_col, y_col, color_col = columns.get("x"), columns.get("y"), columns.get("color")
    if not (x_col and y_col) or x_col not in df.columns or y_col not in df.columns:
        return _empty_result()
    pair = df[[x_col, y_col]].dropna()
    if len(pair) < 5:
        return _empty_result()
    corr = float(pair[x_col].corr(pair[y_col]))

    abs_corr = abs(corr)
    if abs_corr >= 0.8:
        strength = "very strong"
    elif abs_corr >= 0.5:
        strength = "moderate"
    elif abs_corr >= 0.2:
        strength = "weak"
    else:
        strength = "negligible"
    direction = "positive" if corr > 0 else "negative"

    overview = f"This scatter plot examines the relationship between '{x_col}' and '{y_col}' across {len(pair):,} records."
    key_findings = [f"There is a {strength} {direction} correlation (r = {corr:.2f}) between '{x_col}' and '{y_col}'."]
    if color_col and color_col in df.columns:
        try:
            group_means = df.groupby(color_col)[y_col].mean().sort_values(ascending=False)
            if len(group_means) > 1:
                key_findings.append(
                    f"'{group_means.index[0]}' ({color_col}) has the highest average {y_col} "
                    f"({group_means.iloc[0]:.2f}), while '{group_means.index[-1]}' has the lowest "
                    f"({group_means.iloc[-1]:.2f})."
                )
        except Exception:
            pass

    if abs_corr >= 0.5:
        business_interpretation = (
            f"Changes in '{x_col}' tend to move {'in the same direction as' if corr > 0 else 'opposite to'} "
            f"'{y_col}' — {'increasing' if corr > 0 else 'decreasing'} one is associated with "
            f"{'increasing' if corr > 0 else 'decreasing'} the other."
        )
    else:
        business_interpretation = f"'{x_col}' and '{y_col}' don't move together in any strong, consistent way based on this data."

    risks = []
    if abs_corr >= 0.9:
        risks.append(f"'{x_col}' and '{y_col}' are so closely related they may be capturing the same underlying signal.")
    recommendations = [
        f"'{x_col}' could serve as a leading indicator for '{y_col}' given their relationship."
        if abs_corr >= 0.5 else
        f"Don't rely on '{x_col}' alone to predict '{y_col}' — the relationship is too weak on its own."
    ]
    conf, conf_reason = _confidence(len(pair), round((1 - len(pair) / max(1, len(df))) * 100, 2))
    return {
        "overview": overview, "key_findings": key_findings, "business_interpretation": business_interpretation,
        "potential_risks": risks, "recommendations": recommendations,
        "confidence": conf, "confidence_reason": conf_reason,
    }


def _explain_line(df: pd.DataFrame, columns: Dict[str, Any]) -> ExplainResult:
    x_col, y_col = columns.get("x"), columns.get("y")
    if not (x_col and y_col) or x_col not in df.columns or y_col not in df.columns:
        return _empty_result()
    try:
        tmp = df[[x_col, y_col]].copy()
        tmp[x_col] = pd.to_datetime(tmp[x_col], errors="coerce")
        tmp = tmp.dropna().sort_values(x_col)
        if len(tmp) < 5:
            return _empty_result()
        series = tmp.set_index(x_col)[y_col].resample("D").mean().dropna()
        if len(series) < 3:
            series = tmp.set_index(x_col)[y_col]
    except Exception:
        return _empty_result()

    n = len(series)
    first_half = series.iloc[: n // 2].mean()
    second_half = series.iloc[n // 2 :].mean()
    change_pct = ((second_half - first_half) / abs(first_half) * 100) if first_half else 0.0
    best_point = series.idxmax()
    worst_point = series.idxmin()

    overview = f"This chart tracks '{y_col}' over time across {n:,} time points."
    key_findings = [
        f"The peak value occurred around {best_point.date().isoformat() if hasattr(best_point, 'date') else best_point}, "
        f"reaching {series.max():.2f}.",
        f"The lowest point occurred around {worst_point.date().isoformat() if hasattr(worst_point, 'date') else worst_point}, "
        f"at {series.min():.2f}.",
    ]
    if abs(change_pct) > 10:
        direction = "risen" if change_pct > 0 else "fallen"
        key_findings.append(f"'{y_col}' has {direction} by {abs(change_pct):.0f}% from the first half to the second half of this period.")
        business_interpretation = f"'{y_col}' shows a clear {'upward' if change_pct > 0 else 'downward'} trend over time rather than staying flat."
    else:
        business_interpretation = f"'{y_col}' has stayed relatively stable over time, without a strong upward or downward trend."

    pct_changes = series.pct_change().dropna()
    risks = []
    if not pct_changes.empty:
        std = pct_changes.std()
        if std and not pd.isna(std) and std > 0:
            spikes = pct_changes[(pct_changes - pct_changes.mean()).abs() > 3 * std]
            if not spikes.empty:
                risks.append(
                    f"There are {len(spikes)} sudden jump(s) in '{y_col}' well outside normal day-to-day movement, "
                    f"which may indicate one-off events or data issues rather than genuine trend changes."
                )

    recommendations = [
        f"Capitalize on the {'upward' if change_pct > 0 else 'downward'} momentum in '{y_col}' with proactive planning."
        if abs(change_pct) > 10 else
        f"Since '{y_col}' is stable, use recent history as a reasonable baseline for forecasting."
    ]
    conf, conf_reason = _confidence(n, 0.0)
    return {
        "overview": overview, "key_findings": key_findings, "business_interpretation": business_interpretation,
        "potential_risks": risks, "recommendations": recommendations,
        "confidence": conf, "confidence_reason": conf_reason,
    }


def _explain_box(df: pd.DataFrame, columns: Dict[str, Any]) -> ExplainResult:
    cat_col, num_col = columns.get("x"), columns.get("y")
    if not (cat_col and num_col) or cat_col not in df.columns or num_col not in df.columns:
        return _empty_result()
    tmp = df[[cat_col, num_col]].dropna()
    if tmp.empty:
        return _empty_result()
    grouped = tmp.groupby(cat_col)[num_col]
    medians = grouped.median().sort_values(ascending=False)
    if medians.empty:
        return _empty_result()
    spreads = grouped.apply(lambda s: float(s.quantile(0.75) - s.quantile(0.25))).sort_values(ascending=False)
    overall = _numeric_profile(tmp, num_col)

    overview = f"This chart compares the distribution of '{num_col}' across each value of '{cat_col}'."
    key_findings = [
        f"'{medians.index[0]}' has the highest typical {num_col} (median {medians.iloc[0]:.2f})."
    ]
    if len(medians) > 1:
        key_findings.append(
            f"'{medians.index[-1]}' has the lowest typical {num_col} (median {medians.iloc[-1]:.2f})."
        )
    if len(spreads) > 1 and spreads.iloc[0] > 0:
        key_findings.append(
            f"'{spreads.index[0]}' shows the widest spread in {num_col}, meaning it's the least consistent group."
        )

    business_interpretation = (
        f"'{cat_col}' meaningfully affects '{num_col}' — typical values differ noticeably between groups, "
        f"so treating '{cat_col}' as one homogeneous population would be misleading."
    )
    risks = []
    if overall and overall["outlier_pct"] > 1:
        risks.append(
            f"{overall['outlier_pct']:.1f}% of '{num_col}' values are outliers overall, some of which may be "
            f"specific to particular '{cat_col}' groups rather than the dataset as a whole."
        )
    recommendations = [
        f"Analyze '{medians.index[0]}' and '{medians.index[-1]}' separately — they represent the extremes of this comparison."
    ]
    conf, conf_reason = _confidence(len(tmp), round(df[num_col].isna().mean() * 100, 2))
    return {
        "overview": overview, "key_findings": key_findings, "business_interpretation": business_interpretation,
        "potential_risks": risks, "recommendations": recommendations,
        "confidence": conf, "confidence_reason": conf_reason,
    }


def _explain_heatmap(df: pd.DataFrame, columns: Dict[str, Any]) -> ExplainResult:
    cols = [c for c in columns.get("columns", []) if c in df.columns]
    if len(cols) < 2:
        return _empty_result()
    corr = df[cols].corr(numeric_only=True)
    pairs = []
    for i, a in enumerate(corr.columns):
        for b in corr.columns[i + 1:]:
            val = corr.loc[a, b]
            if pd.notna(val):
                pairs.append((val, a, b))
    if not pairs:
        return _empty_result()

    strongest_positive = max(pairs, key=lambda p: p[0])
    strongest_negative = min(pairs, key=lambda p: p[0])

    overview = f"This heatmap shows how {len(cols)} numeric fields relate to one another across the dataset."
    key_findings = []
    if strongest_positive[0] > 0.3:
        key_findings.append(
            f"'{strongest_positive[1]}' and '{strongest_positive[2]}' have the strongest positive relationship "
            f"(r = {strongest_positive[0]:.2f}) — they tend to rise and fall together."
        )
    if strongest_negative[0] < -0.3:
        key_findings.append(
            f"'{strongest_negative[1]}' and '{strongest_negative[2]}' have the strongest negative relationship "
            f"(r = {strongest_negative[0]:.2f}) — as one rises, the other tends to fall."
        )
    if not key_findings:
        key_findings.append("No strong relationships (positive or negative) stand out between these fields.")

    business_interpretation = (
        "Some fields carry overlapping or opposing information, which matters when deciding what to measure "
        "or model." if (abs(strongest_positive[0]) > 0.5 or abs(strongest_negative[0]) > 0.5) else
        "These fields appear largely independent of one another."
    )
    risks = []
    if strongest_positive[0] > 0.9:
        risks.append(
            f"'{strongest_positive[1]}' and '{strongest_positive[2]}' are almost redundant — using both in a "
            f"model may cause instability without adding real information."
        )
    has_strong_relationship = strongest_positive[0] > 0.3 or strongest_negative[0] < -0.3
    if has_strong_relationship:
        proxy_col = strongest_positive[1] if strongest_positive[0] >= abs(strongest_negative[0]) else strongest_negative[1]
        recommendations = [
            f"Use '{proxy_col}' as a proxy for its correlated field(s) to simplify analysis, since they carry overlapping information."
        ]
    else:
        recommendations = ["These fields can be analyzed independently — no redundancy or strong relationship requires special handling."]
    conf, conf_reason = _confidence(len(df), 0.0)
    return {
        "overview": overview, "key_findings": key_findings, "business_interpretation": business_interpretation,
        "potential_risks": risks, "recommendations": recommendations,
        "confidence": conf, "confidence_reason": conf_reason,
    }


_EXPLAINERS: Dict[str, Callable[[pd.DataFrame, Dict[str, Any]], ExplainResult]] = {
    "histogram": _explain_histogram,
    "bar": _explain_bar,
    "pie": _explain_pie,
    "scatter": _explain_scatter,
    "line": _explain_line,
    "box": _explain_box,
    "heatmap": _explain_heatmap,
}


# ---------------------------------------------------------------------------
# ---------------------------------------------------------------------------
# ---------------------------------------------------------------------------
# AI analyst layer (Ticket: improve chart explanations) - the deterministic
# facts above stay the source of truth; AI refines the interpretation prose.
# Shares the engine / prompt / context stack with every other AI feature.
# ---------------------------------------------------------------------------

_CHART_FEATURE_INSTRUCTIONS = (
    "You are an AI analyst explaining one specific visualization. The context holds the "
    "dataset analytics and the deterministic findings for the selected chart "
    "('chart_explain_findings'). Write like a senior data analyst presenting to a business "
    "audience: interpret the numbers, call out what matters, and say what to do about it."
)

_CHART_RESPONSE_INSTRUCTIONS = (
    "Respond with ONLY a JSON object with exactly these keys:\n"
    "- \"overview\": a string - a short plain-language framing of what the chart shows.\n"
    "- \"key_findings\": an array of strings - the notable trends, patterns, and anomalies, "
    "each as one concrete, data-grounded bullet.\n"
    "- \"business_interpretation\": a string - WHY this visualization matters to the business "
    "and what it changes for decision-making.\n"
    "- \"potential_risks\": an array of strings - caveats, outliers, or traps the reader "
    "should not miss.\n"
    "- \"recommendations\": an array of strings - concrete, actionable takeaways.\n"
    "Rules: never invent numbers or facts not present in the context; never describe what a "
    "chart IS generically - interpret what the data SHOWS; write like a senior consultant, "
    "not an AI assistant."
)


def _enhance_with_ai(
    df: pd.DataFrame,
    filters: Optional[Dict[str, Any]],
    kind: str,
    columns: Dict[str, Any],
    deterministic: ExplainResult,
    analysis: Optional[Dict[str, Any]] = None,
) -> ExplainResult:
    """Ask the shared AI engine to deepen the chart explanation's interpretation.

    Every field falls back to the deterministic value if the AI omitted or
    malformed it; ``confidence`` / ``confidence_reason`` always stay
    deterministic (they are data-grounded, not AI-generated).
    """
    context = build_context(
        df,
        filters=filters,
        stats=analysis["stats"] if analysis else None,
        profiles=analysis["profiles"] if analysis else None,
        groups=analysis["groups"] if analysis else None,
        insights=analysis["insights"] if analysis else None,
        health=analysis["health"] if analysis else None,
        selected_chart={"kind": kind, "columns": columns or {}},
    )
    context["chart_explain_findings"] = deterministic

    result = run_ai(
        "explain_chart",
        context,
        instructions=_CHART_FEATURE_INSTRUCTIONS,
        response_instructions=_CHART_RESPONSE_INSTRUCTIONS,
        temperature=0.4,
    )
    if not result.success or not isinstance(result.data, dict):
        return deterministic

    merged: ExplainResult = dict(deterministic)
    for field in ("overview", "business_interpretation"):
        val = result.data.get(field)
        if isinstance(val, str) and val.strip():
            merged[field] = val.strip()
    for field in ("key_findings", "potential_risks", "recommendations"):
        val = result.data.get(field)
        if isinstance(val, list) and val and all(isinstance(v, str) and v.strip() for v in val):
            merged[field] = [v.strip() for v in val]
    return merged


def explain_chart(
    df: pd.DataFrame,
    kind: str,
    columns: Dict[str, Any],
    filters: Optional[Dict[str, Any]] = None,
    *,
    analysis: Optional[Dict[str, Any]] = None,
    use_ai: bool = True,
) -> ExplainResult:
    """Generate a data-grounded explanation for one chart.

    `kind` and `columns` come from the chart's own spec (see
    `viz_service.auto_visualize`), so this always explains the exact same
    data the chart renders — including the current filter selection.

    ``analysis`` (an ``analysis_bundle``) may be supplied to reuse already-
    computed deterministic analysis. ``use_ai`` (default true) enriches the
    explanation with an AI analyst layer; the deterministic result is always
    returned if AI is unavailable or fails.
    """
    if analysis is not None:
        df = analysis["df"]
        if analysis["stats"] is None:
            return _empty_result("No records match the current filters — clear filters to explain this chart.")
    else:
        df = _apply_filters(df, filters)
        if df.empty:
            return _empty_result("No records match the current filters — clear filters to explain this chart.")
    explainer = _EXPLAINERS.get(kind)
    if not explainer:
        return _empty_result(f"Explanations for '{kind}' charts aren't supported yet.")
    deterministic = explainer(df, columns or {})
    if not use_ai:
        return deterministic
    return _enhance_with_ai(df, filters, kind, columns, deterministic, analysis)
