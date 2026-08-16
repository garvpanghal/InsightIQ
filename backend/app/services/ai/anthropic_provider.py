"""Anthropic provider — optional alternative to Gemini.

Not installed by default (Gemini is InsightIQ's default free-tier provider).
To use Anthropic instead: `pip install anthropic`, set ANTHROPIC_API_KEY in
backend/.env, and set AI_PROVIDER=anthropic. No business logic changes
needed — this class implements the same `AIProvider` interface as Gemini.
"""
from __future__ import annotations

from typing import Optional

from app.core.config import settings

from .base import AIProvider
from .exceptions import AIGenerationError, AIProviderNotConfiguredError

_SETUP_MESSAGE = (
    "Anthropic API key is not configured. Set ANTHROPIC_API_KEY in backend/.env "
    "(see backend/.env.example) and restart the server."
)


class AnthropicProvider(AIProvider):
    name = "anthropic"

    def __init__(self) -> None:
        self._api_key = settings.anthropic_api_key
        self._model_name = settings.anthropic_model
        self._client = None
        if self._api_key:
            try:
                from anthropic import Anthropic

                self._client = Anthropic(api_key=self._api_key)
            except ImportError as e:
                raise AIGenerationError(
                    "The 'anthropic' package is not installed. Run: pip install anthropic"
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

        # Anthropic has no dedicated JSON mode — ask for it explicitly instead.
        effective_prompt = f"{prompt}\n\nRespond with valid JSON only, no other text." if json_mode else prompt

        try:
            response = self._client.messages.create(
                model=self._model_name,
                max_tokens=max_tokens,
                temperature=temperature,
                system=system or "",
                messages=[{"role": "user", "content": effective_prompt}],
            )
            if not response.content:
                raise AIGenerationError("Anthropic returned an empty response.")
            return response.content[0].text
        except (AIProviderNotConfiguredError, AIGenerationError):
            raise
        except Exception as e:
            raise AIGenerationError(f"Anthropic generation failed: {e}") from e
