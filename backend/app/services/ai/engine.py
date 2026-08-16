"""AI Engine — the single orchestration point every AI feature should use.

Flow:
    feature name + context + (optional) user question
        -> build_system_prompt() / build_user_prompt()   (prompt_builder.py)
        -> get_ai_provider().generate(...)               (provider_factory.py — untouched)
        -> retry once on a transient provider failure
        -> parse the response as JSON, with one automatic repair attempt
           if the model's output was truncated/malformed
        -> return a structured AIEngineResult — never raises

Every AI-powered feature should call `run()` instead of importing a provider
or building its own prompt directly — that's what stops prompt logic (and
inconsistent AI quality) from being duplicated across features.

Production-hardening notes (see `run()` and `_parse_ai_json()` docstrings
for full detail):
  - Every exception is converted to a plain string at the point it's caught
    and never referenced again afterward — no control-flow path holds onto
    a bound `except ... as e` name past its own except block.
  - JSON-mode calls (which is every call this engine makes) get a higher
    token floor than the configured default, because truncation — a model
    running out of output budget mid-string — is the single most common
    cause of "malformed" AI output for structured, multi-section responses.
  - A truncated/malformed response is never allowed to raise out of `run()`.
    It's parsed defensively, repaired once if possible, and always resolves
    to a well-formed `AIEngineResult` either way.
"""
from __future__ import annotations

import json
import logging
import re
import time
from dataclasses import dataclass
from typing import Any, Dict, Optional, Tuple

from app.core.config import settings

from .exceptions import AIGenerationError, AIProviderNotConfiguredError
from .prompt_builder import build_system_prompt, build_user_prompt
from .provider_factory import ai_status, get_ai_provider

logger = logging.getLogger(__name__)

_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.MULTILINE)

# Model name per provider, read from the same config every provider already
# reads from — avoids reaching into a provider instance's private attributes
# from outside it, which would couple this engine to provider internals.
_MODEL_BY_PROVIDER = {
    "gemini": lambda: settings.gemini_model,
    "openai": lambda: settings.openai_model,
    "anthropic": lambda: settings.anthropic_model,
}

# Every call this engine makes requests json_mode=True (every caller expects
# structured data back). JSON carries real overhead over plain prose — every
# key, brace, quote, and escaped newline costs tokens on top of the actual
# content — and multi-section schemas (e.g. Executive Summary's six
# independent lists of prose) are easy to under-budget. Truncation (the
# model running out of output tokens mid-string, producing invalid JSON
# like `"This analysis evaluates...` with no closing quote or brace) is the
# single most common cause of parse failures we've seen, so JSON-mode calls
# always get at least this many output tokens regardless of what the caller
# or config requests — under-provisioning here has a much worse failure
# mode (an entire feature falling back to its deterministic default) than
# the modest extra cost of over-provisioning.
_MIN_JSON_MODE_TOKENS = 2048

# Preview length for logging a malformed response — long enough to diagnose
# where truncation happened, short enough not to flood logs.
_LOG_PREVIEW_CHARS = 500


def _strip_code_fences(text: str) -> str:
    return _CODE_FENCE_RE.sub("", text.strip()).strip()


def _preview(text: str) -> str:
    flat = text.replace("\n", " ")
    return flat[:_LOG_PREVIEW_CHARS] + ("..." if len(flat) > _LOG_PREVIEW_CHARS else "")


def _estimate_tokens(text: str) -> int:
    """Rough token estimate for logging only (~4 characters per token).

    The current `AIProvider.generate()` interface returns plain text, not
    provider usage metadata, so this is an approximation for observability —
    not a billing-accurate count. If/when the provider interface is extended
    to expose real usage metadata, this can be replaced without changing
    this function's callers.
    """
    return max(1, round(len(text) / 4))


def _attempt_json_repair(text: str) -> Optional[Any]:
    """One best-effort, purely local repair attempt for truncated JSON.

    This is tried exactly once (never in a loop, and it never triggers a
    second generation call) and handles the single most common truncation
    shape: the model was cut off mid-generation — usually mid-string, e.g.

        {"overview": ["This analysis evaluates...

    with no closing quote or brace. We walk the text tracking (a) whether
    we're currently inside a string, respecting `\\"` escapes, and (b) a
    stack of every `{`/`[` that hasn't been closed yet. If truncation ended
    inside a string, we close that string; we then drop any dangling
    trailing comma (another common truncation artifact — a comma with
    nothing valid after it); finally we close every bracket left open, in
    the correct innermost-first order. If the result still isn't valid
    JSON, we give up and return None — this function never raises.
    """
    if not text:
        return None

    stack = []
    in_string = False
    escaped = False
    for ch in text:
        if in_string:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == '"':
                in_string = False
        else:
            if ch == '"':
                in_string = True
            elif ch in "{[":
                stack.append(ch)
            elif ch in "}]" and stack:
                stack.pop()

    try:
        repaired = text
        if in_string:
            repaired += '"'  # close the string the response was cut off inside
        repaired = re.sub(r",\s*$", "", repaired)  # drop a dangling trailing comma
        for opener in reversed(stack):
            repaired += "}" if opener == "{" else "]"
        return json.loads(repaired)
    except (json.JSONDecodeError, TypeError, RecursionError):
        return None


