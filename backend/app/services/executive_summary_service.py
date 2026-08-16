"""Executive Summary — automatic, professional business narrative for a dataset.

Pure, stateless: DataFrame in, a JSON-safe summary out. Mirrors the style of
`detective_service.py` / `health_score_service.py` (no DB/IO side effects).

This module deliberately does NOT re-implement quality/anomaly detection.
It first computes structured findings from existing services exactly as
before:
  - `profiler.compute_stats` / `profile_all`   -> record/variable counts, dtypes
  - `viz_service._classify_columns`            -> numeric/categorical/datetime buckets
  - `viz_service._apply_filters`               -> same filter semantics as charts
  - `detective_service.analyze_dataset`        -> feeds Key Findings / Potential Risks,
                                                   routed by the severity it already assigns
  - `health_score_service.compute_health_score`-> feeds the quality overview, and its
                                                   `suggestions` feed Recommended Next Steps

(Ticket A2) Those structured findings are then handed to the shared AI
reasoning layer — NOT the provider layer directly — to compose the final
narrative prose:
    local analytics (above)
        -> app.services.ai.build_context()      (context_builder.py)
        -> app.services.ai.run_ai()             (engine.py, which itself uses
                                                   prompt_builder.py internally)
        -> Gemini
        -> structured executive brief

See `_generate_ai_narrative`. This module defines NO prompt text of its own
beyond the feature-specific `response_instructions` describing the JSON
shape it needs back — the persona, tone, and rules live entirely in
`app.services.ai.prompt_builder`, shared with every other AI feature. If the
engine reports failure for any reason, the structured findings computed
above are used directly as the final sections, exactly as this module
worked before AI was introduced. This fallback is per-section, not
all-or-nothing.

The only genuinely new *analysis* logic here (as opposed to narrative
composition) is column-*role* inference (which numeric column is the
business "measure", which categorical column is the primary "dimension" or
"segment") so that findings can be phrased as interpretation ("Electronics
drives nearly half of total sales") rather than raw statistics.

Design is modular by section: each section has its own small builder
function so a new section (or a smarter column-role heuristic) can be added
without touching the others. See `generate_executive_summary` for the
composition, and `_generate_ai_narrative` for the AI step.
"""
from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd

from app.services import detective_service, health_score_service
from app.services.ai import build_context, run_ai
from app.services.column_roles import (
    find_dimension_column,
    find_measure_column,
    find_segment_column,
)
from app.services.viz_service import _apply_filters, _classify_columns
from app.utils.profiler import compute_stats, profile_all

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Section builders
# ---------------------------------------------------------------------------

def _build_overview(stats: dict, health: dict) -> List[str]:
    paragraphs = []
    parts = [f"{stats['numeric_columns']} numeric"]
    if stats["categorical_columns"]:
        parts.append(f"{stats['categorical_columns']} categorical")
    if stats["datetime_columns"]:
        parts.append(f"{stats['datetime_columns']} datetime")
    paragraphs.append(
        f"This dataset contains {stats['rows']:,} records across {stats['columns']} variables "
        f"({', '.join(parts)}), totaling {stats['memory_human']} in memory."
    )

    quality_line = f"Overall data quality is rated {health['status']} ({health['overall_score']}/100)."
    if health["top_factors"]:
        worst = health["top_factors"][0]
        quality_line += f" The most significant issue is {worst['label'].lower()} — {worst['detail']}"
    else:
        quality_line += " No significant quality issues were identified across completeness, consistency, or reliability checks."
    paragraphs.append(quality_line)
    return paragraphs


