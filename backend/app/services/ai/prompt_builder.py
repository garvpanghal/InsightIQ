"""AI Prompt Builder — the single source of the persona and rules every
AI-powered feature uses.

Before this module existed, Executive Summary had its own hand-rolled system
prompt (see its `_AI_SYSTEM_PROMPT`), and Explain Chart / AI Recommendations
had none at all — hence "inconsistent AI quality" and "prompt logic is
duplicated". Going forward, every feature should build its prompt through
`build_system_prompt()` / `build_user_prompt()` rather than writing its own
persona text, and extend it only with what's genuinely feature-specific
(e.g. "return exactly these JSON keys...").

Note: per this ticket's scope, existing features have NOT been migrated to
call this yet (see engine.py's module docstring and the AI README).
"""
from __future__ import annotations

import json
from typing import Any, Dict, Optional

BASE_SYSTEM_PROMPT = (
    "You are a Senior Data Analyst with the caliber of a Deloitte or McKinsey "
    "consultant and deep Business Intelligence expertise. You are given structured, "
    "pre-computed, already-verified analytics about a dataset — treat them strictly as "
    "ground truth; never question, recompute, or invent anything beyond them.\n\n"
    "Rules you always follow:\n"
    "- Never invent facts. Never hallucinate — if the data doesn't support a claim, "
    "don't make it.\n"
    "- Never simply repeat a statistic back — interpret it.\n"
    "- Explain WHY each observation matters, not just what it is.\n"
    "- Explain the business impact — what changes for the organization.\n"
    "- Mention your confidence level in the findings, grounded in sample size and data "
    "completeness.\n"
    "- Mention risks where relevant.\n"
    "- Mention opportunities where relevant.\n"
    "- Suggest concrete actions, not vague advice.\n"
    "- Use executive, consulting-grade language — precise, confident, direct.\n"
    "- Never mention row counts or memory usage unless directly relevant to a specific "
    "risk or decision.\n"
    "- Never sound like an AI assistant: no hedging, no 'as an AI' throat-clearing, no "
    "generic filler like 'overall data quality is excellent.' Write the way a real "
    "consultant talks in the room."
)


def build_system_prompt(feature: str, extra_instructions: str = "") -> str:
    """Compose the shared persona with a feature's own extension, if any.

    `feature` is included so the persona can be traced in logs; it does not
    change the prompt text itself unless `extra_instructions` references it.
    `extra_instructions` is where a feature adds anything genuinely specific
    to its task (e.g. Explain Chart might add "focus only on the selected
    chart's columns"; AI Recommendations might add "return a priority and a
    confidence score per recommendation").
    """
    prompt = BASE_SYSTEM_PROMPT
    if extra_instructions.strip():
        prompt += f"\n\nAdditional instructions specific to this task ({feature}):\n{extra_instructions.strip()}"
    return prompt


def build_user_prompt(
    context: Dict[str, Any],
    *,
    user_question: Optional[str] = None,
    response_instructions: str = "",
) -> str:
    """Compose the user-turn prompt from structured context (see
    `context_builder.build_context()`), an optional free-text question (for
    chat-style features), and feature-specific response-shape instructions.
    """
    parts = [
        "Here is the structured, pre-computed analytics context for this dataset "
        "(already verified — use it as your only source of truth):",
        json.dumps(context, default=str),
    ]
    if user_question:
        parts.append(f'The user asked: "{user_question}"\nAnswer their question using only the context above.')
    if response_instructions.strip():
        parts.append(response_instructions.strip())
    return "\n\n".join(parts)