def _parse_ai_json(raw_text: str) -> Tuple[Optional[Any], bool, Optional[str]]:
    """Parse the model's raw text as JSON, with one automatic repair attempt.

    Returns `(parsed_data_or_None, was_repaired, parse_error_message)`.
    Never raises: a parse failure (even after the repair attempt) is
    communicated entirely through the return value, so `run()` can log and
    fail gracefully with zero risk of an unhandled `json.JSONDecodeError`
    (or anything else) escaping this function.
    """
    cleaned = _strip_code_fences(raw_text)
    try:
        return json.loads(cleaned), False, None
    except (json.JSONDecodeError, TypeError) as exc:
        parse_error_message = str(exc)  # converted to a string immediately; `exc` is not touched again

    try:
        repaired = _attempt_json_repair(cleaned)
    except Exception:  # the repair routine itself must never be able to crash the engine
        repaired = None

    if repaired is not None:
        return repaired, True, parse_error_message
    return None, False, parse_error_message


@dataclass
class AIEngineResult:
    """Structured result every AI feature gets back from `run()`."""
    success: bool
    used_ai: bool
    data: Optional[Any] = None
    raw_text: Optional[str] = None
    error: Optional[str] = None
    provider: Optional[str] = None
    model: Optional[str] = None
    retried: bool = False
    latency_ms: float = 0.0
    prompt_tokens_est: int = 0
    response_tokens_est: int = 0


def _log_summary(
    feature: str, model: Optional[str], prompt_tokens: int, response_tokens: int,
    latency_ms: float, retried: bool, fallback: bool, error: Optional[str],
) -> None:
    """One consolidated, easy-to-grep log line per request covering every
    field this ticket's logging requirement asks for."""
    logger.info(
        "[AIEngine] SUMMARY feature=%s model=%s tokens=%d latency_ms=%.1f retried=%s fallback=%s error=%s",
        feature, model or "n/a", prompt_tokens + response_tokens, latency_ms, retried, fallback, error or "none",
    )


def run(
    feature: str,
    context: Dict[str, Any],
    *,
    instructions: str = "",
    user_question: Optional[str] = None,
    response_instructions: str = "",
    temperature: float = 0.4,
    max_tokens: Optional[int] = None,
) -> AIEngineResult:
    """Run one AI reasoning task through the shared engine.

    This function never raises. Every failure mode — missing configuration,
    a provider/network error (even after one retry), or a response that
    can't be parsed as JSON even after a repair attempt — resolves to an
    `AIEngineResult(success=False, ...)`, never an exception. Callers can
    always safely check `result.success` without a try/except.

    Args:
        feature: short name of the calling feature (e.g. "executive_summary",
            "explain_chart", "recommendations", "chat") — used for logging only.
        context: structured JSON from `context_builder.build_context()`; never
            a raw DataFrame.
        instructions: feature-specific system-prompt extension.
        user_question: optional free-text question (for chat-style features).
        response_instructions: feature-specific instructions describing the
            exact response shape wanted, appended to the user prompt.
        temperature / max_tokens: forwarded to the provider. `max_tokens` is
            a *floor request* — see `_MIN_JSON_MODE_TOKENS` above; the engine
            may request more than asked to reduce truncation risk, never less.
    """
    try:
        return _run(
            feature, context, instructions=instructions, user_question=user_question,
            response_instructions=response_instructions, temperature=temperature, max_tokens=max_tokens,
        )
    except Exception as exc:
        # Last-resort safety net: even a bug in this engine's own code (or
        # a provider behaving in some way we haven't anticipated) must
        # never propagate as an HTTP 500 — the API must always succeed.
        error_message = str(exc)
        logger.info("[AIEngine] feature=%s fallback=True reason=engine_internal_error error=%s", feature, error_message)
        _log_summary(feature, None, 0, 0, 0.0, retried=False, fallback=True, error=error_message)
        return AIEngineResult(success=False, used_ai=False, error=error_message)