def _build_measure_findings(df: pd.DataFrame, measure: Optional[str], dimension: Optional[str]) -> List[str]:
    findings = []
    if not (measure and dimension):
        return findings
    try:
        grouped = df.groupby(dimension)[measure].sum(numeric_only=True).sort_values(ascending=False)
        grouped = grouped[grouped.index.notna()] if hasattr(grouped.index, "notna") else grouped
    except Exception:
        return findings
    if len(grouped) < 2:
        return findings
    total = grouped.sum()
    if total == 0 or np.isnan(total):
        return findings

    top_name, top_val = grouped.index[0], grouped.iloc[0]
    top_share = top_val / total * 100
    findings.append(
        f"'{measure}' is primarily driven by {dimension} '{top_name}', which contributes "
        f"{top_share:.0f}% of the total — the clearest concentration of performance in the dataset."
    )

    avg_share = 100 / len(grouped)
    bottom_name, bottom_val = grouped.index[-1], grouped.iloc[-1]
    bottom_share = bottom_val / total * 100
    if bottom_share < avg_share * 0.5 and bottom_name != top_name:
        findings.append(
            f"'{bottom_name}' is the weakest-performing {dimension}, contributing only "
            f"{bottom_share:.1f}% of total '{measure}' — well below the {avg_share:.0f}% average share "
            f"a category would hold if performance were evenly distributed."
        )
    return findings


def _build_segment_findings(df: pd.DataFrame, segment: Optional[str]) -> List[str]:
    if not segment:
        return []
    vc = df[segment].dropna().astype(str).value_counts(normalize=True)
    if vc.empty:
        return []
    top_name, top_share = vc.index[0], vc.iloc[0] * 100
    return [
        f"The largest segment is '{top_name}' ({segment}), representing {top_share:.0f}% of all records — "
        f"the group most decisions and resourcing should be validated against."
    ]


