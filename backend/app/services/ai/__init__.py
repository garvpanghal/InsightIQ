"""InsightIQ AI service layer.

The single entry point for any AI-powered feature (Executive Summary,
Explain Chart, AI Recommendations, Chat with Dataset, or anything future).
Business logic should only ever import from here — never a specific
provider module — so switching providers never requires touching feature
code. See `README.md` in this package for the full architecture.

Typical usage (new features — see engine.py):

    from app.services.ai import build_context, run as run_ai

    def my_feature(df, filters=None):
        context = build_context(df, filters=filters)
        result = run_ai("my_feature", context, response_instructions="Return JSON with keys: ...")
        if not result.success:
            return {"error": result.error}  # graceful degradation
        return result.data

Typical usage (legacy pattern — still valid, used by features not yet
migrated to the engine; see README.md "Migration status"):

    from app.services.ai import get_ai_provider, ai_status, AIProviderNotConfiguredError

    def my_feature(...):
        status = ai_status()
        if not status["configured"]:
            return {"error": status["message"]}  # graceful degradation
        try:
            text = get_ai_provider().generate(prompt, system=SYSTEM_PROMPT)
        except AIProviderNotConfiguredError as e:
            return {"error": str(e)}
        ...
"""
from .base import AIProvider
from .context_builder import build_context
from .engine import AIEngineResult
from .engine import run as run_ai
from .exceptions import AIGenerationError, AIProviderError, AIProviderNotConfiguredError
from .prompt_builder import build_system_prompt, build_user_prompt
from .provider_factory import ai_status, get_ai_provider

__all__ = [
    "AIProvider",
    "AIProviderError",
    "AIProviderNotConfiguredError",
    "AIGenerationError",
    "get_ai_provider",
    "ai_status",
    # Shared AI reasoning layer (see README.md)
    "build_context",
    "build_system_prompt",
    "build_user_prompt",
    "run_ai",
    "AIEngineResult",
]