def _run(
    feature: str,
    context: Dict[str, Any],
    *,
    instructions: str,
    user_question: Optional[str],
    response_instructions: str,
    temperature: float,
    max_tokens: Optional[int],
) -> AIEngineResult:
    status = ai_status()
    if not status["configured"]:
        logger.info(
            "[AIEngine] feature=%s fallback=True reason=not_configured provider=%s message=%s",
            feature, status.get("provider"), status.get("message"),
        )
        _log_summary(feature, None, 0, 0, 0.0, retried=False, fallback=True, error=status["message"])
        return AIEngineResult(success=False, used_ai=False, error=status["message"], provider=status.get("provider"))

    provider_name = status["provider"]
    model_name = _MODEL_BY_PROVIDER.get(provider_name, lambda: None)()
    logger.info("[AIEngine] feature=%s provider_selected=%s model=%s", feature, provider_name, model_name)

    system_prompt = build_system_prompt(feature, extra_instructions=instructions)
    user_prompt = build_user_prompt(context, user_question=user_question, response_instructions=response_instructions)
    prompt_tokens_est = _estimate_tokens(system_prompt + user_prompt)

    requested_max_tokens = max_tokens or settings.ai_max_tokens
    effective_max_tokens = max(requested_max_tokens, _MIN_JSON_MODE_TOKENS)

    provider = get_ai_provider()
    last_error_message: Optional[str] = None
    start = time.monotonic()

    for attempt in (1, 2):
        is_retry = attempt > 1
        logger.info(
            "[AIEngine] feature=%s attempt=%d prompt_sent=True prompt_chars=%d prompt_tokens_est=%d "
            "max_tokens=%d retry=%s",
            feature, attempt, len(user_prompt), prompt_tokens_est, effective_max_tokens, is_retry,
        )

        # `generation_error`/`is_transient` are plain values set inside the
        # except blocks below and read afterward — never the exception
        # object itself, which is never referenced outside its own block.
        raw_text: Optional[str] = None
        generation_error: Optional[str] = None
        is_transient = True
        try:
            raw_text = provider.generate(
                user_prompt, system=system_prompt, temperature=temperature,
                max_tokens=effective_max_tokens, json_mode=True,
            )
        except AIProviderNotConfiguredError as exc:
            # Not transient — a missing/invalid key won't fix itself on retry.
            error_message = str(exc)
            latency_ms = round((time.monotonic() - start) * 1000, 1)
            logger.info("[AIEngine] feature=%s fallback=True reason=not_configured error=%s", feature, error_message)
            _log_summary(
                feature, model_name, prompt_tokens_est, 0, latency_ms,
                retried=False, fallback=True, error=error_message,
            )
            return AIEngineResult(
                success=False, used_ai=False, error=error_message, provider=provider_name, model=model_name,
                latency_ms=latency_ms, prompt_tokens_est=prompt_tokens_est,
            )
        except AIGenerationError as exc:
            generation_error = str(exc)
        except Exception as exc:  # defensive — an AI hiccup must never crash the caller
            generation_error = str(exc)
            is_transient = False

        if generation_error is not None:
            last_error_message = generation_error
            will_retry = is_transient and attempt == 1
            logger.info(
                "[AIEngine] feature=%s attempt=%d error=%s will_retry=%s",
                feature, attempt, last_error_message, will_retry,
            )
            if will_retry:
                continue
            break

        # --- Generation succeeded: raw_text is a plain string. Parse it. ---
        latency_ms = round((time.monotonic() - start) * 1000, 1)
        response_tokens_est = _estimate_tokens(raw_text)
        logger.info(
            "[AIEngine] feature=%s response_received=True response_chars=%d "
            "response_tokens_est=%d latency_ms=%.1f retried=%s",
            feature, len(raw_text), response_tokens_est, latency_ms, is_retry,
        )

        parsed, was_repaired, parse_error = _parse_ai_json(raw_text)

        if parsed is None:
            # Malformed/truncated JSON that even the repair attempt couldn't
            # fix. Per this ticket: log the malformed response, log the
            # parsing exception, and return a clean failure — never raise.
            logger.info(
                "[AIEngine] feature=%s error=json_parse_failed detail=%s raw_response=%s",
                feature, parse_error, _preview(raw_text),
            )
            _log_summary(
                feature, model_name, prompt_tokens_est, response_tokens_est, latency_ms,
                retried=is_retry, fallback=True, error=f"json_parse_failed: {parse_error}",
            )
            return AIEngineResult(
                success=False, used_ai=True, raw_text=raw_text,
                error="AI response could not be parsed as JSON (it may have been truncated).",
                provider=provider_name, model=model_name, retried=is_retry, latency_ms=latency_ms,
                prompt_tokens_est=prompt_tokens_est, response_tokens_est=response_tokens_est,
            )

        if was_repaired:
            logger.info(
                "[AIEngine] feature=%s json_repair_applied=True original_parse_error=%s",
                feature, parse_error,
            )

        _log_summary(
            feature, model_name, prompt_tokens_est, response_tokens_est, latency_ms,
            retried=is_retry, fallback=False, error=None,
        )
        return AIEngineResult(
            success=True, used_ai=True, data=parsed, raw_text=raw_text,
            provider=provider_name, model=model_name, retried=is_retry, latency_ms=latency_ms,
            prompt_tokens_est=prompt_tokens_est, response_tokens_est=response_tokens_est,
        )

    # Both attempts failed (or a non-transient error broke out early).
    latency_ms = round((time.monotonic() - start) * 1000, 1)
    logger.info("[AIEngine] feature=%s fallback=True reason=exhausted_retries error=%s", feature, last_error_message)
    _log_summary(
        feature, model_name, prompt_tokens_est, 0, latency_ms,
        retried=True, fallback=True, error=last_error_message,
    )
    return AIEngineResult(
        success=False, used_ai=False, error=last_error_message, provider=provider_name, model=model_name,
        retried=True, latency_ms=latency_ms, prompt_tokens_est=prompt_tokens_est,
    )
