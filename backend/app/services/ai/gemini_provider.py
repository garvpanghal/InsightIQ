"""Google Gemini provider — the default AI backend for InsightIQ.

Chosen as the default because Gemini's free tier is generous enough for a
project like this to run AI-powered features without a paid plan. Get a key
at https://aistudio.google.com/apikey and set GEMINI_API_KEY in backend/.env
(see backend/.env.example).

Uses the `google-genai` SDK (the current, actively-maintained Gemini client
— the older `google-generativeai` package is deprecated upstream).
"""
from __future__ import annotations

from typing import Any, Optional

from app.core.config import settings

from .base import AIProvider
from .exceptions import AIGenerationError, AIProviderNotConfiguredError

_SETUP_MESSAGE = (
    "Gemini API key is not configured. Get a free key at "
    "https://aistudio.google.com/apikey, then set GEMINI_API_KEY in backend/.env "
    "(copy backend/.env.example if you don't have a .env yet) and restart the server."
)

# Network calls fail closed rather than hanging indefinitely if Gemini is
# unreachable (proxy/firewall issues, outages, etc.).
_REQUEST_TIMEOUT_MS = 30_000


def _extract_text(response: Any) -> str:
    """Extract the model's text output from a google-genai response.

    WHY THIS EXISTS
    ----------------
    `response.text` is a convenience property that concatenates the text of
    every part in the first candidate — but the SDK's own implementation
    returns `None` (not an empty string) whenever none of those parts
    contain a plain string `.text`. That happens with newer models that can
    return a `thought_signature` part (encrypted metadata about the model's
    internal reasoning) alongside — or, in some responses, *instead of* — an
    actual text part. When this occurs, the SDK logs a warning:

        Warning: there are non-text parts in the response: ['thought_signature']

    but does NOT raise — it just silently returns `None` from `.text`. Every
    caller in this codebase (the AI Engine, in particular) expects
    `generate()` to always return a string, so `response.text` being `None`
    surfaced downstream as `TypeError: object of type 'NoneType' has no len()`
    instead of a clear, catchable error at the source.

    HOW THE FALLBACK WORKS
    ----------------------
    If `response.text` is empty/None, we walk the response by hand: for each
    candidate, for each part in `candidate.content.parts`, we take
    `part.text` when it's a real string AND the part isn't flagged
    `part.thought = True` (an internal reasoning trace, not the answer the
    user should see) — mirroring what `response.text` does internally, but
    surfaced explicitly instead of collapsing to `None`. Any part that has
    no usable `.text` (e.g. one that's only a `thought_signature`, a
    function call, executable code, etc.) is simply skipped rather than
    causing an error — this is precisely how "non-text parts" are meant to
    be ignored.

    WHY THIS SUPPORTS OLDER *AND* NEWER SDK VERSIONS
    -------------------------------------------------
    Every attribute below is read with `getattr(obj, name, None)` rather
    than direct attribute access (`obj.name`). That means:
      - Older SDK responses that don't have a `thought` field on parts at
        all simply behave as if `thought` is always False — still correct.
      - Future SDK responses that add fields we've never seen (the next
        `thought_signature`-like addition) are automatically ignored rather
        than raising an `AttributeError`, because we only ever look for the
        two fields we specifically know how to use (`text`, `thought`) and
        silently skip everything else — exactly like `response.text` does,
        just without swallowing the failure case into `None`.
    This function never returns `None`: if no usable text exists anywhere
    in the response, it raises `AIGenerationError` instead, so the existing,
    unmodified retry/fallback handling in the AI Engine (which already
    expects `AIGenerationError`, not a `TypeError`) takes over correctly.
    """
    # Fast path: works for the large majority of responses and is the SDK's
    # own recommended way to read a response's text.
    text = getattr(response, "text", None)
    if text:
        return text

    # Fallback path: response.text was None/empty — walk the structure by
    # hand rather than trusting the convenience property.
    candidates = getattr(response, "candidates", None) or []
    for candidate in candidates:
        content = getattr(candidate, "content", None)
        parts = getattr(content, "parts", None) or []
        collected = []
        for part in parts:
            part_text = getattr(part, "text", None)
            if not isinstance(part_text, str) or not part_text:
                continue  # non-text part (thought_signature, function_call, etc.) — ignore
            if bool(getattr(part, "thought", False)):
                continue  # internal reasoning trace, not the actual answer — ignore
            collected.append(part_text)
        if collected:
            return "".join(collected)  # first candidate with usable text wins

    # Nothing usable anywhere in the response. Never return None here —
    # raise so the caller's existing error handling (which already expects
    # AIGenerationError) can retry/fall back correctly instead of crashing
    # on a TypeError further down the call stack.
    raise AIGenerationError("Gemini returned no textual response.")


class GeminiProvider(AIProvider):
    name = "gemini"

    def __init__(self) -> None:
        self._api_key = settings.gemini_api_key
        self._model_name = settings.gemini_model
        self._client = None
        if self._api_key:
            try:
                from google import genai
                from google.genai import types

                self._client = genai.Client(
                    api_key=self._api_key,
                    http_options=types.HttpOptions(timeout=_REQUEST_TIMEOUT_MS),
                )
            except ImportError as e:
                raise AIGenerationError(
                    "The 'google-genai' package is not installed. "
                    "Run: pip install -r backend/requirements.txt"
                ) from e

    def is_configured(self) -> bool:
        return self._client is not None

    def generate(
        self,
        prompt: str,
        system: Optional[str] = None,
        *,
        temperature: float = 0.4,
        max_tokens: int = 1024,
        json_mode: bool = False,
    ) -> str:
        if not self.is_configured():
            raise AIProviderNotConfiguredError(_SETUP_MESSAGE)

        from google.genai import types

        config = types.GenerateContentConfig(
            system_instruction=system,
            temperature=temperature,
            max_output_tokens=max_tokens,
            response_mime_type="application/json" if json_mode else None,
        )

        try:
            response = self._client.models.generate_content(
                model=self._model_name,
                contents=prompt,
                config=config,
            )
            return _extract_text(response)
        except (AIProviderNotConfiguredError, AIGenerationError):
            raise
        except Exception as e:  # network errors, rate limits, malformed responses, etc.
            raise AIGenerationError(f"Gemini generation failed: {e}") from e