def _build_seasonal_findings(df: pd.DataFrame, groups: Dict[str, List[str]], measure: Optional[str]) -> List[str]:
    if not (groups["datetime"] and measure):
        return []
    dt_col = groups["datetime"][0]
    try:
        tmp = df[[dt_col, measure]].copy()
        tmp[dt_col] = pd.to_datetime(tmp[dt_col], errors="coerce")
        tmp = tmp.dropna(subset=[dt_col, measure]).sort_values(dt_col)
        if len(tmp) < 10:
            return []
        monthly = tmp.set_index(dt_col)[measure].resample("ME").sum()
        monthly = monthly[monthly != 0]
        if len(monthly) < 3:
            return []
        first_half = monthly.iloc[: len(monthly) // 2].mean()
        second_half = monthly.iloc[len(monthly) // 2 :].mean()
        if first_half == 0 or np.isnan(first_half):
            return []
        change_pct = (second_half - first_half) / abs(first_half) * 100
        best_month = monthly.idxmax()
        if abs(change_pct) > 10:
            direction = "an upward" if change_pct > 0 else "a downward"
            return [
                f"'{measure}' shows {direction} trend over time, moving {abs(change_pct):.0f}% between the "
                f"first and second half of the observed period, with {best_month.strftime('%B %Y')} the "
                f"strongest month on record."
            ]
        return [
            f"'{measure}' has remained broadly stable over time, with {best_month.strftime('%B %Y')} the "
            f"strongest month observed."
        ]
    except Exception:
        return []


def _narrate_insight(insight: dict) -> str:
    """Turn a Data Detective insight card into one interpretive sentence."""
    return f"{insight['title']} — {insight['why_it_matters']}"


# ---------------------------------------------------------------------------
# Opportunities & next steps — the positive-framing counterpart to risks.
# ---------------------------------------------------------------------------

def _build_opportunities(
    df: pd.DataFrame,
    health: dict,
    measure: Optional[str],
    dimension: Optional[str],
    insights: List[dict],
) -> List[str]:
    opportunities: List[str] = []

    if health["overall_score"] >= 85:
        opportunities.append(
            "Data quality is strong enough to support confident, data-driven decisions without "
            "extensive additional cleaning."
        )

    if measure and dimension:
        try:
            grouped = df.groupby(dimension)[measure].sum(numeric_only=True).sort_values(ascending=False)
            if len(grouped) >= 2 and grouped.sum() != 0:
                top_share = grouped.iloc[0] / grouped.sum() * 100
                if top_share > 50:
                    opportunities.append(
                        f"'{grouped.index[0]}' already drives the majority of '{measure}' — there is an "
                        f"opportunity to deepen investment here, or to apply what makes it successful to "
                        f"other {dimension} groups."
                    )
                else:
                    opportunities.append(
                        f"No single {dimension} dominates '{measure}', indicating a diversified base with "
                        f"room to grow multiple categories in parallel rather than depending on one."
                    )
        except Exception:
            pass

    for insight in insights:
        if insight["category"] == "correlation" and insight["severity"] != "High":
            opportunities.append(
                f"{insight['title']} — this relationship could be used as a leading indicator for planning "
                f"and forecasting."
            )
            break

    for insight in insights:
        if insight["category"] == "rare_categories":
            opportunities.append(
                f"{insight['title']} — these may represent emerging or niche segments worth deeper "
                f"investigation rather than dismissing as noise."
            )
            break

    return opportunities[:4]


def _build_next_steps(health: dict, insights: List[dict]) -> List[str]:
    steps = list(health["suggestions"])
    for insight in insights:
        if insight["severity"] == "High":
            steps.append(insight["suggested_action"])
    seen = set()
    deduped = []
    for s in steps:
        if s not in seen:
            seen.add(s)
            deduped.append(s)
    return deduped[:6]


def _build_conclusion(stats: dict, health: dict, findings_count: int, risks_count: int, opportunities_count: int) -> List[str]:
    sentence = (
        f"Overall, this dataset reflects {health['status'].lower()} data health with a composite score of "
        f"{health['overall_score']}/100 across {stats['rows']:,} records."
    )
    if risks_count:
        sentence += (
            f" {risks_count} risk area{'s' if risks_count != 1 else ''} should be reviewed before the data "
            f"is used for high-stakes decisions."
        )
    else:
        sentence += " No material risks were identified that would undermine confidence in the data."
    if opportunities_count:
        sentence += (
            f" With {opportunities_count} growth-oriented opportunit{'ies' if opportunities_count != 1 else 'y'} "
            f"identified, the dataset provides a solid foundation for informed business decisions."
        )
    return [sentence]


def _build_confidence_level(stats: dict, health: dict) -> List[str]:
    """New in Ticket A2: a dedicated Confidence Level section, deterministic
    by default. Grounded purely in sample size and data completeness — the
    same two signals every other confidence heuristic in this codebase
    (Explain Chart, AI Recommendations, executive_summary_service's own
    prior AI prompt) already uses, so the AI-composed version has a concrete
    number to anchor to rather than inventing one."""
    n = stats["rows"]
    missing_pct = stats["missing_cells_pct"]
    if n >= 300 and missing_pct < 5:
        level = "High"
    elif n >= 50 and missing_pct < 20:
        level = "Medium"
    else:
        level = "Low"
    return [
        f"{level} confidence — based on {n:,} records with {missing_pct:.1f}% missing data and a "
        f"Business Health Score of {health['overall_score']}/100."
    ]


# ---------------------------------------------------------------------------
# AI narrative composition (Ticket A2) — turns the structured findings above
# into context for the SHARED AI reasoning layer, instead of building a
# prompt or calling a provider directly. Falls back to the deterministic
# findings (computed above, unchanged) if AI is unavailable or fails.
# ---------------------------------------------------------------------------

# Feature-specific system-prompt extension. The persona, tone, and universal
# rules (never invent facts, explain WHY, mention risks/opportunities/
# confidence, never sound like an AI, etc.) live entirely in
# `app.services.ai.prompt_builder.BASE_SYSTEM_PROMPT` — this only adds what's
# genuinely specific to how Executive Summary uses that shared persona.
_FEATURE_INSTRUCTIONS = (
    "This is the Executive Summary feature — you are presenting to a CEO who has a few "
    "minutes. The context's `executive_summary_findings` field contains pre-derived business "
    "insights (top-performing category/segment, seasonal trend, risks, opportunities, a "
    "computed confidence level) already grounded in the rest of the context — synthesize and "
    "polish these into a cohesive executive brief rather than re-deriving them from scratch."
)

_RESPONSE_INSTRUCTIONS = (
    "Respond with ONLY a JSON object with exactly these keys:\n"
    '- "dataset_title": a single string (NOT a list) — a concise 3-6 word business-friendly '
    "title that describes the dataset's subject matter. Use the detected columns and content "
    "to infer what this data is about. Avoid generic words like 'Dataset' or 'Data' unless "
    "truly necessary. Avoid marketing language. Examples: 'Employee Equality Analysis', "
    "'Quarterly Sales Performance', 'Customer Churn Metrics'. If you cannot confidently infer "
    "a meaningful title, return an empty string.\n"
    '- "dataset_description": a single string — one concise sentence (10-20 words) describing what '
    "the dataset contains and its business relevance. Example: 'Analysis of quarterly revenue across "
    "product categories and regions, identifying key growth drivers and underperforming segments.' "
    "If you cannot confidently write one, return an empty string.\n"
    '- "overview": list of strings — 1-2 short paragraphs — the Executive Overview, framing the business '
    "situation and what it means for the organization right now.\n"
    '- "key_findings": list of strings — concise bullets — the Key Business Insights; each one states the '
    "finding AND why it matters commercially, in a single sentence.\n"
    '- "risks": list of strings — concise bullets — the Business Risks; name the specific risk each issue creates.\n'
    '- "opportunities": list of strings — concise bullets — the Business Opportunities; each names a specific, '
    "actionable opportunity.\n"
    '- "next_steps": list of strings — exactly ONE bullet — the single most important Recommended Next Action.\n'
    '- "conclusion": list of strings — 1 short paragraph — the bottom-line takeaway.\n'
    '- "confidence_level": list of strings — 1 short sentence — your Confidence Level in these findings, '
    "grounded in the sample size and data completeness given in the context (do not invent a "
    "number not present there).\n\n"
    "Write as a Senior Business Intelligence Consultant presenting directly to a CEO — "
    "precise, commercially minded, and free of dataset jargon."
)


def _infer_fallback_title(
    df: pd.DataFrame, measure: Optional[str], dimension: Optional[str],
) -> str:
    """Deterministic fallback: infer a short business title from column names.

    Returns an empty string if no meaningful title can be constructed,
    which signals the frontend to fall back to the original filename.
    """
    cols = [c.lower().replace("_", " ") for c in df.columns]
    # Try to build "<Dimension> <Measure> Analysis" style title
    if measure and dimension:
        m = measure.replace("_", " ").title()
        d = dimension.replace("_", " ").title()
        return f"{d} {m} Analysis"
    # Try to find a dominant theme from column name keywords
    theme_keywords = {
        "sales": "Sales", "revenue": "Revenue", "employee": "Employee",
        "customer": "Customer", "product": "Product", "order": "Order",
        "transaction": "Transaction", "inventory": "Inventory", "hr": "HR",
        "finance": "Financial", "marketing": "Marketing", "survey": "Survey",
        "patient": "Patient", "student": "Student", "weather": "Weather",
        "stock": "Stock", "price": "Pricing", "churn": "Churn",
        "performance": "Performance", "equality": "Equality",
    }
    for keyword, label in theme_keywords.items():
        if any(keyword in c for c in cols):
            return f"{label} Analysis"
    return ""


def _build_deterministic_description(
    measure: Optional[str], dimension: Optional[str],
) -> str:
    """A short, deterministic one-liner describing the dataset's business focus.

    Used when AI is unavailable or disabled so the Dataset Hero still shows a
    meaningful description instead of an empty one. Falls back to an empty
    string when no business roles could be inferred.
    """
    if measure and dimension:
        return (
            f"Analysis of {measure} across {dimension}, highlighting the "
            f"strongest and weakest performers and the key risks to watch."
        )
    return ""


def _empty_summary() -> Dict[str, Any]:
    """The payload returned when no records match the current filters."""
    return {
        "highlights": {
            "records": 0, "variables": 0, "quality_score": 0, "quality_status": "Poor",
            "primary_measure": None, "primary_dimension": None,
        },
        "sections": [
            {"key": "overview", "title": "Executive Overview",
             "paragraphs": ["No records match the current filters — clear filters to generate a summary."],
             "items": []},
        ],
        "ai_generated": False,
        "dataset_title": "",
        "dataset_description": "",
    }


def _generate_ai_narrative(
    df: pd.DataFrame,
    filters: Optional[Dict[str, Any]],
    deterministic: Dict[str, List[str]],
    fallback_title: str = "",
    *,
    stats: Optional[Dict[str, Any]] = None,
    profiles: Optional[List[Dict[str, Any]]] = None,
    groups: Optional[Dict[str, List[str]]] = None,
    insights: Optional[List[Dict[str, Any]]] = None,
    health: Optional[Dict[str, Any]] = None,
) -> Tuple[Dict[str, List[str]], bool, str, str]:
    """Ask the shared AI engine to compose the final narrative from the
    already-computed, structured findings in `deterministic`.

    Uses, in order: `app.services.ai.build_context()` (context_builder.py)
    to prepare structured, DataFrame-free context, and `app.services.ai.run_ai()`
    (engine.py, which uses prompt_builder.py internally) to generate and
    parse the response — retrying once on a transient failure and handling
    all provider-layer calls, logging (provider/model/duration/retries/
    tokens), and JSON parsing itself. This module calls neither
    `get_ai_provider()` nor any prompt-construction code directly.

    The ``stats``/``profiles``/``groups``/``insights``/``health`` keyword args
    are precomputed by the caller and forwarded to ``build_context`` so the
    expensive deterministic analysis is never run twice for the same frame.

    Returns (sections_by_key, used_ai, dataset_title, dataset_description).
    On any failure, returns `deterministic` itself unchanged — the existing
    behavior is the guaranteed fallback, applied per-section.
    """
    context = build_context(
        df,
        filters=filters,
        stats=stats,
        profiles=profiles,
        groups=groups,
        insights=insights,
        health=health,
    )
    # Feature-specific derived insights — not part of the shared context
    # shape (context_builder.py is intentionally generic), so they're added
    # here rather than duplicated inside context_builder.
    context["executive_summary_findings"] = deterministic

    result = run_ai(
        "executive_summary",
        context,
        instructions=_FEATURE_INSTRUCTIONS,
        response_instructions=_RESPONSE_INSTRUCTIONS,
        temperature=0.4,
    )

    if not result.success or not isinstance(result.data, dict):
        logger.info("[ExecutiveSummary] Fallback Used: %s", result.error or "AI response was not a JSON object")
        return deterministic, False, fallback_title, ""

    # Extract the AI-generated dataset title (a plain string, not a list).
    ai_title = result.data.get("dataset_title", "")
    if not isinstance(ai_title, str):
        ai_title = fallback_title
    ai_title = ai_title.strip()
    # Validate: must be 2-8 words, otherwise fall back.
    word_count = len(ai_title.split()) if ai_title else 0
    if word_count < 2 or word_count > 8:
        ai_title = fallback_title

    # Extract the AI-generated dataset description.
    ai_description = result.data.get("dataset_description", "")
    if not isinstance(ai_description, str):
        ai_description = ""
    ai_description = ai_description.strip()
    # Validate: must be 5-50 words, otherwise fall back to empty string.
    desc_word_count = len(ai_description.split()) if ai_description else 0
    if desc_word_count < 5 or desc_word_count > 50:
        ai_description = ""

    # Per-section fallback — if the AI omitted or malformed one section, keep
    # the deterministic version for just that section rather than discarding
    # everything the AI got right.
    merged: Dict[str, List[str]] = {}
    for key, fallback_list in deterministic.items():
        value = result.data.get(key)
        if isinstance(value, list) and value and all(isinstance(v, str) and v.strip() for v in value):
            merged[key] = [v.strip() for v in value]
        else:
            merged[key] = fallback_list
    return merged, True, ai_title, ai_description


# ---------------------------------------------------------------------------
# Composition
# ---------------------------------------------------------------------------

def generate_executive_summary(
    df: pd.DataFrame,
    filters: Optional[Dict[str, Any]] = None,
    *,
    analysis: Optional[Dict[str, Any]] = None,
    use_ai: bool = True,
) -> Dict[str, Any]:
    """Generate the full Executive Summary payload for a (optionally filtered) DataFrame.

    ``analysis`` (an ``analysis_bundle``) may be supplied to reuse already-
    computed deterministic analysis instead of recomputing it here. ``use_ai``
    controls whether the narrative prose is enhanced by the shared AI engine:
    the deterministic content is always available immediately, and
    ``use_ai=True`` upgrades it in the same response with per-section fallback
    if the AI call fails or is unavailable.
    """
    if analysis is not None:
        # The bundle's frame is already filtered; reuse every precomputed piece.
        df = analysis["df"]
        stats = analysis["stats"]
        profiles = analysis["profiles"]
        groups = analysis["groups"]
        insights = analysis["insights"]
        health = analysis["health"]
        measure = analysis["measure"]
        dimension = analysis["dimension"]
        segment = analysis["segment"]
        if stats is None:
            return _empty_summary()
    else:
        df = _apply_filters(df, filters)
        if df.empty:
            return _empty_summary()
        stats = compute_stats(df)
        profiles = profile_all(df)
        groups = _classify_columns(df)
        insights = detective_service.analyze_dataset(df)
        health = health_score_service.compute_health_score(
            df, stats=stats, profiles=profiles, groups=groups, insights=insights,
        )
        measure = find_measure_column(df, groups)
        dimension = find_dimension_column(df, groups)
        segment = find_segment_column(df, groups, exclude=dimension)

    # Key Findings: dynamic business narrative + Low-severity detective insights.
    key_findings = (
        _build_measure_findings(df, measure, dimension)
        + _build_segment_findings(df, segment)
        + _build_seasonal_findings(df, groups, measure)
        + [_narrate_insight(i) for i in insights if i["severity"] == "Low"][:3]
    )

    # Potential Risks: High/Medium-severity detective insights (already business-interpreted).
    risks = [_narrate_insight(i) for i in insights if i["severity"] in ("High", "Medium")][:5]

    opportunities = _build_opportunities(df, health, measure, dimension, insights)
    next_steps = _build_next_steps(health, insights)
    conclusion = _build_conclusion(stats, health, len(key_findings), len(risks), len(opportunities))
    overview = _build_overview(stats, health)
    confidence_level = _build_confidence_level(stats, health)

    highlights = {
        "records": stats["rows"],
        "variables": stats["columns"],
        "quality_score": health["overall_score"],
        "quality_status": health["status"],
        "primary_measure": measure,
        "primary_dimension": dimension,
    }

    # These are the "structured insights" — fully computed by local analytics
    # above. Rather than using them as the final narrative directly, they're
    # handed to the shared AI reasoning layer (build_context + run_ai) to
    # compose the final prose, falling back to this exact deterministic content
    # if AI isn't available or the call fails.
    deterministic_sections = {
        "overview": overview, "key_findings": key_findings, "risks": risks,
        "opportunities": opportunities, "next_steps": next_steps, "conclusion": conclusion,
        "confidence_level": confidence_level,
    }
    fallback_title = _infer_fallback_title(df, measure, dimension)
    deterministic_description = _build_deterministic_description(measure, dimension)

    if use_ai:
        narrative, ai_generated, dataset_title, dataset_description = _generate_ai_narrative(
            df, filters, deterministic_sections, fallback_title=fallback_title,
            stats=stats, profiles=profiles, groups=groups, insights=insights, health=health,
        )
    else:
        narrative, ai_generated, dataset_title, dataset_description = (
            deterministic_sections, False, fallback_title, deterministic_description,
        )

    section_meta = [
        ("overview", "Executive Overview", True),
        ("key_findings", "Key Business Insights", False),
        ("risks", "Business Risks", False),
        ("opportunities", "Business Opportunities", False),
        ("next_steps", "Recommended Next Actions", False),
        ("conclusion", "Overall Conclusion", True),
        ("confidence_level", "Confidence Level", True),
    ]
    sections = [
        {
            "key": key, "title": title,
            "paragraphs": narrative[key] if is_paragraph else [],
            "items": [] if is_paragraph else narrative[key],
        }
        for key, title, is_paragraph in section_meta
    ]

    return {
        "highlights": highlights,
        "sections": sections,
        "ai_generated": ai_generated,
        "dataset_title": dataset_title,
        "dataset_description": dataset_description,
    }
