"""AI Recommendations Engine — actionable, business-framed suggestions derived
from a dataset.

Pure, stateless: DataFrame in, a JSON-safe list of recommendations out.
Mirrors the style of `detective_service.py` / `health_score_service.py` /
`executive_summary_service.py` (no DB/IO side effects).

This module deliberately does NOT re-implement analysis. It composes
recommendations from what other services already compute:
  - `viz_service.auto_visualize`                -> reused verbatim so each
                                                     recommendation's evidence
                                                     can point at a real chart
                                                     id the frontend already has
  - `viz_service._apply_filters` / `_classify_columns`
  - `column_roles.find_measure_column` / `find_dimension_column`
    / `find_segment_column`                      -> shared column-role
                                                     inference (same heuristics
                                                     every feature uses)
  - `detective_service.analyze_dataset`          -> feeds Risk Alerts and part
                                                     of Data Quality directly,
                                                     including its embedded charts
  - `health_score_service.compute_health_score`  -> its `top_factors` feed the
                                                     rest of Data Quality

Design is modular by recommendation type: each type is a small `_build_*`
function registered in `_BUILDERS`. A type only produces a recommendation
when its precondition is actually met by the data — nothing is generated
generically. Adding a new type later means adding one function + one
registry entry.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional

import pandas as pd

from app.services import detective_service, health_score_service
from app.services.ai import build_context, run_ai
from app.services.column_roles import (
    find_dimension_column,
    find_measure_column,
    find_segment_column,
)
from app.services.viz_service import _apply_filters, _classify_columns, auto_visualize

MAX_RECOMMENDATIONS = 15

_PRIORITY_ORDER = {"Critical": 0, "High": 1, "Medium": 2, "Low": 3}

_INVENTORY_KEYWORDS = ["stock", "inventory", "units", "quantity", "qty"]
_REGION_KEYWORDS = ["region", "country", "state", "province", "city", "location"]
_PRODUCT_KEYWORDS = ["product", "sku", "item"]
_PROFIT_KEYWORDS = ["profit", "margin"]


# ---------------------------------------------------------------------------
# Shared helpers
# ---------------------------------------------------------------------------

def _find_column_by_keywords(cols: List[str], keywords: List[str]) -> Optional[str]:
    for c in cols:
        if any(k in c.lower() for k in keywords):
            return c
    return None


def _confidence(n: int, missing_pct: float) -> int:
    """0-100 confidence score from sample size + missingness of the involved columns."""
    score = 100
    if n < 30:
        score -= 40
    elif n < 100:
        score -= 20
    elif n < 300:
        score -= 8
    score -= min(40, missing_pct * 1.5)
    return max(10, min(99, round(score)))


def _find_chart_for_column(charts: List[dict], col: str, roles=("x", "names")) -> Optional[str]:
    for c in charts:
        cols = c.get("columns") or {}
        if any(cols.get(r) == col for r in roles):
            return c["id"]
    return None


def _find_chart_for_pair(charts: List[dict], col_a: str, col_b: str) -> Optional[str]:
    for c in charts:
        cols = c.get("columns") or {}
        if {cols.get("x"), cols.get("y")} == {col_a, col_b}:
            return c["id"]
    return None


def _rec(
    id: str, title: str, summary: str, explanation: str, why_generated: str,
    expected_impact: str, confidence: int, priority: str, category: str, section: str,
    next_action: str, related_chart_id: Optional[str] = None,
    metrics: Optional[List[Dict[str, str]]] = None, columns: Optional[List[str]] = None,
) -> Dict[str, Any]:
    return {
        "id": id, "title": title, "summary": summary, "explanation": explanation,
        "why_generated": why_generated, "expected_impact": expected_impact,
        "confidence": confidence, "priority": priority, "category": category, "section": section,
        "next_action": next_action,
        "evidence": {
            "related_chart_id": related_chart_id,
            "metrics": metrics or [],
            "columns": columns or [],
        },
    }


# ---------------------------------------------------------------------------
# Recommendation builders — each returns 0+ recommendations, only if supported.
# ---------------------------------------------------------------------------

def _build_revenue_optimization(ctx: dict) -> List[dict]:
    df, measure, dimension, charts = ctx["df"], ctx["measure"], ctx["dimension"], ctx["charts"]
    if not (measure and dimension):
        return []
    try:
        grouped = df.groupby(dimension)[measure].sum(numeric_only=True).sort_values(ascending=False)
    except Exception:
        return []
    total = grouped.sum()
    if len(grouped) < 2 or not total:
        return []

    out = []
    top_name, top_val = grouped.index[0], grouped.iloc[0]
    top_share = top_val / total * 100
    n = int(df[[dimension, measure]].dropna().shape[0])
    conf = _confidence(n, round(df[measure].isna().mean() * 100, 2))

    if top_share >= 35:
        out.append(_rec(
            id=f"revenue_opt_{dimension}",
            title=f"Double Down on '{top_name}' to Grow {measure}",
            summary=f"'{top_name}' already drives {top_share:.0f}% of total {measure}.",
            explanation=(
                f"Across {n:,} records, {dimension} '{top_name}' contributes {top_val:,.0f} of "
                f"{total:,.0f} total {measure} ({top_share:.0f}%) — the single largest driver in the dataset."
            ),
            why_generated=f"'{top_name}' contributes a disproportionately large share ({top_share:.0f}%) of total {measure}.",
            expected_impact=f"Incremental investment in '{top_name}' likely yields the highest return per unit of effort, given its existing scale.",
            confidence=conf, priority="High" if top_share > 55 else "Medium",
            category="revenue_optimization", section="sales",
            next_action=f"Review what's driving '{top_name}' performance and evaluate whether to allocate more budget or inventory toward it.",
            related_chart_id=_find_chart_for_column(charts, dimension, roles=("x",)),
            metrics=[
                {"label": f"Top {dimension} share", "value": f"{top_share:.0f}%"},
                {"label": f"Total {measure}", "value": f"{total:,.0f}"},
            ],
            columns=[dimension, measure],
        ))

    avg_share = 100 / len(grouped)
    bottom_name, bottom_val = grouped.index[-1], grouped.iloc[-1]
    bottom_share = bottom_val / total * 100
    if bottom_share < avg_share * 0.4 and bottom_name != top_name:
        out.append(_rec(
            id=f"revenue_opt_weak_{dimension}",
            title=f"Investigate Underperformance in '{bottom_name}'",
            summary=f"'{bottom_name}' contributes only {bottom_share:.1f}% of total {measure}.",
            explanation=(
                f"'{bottom_name}' generates {bottom_val:,.0f} of {measure}, well below the "
                f"{avg_share:.0f}% share an evenly-performing {dimension} would hold."
            ),
            why_generated=f"'{bottom_name}' significantly underperforms the average {dimension} contribution.",
            expected_impact=f"Closing even part of this gap could meaningfully lift total {measure}.",
            confidence=conf, priority="Medium",
            category="revenue_optimization", section="sales",
            next_action=f"Assess whether '{bottom_name}' is under-resourced, mispriced, or facing demand issues.",
            related_chart_id=_find_chart_for_column(charts, dimension, roles=("x",)),
            metrics=[{"label": f"'{bottom_name}' share", "value": f"{bottom_share:.1f}%"}],
            columns=[dimension, measure],
        ))
    return out


def _build_profit_improvement(ctx: dict) -> List[dict]:
    df, groups, dimension, charts = ctx["df"], ctx["groups"], ctx["dimension"], ctx["charts"]
    profit_col = _find_column_by_keywords(groups["numeric"], _PROFIT_KEYWORDS)
    if not (profit_col and dimension):
        return []
    try:
        grouped = df.groupby(dimension)[profit_col].mean(numeric_only=True).sort_values()
    except Exception:
        return []
    if len(grouped) < 2:
        return []

    worst_name, worst_val = grouped.index[0], grouped.iloc[0]
    best_name, best_val = grouped.index[-1], grouped.iloc[-1]
    if worst_val >= best_val * 0.7 and worst_val >= 0:
        return []  # not a meaningful gap

    n = int(df[[dimension, profit_col]].dropna().shape[0])
    conf = _confidence(n, round(df[profit_col].isna().mean() * 100, 2))
    priority = "Critical" if worst_val < 0 else "High"
    return [_rec(
        id=f"profit_improve_{dimension}",
        title=f"{'Address Negative' if worst_val < 0 else 'Improve Low'} Profitability in '{worst_name}'",
        summary=f"'{worst_name}' averages {worst_val:,.2f} {profit_col}, vs {best_val:,.2f} for '{best_name}'.",
        explanation=(
            f"Average '{profit_col}' for {dimension} '{worst_name}' is {worst_val:,.2f}, "
            f"{'a net loss' if worst_val < 0 else 'well below'} the best-performing group "
            f"'{best_name}' at {best_val:,.2f}."
        ),
        why_generated=f"A wide profitability gap exists between {dimension} groups for '{profit_col}'.",
        expected_impact=f"{'Eliminating losses' if worst_val < 0 else 'Raising'} '{worst_name}' toward the dataset average would directly improve overall profitability.",
        confidence=conf, priority=priority,
        category="profit_improvement", section="business_growth",
        next_action=f"Review pricing, cost structure, or discounting practices specific to '{worst_name}'.",
        related_chart_id=_find_chart_for_column(charts, dimension, roles=("x",)),
        metrics=[
            {"label": f"'{worst_name}' avg {profit_col}", "value": f"{worst_val:,.2f}"},
            {"label": f"'{best_name}' avg {profit_col}", "value": f"{best_val:,.2f}"},
        ],
        columns=[dimension, profit_col],
    )]


def _build_inventory(ctx: dict) -> List[dict]:
    df, groups, dimension, charts = ctx["df"], ctx["groups"], ctx["dimension"], ctx["charts"]
    inv_col = _find_column_by_keywords(groups["numeric"], _INVENTORY_KEYWORDS)
    if not (inv_col and dimension):
        return []
    try:
        grouped = df.groupby(dimension)[inv_col].sum(numeric_only=True).sort_values()
    except Exception:
        return []
    if len(grouped) < 2 or grouped.sum() == 0:
        return []

    low_name, low_val = grouped.index[0], grouped.iloc[0]
    avg = grouped.mean()
    if low_val >= avg * 0.5:
        return []

    n = int(df[[dimension, inv_col]].dropna().shape[0])
    conf = _confidence(n, round(df[inv_col].isna().mean() * 100, 2))
    return [_rec(
        id=f"inventory_low_{dimension}",
        title=f"Potential Stock Risk for '{low_name}'",
        summary=f"'{low_name}' holds {low_val:,.0f} {inv_col}, well below the group average of {avg:,.0f}.",
        explanation=(
            f"'{low_name}' has {low_val:,.0f} total {inv_col}, less than half the average across "
            f"{dimension} groups ({avg:,.0f}), suggesting a possible stock shortfall."
        ),
        why_generated=f"'{low_name}' has disproportionately low {inv_col} relative to peer {dimension} groups.",
        expected_impact="Preventing stockouts avoids lost sales and protects customer satisfaction for this group.",
        confidence=conf, priority="High" if low_val < avg * 0.25 else "Medium",
        category="inventory", section="operations",
        next_action=f"Confirm demand for '{low_name}' and consider replenishing stock ahead of anticipated need.",
        related_chart_id=_find_chart_for_column(charts, dimension, roles=("x",)),
        metrics=[
            {"label": f"'{low_name}' {inv_col}", "value": f"{low_val:,.0f}"},
            {"label": "Group average", "value": f"{avg:,.0f}"},
        ],
        columns=[dimension, inv_col],
    )]


def _build_customer_segmentation(ctx: dict) -> List[dict]:
    df, segment, charts = ctx["df"], ctx["segment"], ctx["charts"]
    if not segment:
        return []
    vc = df[segment].dropna().astype(str).value_counts(normalize=True) * 100
    if vc.empty or len(vc) < 2:
        return []

    top_name, top_pct = vc.index[0], vc.iloc[0]
    n = int(df[segment].notna().sum())
    conf = _confidence(n, round(df[segment].isna().mean() * 100, 2))
    return [_rec(
        id=f"customer_seg_{segment}",
        title=f"Tailor Strategy Around '{top_name}' Customers",
        summary=f"'{top_name}' is the largest segment, at {top_pct:.0f}% of all records.",
        explanation=(
            f"'{top_name}' represents {top_pct:.0f}% of {n:,} customer records in '{segment}', making it "
            f"the group most decisions should be validated against."
        ),
        why_generated=f"'{segment}' shows a clear dominant group worth targeting specifically.",
        expected_impact="Segment-specific offers or messaging typically outperform one-size-fits-all approaches.",
        confidence=conf, priority="Medium",
        category="customer_segmentation", section="customer",
        next_action=f"Design a segment-specific campaign or product experience for '{top_name}'.",
        related_chart_id=_find_chart_for_column(charts, segment, roles=("x", "names")),
        metrics=[{"label": f"'{top_name}' share", "value": f"{top_pct:.0f}%"}],
        columns=[segment],
    )]


def _build_regional_performance(ctx: dict) -> List[dict]:
    df, groups, measure, charts = ctx["df"], ctx["groups"], ctx["measure"], ctx["charts"]
    region_col = _find_column_by_keywords(groups["categorical"], _REGION_KEYWORDS)
    if not (region_col and measure):
        return []
    try:
        grouped = df.groupby(region_col)[measure].sum(numeric_only=True).sort_values(ascending=False)
    except Exception:
        return []
    if len(grouped) < 2 or grouped.sum() == 0:
        return []

    top_name, bottom_name = grouped.index[0], grouped.index[-1]
    top_val, bottom_val = grouped.iloc[0], grouped.iloc[-1]
    if bottom_val >= top_val * 0.5:
        return []  # not a meaningful gap

    n = int(df[[region_col, measure]].dropna().shape[0])
    conf = _confidence(n, round(df[measure].isna().mean() * 100, 2))
    return [_rec(
        id=f"regional_perf_{region_col}",
        title=f"Close the Gap Between '{top_name}' and '{bottom_name}'",
        summary=f"'{top_name}' generates {top_val:,.0f} {measure} vs {bottom_val:,.0f} in '{bottom_name}'.",
        explanation=(
            f"'{top_name}' leads all {region_col} groups with {top_val:,.0f} total {measure}, while "
            f"'{bottom_name}' trails at {bottom_val:,.0f} — a gap worth understanding."
        ),
        why_generated=f"A large performance gap exists between {region_col} groups.",
        expected_impact=f"Applying '{top_name}''s approach to '{bottom_name}' could meaningfully lift overall {measure}.",
        confidence=conf, priority="Medium",
        category="regional_performance", section="sales",
        next_action=f"Compare operational or market factors between '{top_name}' and '{bottom_name}' to identify transferable practices.",
        related_chart_id=_find_chart_for_column(charts, region_col, roles=("x",)),
        metrics=[
            {"label": f"'{top_name}' {measure}", "value": f"{top_val:,.0f}"},
            {"label": f"'{bottom_name}' {measure}", "value": f"{bottom_val:,.0f}"},
        ],
        columns=[region_col, measure],
    )]


def _build_product_performance(ctx: dict) -> List[dict]:
    df, groups, measure, dimension, charts = ctx["df"], ctx["groups"], ctx["measure"], ctx["dimension"], ctx["charts"]
    product_col = _find_column_by_keywords(groups["categorical"], _PRODUCT_KEYWORDS)
    if not product_col or product_col == dimension or not measure:
        return []  # avoid duplicating the revenue-optimization recommendation
    try:
        grouped = df.groupby(product_col)[measure].sum(numeric_only=True).sort_values(ascending=False)
    except Exception:
        return []
    if len(grouped) < 3:
        return []

    top_name, bottom_name = grouped.index[0], grouped.index[-1]
    n = int(df[[product_col, measure]].dropna().shape[0])
    conf = _confidence(n, round(df[measure].isna().mean() * 100, 2))
    return [_rec(
        id=f"product_perf_{product_col}",
        title=f"'{top_name}' Leads Product Performance",
        summary=f"'{top_name}' is the top-performing {product_col} by {measure}; '{bottom_name}' is the weakest.",
        explanation=(
            f"Ranking all {len(grouped)} values of '{product_col}' by total {measure}, '{top_name}' comes "
            f"out on top while '{bottom_name}' trails the rest."
        ),
        why_generated=f"'{product_col}' shows clear performance separation across its values.",
        expected_impact=f"Promoting what works for '{top_name}' — and reassessing '{bottom_name}' — can shift the overall product mix toward higher performance.",
        confidence=conf, priority="Low",
        category="product_performance", section="sales",
        next_action=f"Review '{bottom_name}' for pricing, placement, or demand issues relative to '{top_name}'.",
        related_chart_id=_find_chart_for_column(charts, product_col, roles=("x",)),
        metrics=[{"label": "Top performer", "value": str(top_name)}, {"label": "Weakest performer", "value": str(bottom_name)}],
        columns=[product_col, measure],
    )]


def _build_data_quality(ctx: dict) -> List[dict]:
    health = ctx["health"]
    out = []
    for i, factor in enumerate(health["top_factors"][:3]):
        impact = abs(factor["impact"])
        priority = "Critical" if impact >= 30 else "High" if impact >= 15 else "Medium" if impact >= 5 else "Low"
        out.append(_rec(
            id=f"data_quality_{i}_{factor['label'].lower().replace(' ', '_')}",
            title=f"Resolve: {factor['label']}",
            summary=factor["detail"],
            explanation=f"{factor['detail']} This reduced the Business Health Score by {impact} point(s).",
            why_generated=f"'{factor['label']}' was identified as a top factor lowering the dataset's health score.",
            expected_impact="Resolving this will directly raise the Business Health Score and improve the reliability of any analysis built on this data.",
            confidence=90, priority=priority,
            category="data_quality", section="data_quality",
            next_action="Review the Business Health Score and Data Detective tabs for the specific records or columns involved.",
            metrics=[{"label": "Score impact", "value": f"{factor['impact']} pts"}],
        ))
    return out


def _build_risk_alerts(ctx: dict) -> List[dict]:
    insights = ctx["insights"]
    out = []
    for insight in insights:
        if insight["severity"] != "High":
            continue
        priority = "Critical" if insight["category"] in ("suspicious_records", "duplicates", "constant_columns") else "High"
        chart_id = (insight.get("chart") or {}).get("id")
        out.append(_rec(
            id=f"risk_{insight['id']}",
            title=insight["title"],
            summary=insight["explanation"],
            explanation=insight["why_it_matters"],
            why_generated="Flagged as a High-severity finding by automatic data analysis.",
            expected_impact="Left unresolved, this increases the chance of misleading conclusions or downstream errors.",
            confidence=85, priority=priority,
            category="risk_alert", section="risk",
            next_action=insight["suggested_action"],
            related_chart_id=chart_id,
        ))
    return out[:4]


def _build_trend_opportunity(ctx: dict) -> List[dict]:
    df, groups, measure, charts = ctx["df"], ctx["groups"], ctx["measure"], ctx["charts"]
    if not (groups["datetime"] and measure):
        return []
    dt_col = groups["datetime"][0]
    try:
        tmp = df[[dt_col, measure]].copy()
        tmp[dt_col] = pd.to_datetime(tmp[dt_col], errors="coerce")
        tmp = tmp.dropna().sort_values(dt_col)
        if len(tmp) < 10:
            return []
        series = tmp.set_index(dt_col)[measure].resample("ME").sum()
        series = series[series != 0]
        if len(series) < 3:
            return []
        first_half = series.iloc[: len(series) // 2].mean()
        second_half = series.iloc[len(series) // 2 :].mean()
        if not first_half:
            return []
        change_pct = (second_half - first_half) / abs(first_half) * 100
    except Exception:
        return []

    if abs(change_pct) < 10:
        return []
    direction = "Growth" if change_pct > 0 else "Decline"
    n = len(tmp)
    conf = _confidence(n, round(df[measure].isna().mean() * 100, 2))
    return [_rec(
        id=f"trend_{measure}",
        title=f"{direction} Trend Detected in '{measure}'",
        summary=f"'{measure}' has {'grown' if change_pct > 0 else 'declined'} {abs(change_pct):.0f}% between the first and second half of the observed period.",
        explanation=(
            f"Comparing the first and second half of the time range, average '{measure}' moved from "
            f"{first_half:,.2f} to {second_half:,.2f}, a {abs(change_pct):.0f}% {'increase' if change_pct > 0 else 'decrease'}."
        ),
        why_generated=f"A {abs(change_pct):.0f}% shift in '{measure}' over time exceeds normal period-to-period variation.",
        expected_impact=(
            f"Continued momentum could compound this {direction.lower()} further." if change_pct > 0 else
            f"Left unaddressed, this decline may continue to erode '{measure}'."
        ),
        confidence=conf, priority="High" if change_pct < 0 and abs(change_pct) > 20 else "Medium",
        category="trend_opportunity", section="business_growth" if change_pct > 0 else "risk",
        next_action=(
            f"Identify what's driving the growth in '{measure}' and reinforce it." if change_pct > 0 else
            f"Investigate the cause of the decline in '{measure}' before it compounds further."
        ),
        related_chart_id=_find_chart_for_column(charts, measure, roles=("y",)),
        metrics=[
            {"label": "First-half average", "value": f"{first_half:,.2f}"},
            {"label": "Second-half average", "value": f"{second_half:,.2f}"},
        ],
        columns=[dt_col, measure],
    )]


def _build_forecast_preparation(ctx: dict) -> List[dict]:
    df, groups, measure = ctx["df"], ctx["groups"], ctx["measure"]
    if not groups["datetime"]:
        return []
    dt_col = groups["datetime"][0]
    try:
        dates = pd.to_datetime(df[dt_col], errors="coerce").dropna()
        if dates.empty:
            return []
        span_days = (dates.max() - dates.min()).days
    except Exception:
        return []

    missing_pct = round(df[measure].isna().mean() * 100, 2) if measure else 0.0
    if span_days >= 60 and missing_pct < 10:
        return [_rec(
            id="forecast_ready",
            title="Dataset Is Forecast-Ready",
            summary=f"'{dt_col}' spans {span_days:,} days with low missing data — suitable for time-series forecasting.",
            explanation=(
                f"'{dt_col}' covers a {span_days:,}-day range" +
                (f", and '{measure}' is {missing_pct:.1f}% missing" if measure else "") +
                ", providing enough history for a basic forecasting model."
            ),
            why_generated="Sufficient date range and low missingness were detected on the primary time and measure columns.",
            expected_impact="Enables trend and seasonality-based forecasting to support planning and budgeting.",
            confidence=80, priority="Low",
            category="forecast_prep", section="forecasting",
            next_action=f"Consider building a baseline forecast model using '{dt_col}'" + (f" and '{measure}'." if measure else "."),
            columns=[dt_col] + ([measure] if measure else []),
        )]
    if span_days < 60:
        return [_rec(
            id="forecast_needs_more_data",
            title="More Historical Data Needed for Forecasting",
            summary=f"'{dt_col}' only spans {span_days:,} days — likely too short for reliable forecasting.",
            explanation=f"Time-series forecasting typically needs several months of history; this dataset covers only {span_days:,} days.",
            why_generated="The date range in this dataset is short relative to typical forecasting requirements.",
            expected_impact="Continuing to collect data will substantially improve the reliability of any future forecast.",
            confidence=75, priority="Medium",
            category="forecast_prep", section="forecasting",
            next_action="Continue collecting data before attempting trend-based forecasting.",
            columns=[dt_col],
        )]
    return []


_BUILDERS = [
    _build_revenue_optimization,
    _build_profit_improvement,
    _build_inventory,
    _build_customer_segmentation,
    _build_regional_performance,
    _build_product_performance,
    _build_data_quality,
    _build_risk_alerts,
    _build_trend_opportunity,
    _build_forecast_preparation,
]


# ---------------------------------------------------------------------------
# AI polish (Ticket: smarter AI features) — business rules stay deterministic;
# AI only refines the prose. Shares the engine / prompt / context stack.
# ---------------------------------------------------------------------------

_RECS_FEATURE_INSTRUCTIONS = (
    "You are polishing the recommended next actions for a dataset. The context holds the "
    "structured analytics and the deterministic recommendations. Refine the business "
    "language so each recommendation reads as a crisp, decisive next step a manager would "
    "actually take. Keep priorities, confidence, categories, and every underlying number "
    "exactly as given — you are editing the prose, never the facts."
)

_RECS_RESPONSE_INSTRUCTIONS = (
    'Respond with ONLY a JSON object with exactly this shape:\n'
    '- "recommendations": an array of objects — one per recommendation in the context, '
    "each using the SAME \"id\" as its source. Each object may refine:\n"
    '    "title": a concise, action-oriented title,\n'
    '    "summary": one compelling sentence,\n'
    '    "explanation": 1-2 sentences of business reasoning,\n'
    '    "expected_impact": one sentence on the business payoff,\n'
    '    "next_action": one concrete, executable next step.\n'
    "Rules: never invent numbers or facts not present in the context; keep the same ids and "
    "the same number of recommendations; write like a senior consultant, not an AI assistant."
)


def _enhance_recommendations_with_ai(
    df: pd.DataFrame,
    filters: Optional[Dict[str, Any]],
    recommendations: List[dict],
    *,
    stats: Optional[Dict[str, Any]] = None,
    profiles: Optional[List[dict]] = None,
    groups: Optional[Dict[str, List[str]]] = None,
    insights: Optional[List[dict]] = None,
    health: Optional[Dict[str, Any]] = None,
) -> List[dict]:
    """Ask the shared AI engine to polish the recommendations' prose.

    Returns the original list unchanged on any failure (per-field fallback), so
    the deterministic recommendations are always the guaranteed result.
    """
    context = build_context(
        df, filters=filters, stats=stats, profiles=profiles,
        groups=groups, insights=insights, health=health,
    )
    context["recommendation_findings"] = [
        {
            "id": r["id"], "title": r["title"], "summary": r["summary"],
            "priority": r["priority"], "category": r["category"],
        }
        for r in recommendations
    ]

    result = run_ai(
        "recommendations",
        context,
        instructions=_RECS_FEATURE_INSTRUCTIONS,
        response_instructions=_RECS_RESPONSE_INSTRUCTIONS,
        temperature=0.4,
    )
    if not result.success or not isinstance(result.data, dict):
        return recommendations

    ai_items = result.data.get("recommendations")
    if not isinstance(ai_items, list):
        return recommendations
    by_id = {str(item.get("id")): item for item in ai_items if isinstance(item, dict) and item.get("id")}

    polished: List[dict] = []
    for rec in recommendations:
        updated = dict(rec)  # preserve deterministic fields (priority, evidence, metrics, ...)
        ai = by_id.get(rec["id"])
        if ai:
            for field in ("title", "summary", "explanation", "expected_impact", "next_action"):
                val = ai.get(field)
                if isinstance(val, str) and val.strip():
                    updated[field] = val.strip()
        polished.append(updated)
    return polished


def generate_recommendations(
    df: pd.DataFrame,
    filters: Optional[Dict[str, Any]] = None,
    *,
    analysis: Optional[Dict[str, Any]] = None,
    use_ai: bool = True,
) -> Dict[str, Any]:
    """Generate the full set of recommendations for a (optionally filtered) DataFrame.

    ``analysis`` (an ``analysis_bundle``) may be supplied to reuse already-
    computed deterministic analysis. ``use_ai`` refines the recommendations'
    business prose via the shared AI engine; the deterministic recommendations
    are always returned (the AI only ever upgrades wording, per field).
    """
    if analysis is not None:
        df = analysis["df"]
        groups = analysis["groups"]
        insights = analysis["insights"]
        health = analysis["health"]
        measure = analysis["measure"]
        dimension = analysis["dimension"]
        segment = analysis["segment"]
        analysis_stats = analysis["stats"]
        analysis_profiles = analysis["profiles"]
        if analysis_stats is None:
            return {"count": 0, "recommendations": []}
    else:
        df = _apply_filters(df, filters)
        if df.empty:
            return {"count": 0, "recommendations": []}
        groups = _classify_columns(df)
        insights = detective_service.analyze_dataset(df)
        health = health_score_service.compute_health_score(df, filters=None)  # df already filtered
        measure = find_measure_column(df, groups)
        dimension = find_dimension_column(df, groups)
        segment = find_segment_column(df, groups, exclude=dimension)
        analysis_stats = None
        analysis_profiles = None

    charts = auto_visualize(df)  # same charts the dashboard renders; ids reused for evidence
    ctx = {
        "df": df, "groups": groups, "charts": charts, "insights": insights, "health": health,
        "measure": measure, "dimension": dimension, "segment": segment,
    }

    recommendations: List[dict] = []
    for builder in _BUILDERS:
        try:
            recommendations.extend(builder(ctx))
        except Exception:
            continue

    recommendations.sort(key=lambda r: (_PRIORITY_ORDER.get(r["priority"], 4), -r["confidence"]))
    recommendations = recommendations[:MAX_RECOMMENDATIONS]

    if use_ai and recommendations:
        recommendations = _enhance_recommendations_with_ai(
            df, filters, recommendations,
            stats=analysis_stats, profiles=analysis_profiles,
            groups=groups, insights=insights, health=health,
        )
    return {"count": len(recommendations), "recommendations": recommendations}
