"""OpenAI provider — optional alternative to Gemini.

Not installed by default (Gemini is InsightIQ's default free-tier provider).
To use OpenAI instead: `pip install openai`, set OPENAI_API_KEY in
backend/.env, and set AI_PROVIDER=openai. No business logic changes needed —
this class implements the same `AIProvider` interface as Gemini.
"""
from __future__ import annotations

from typing import Optional

from app.core.config import settings

from .base import AIProvider
from .exceptions import AIGenerationError, AIProviderNotConfiguredError

_SETUP_MESSAGE = (
    "OpenAI API key is not configured. Set OPENAI_API_KEY in backend/.env "
    "(see backend/.env.example) and restart the server."
)


class OpenAIProvider(AIProvider):
    name = "openai"

    def __init__(self) -> None:
        self._api_key = settings.openai_api_key
        self._model_name = settings.openai_model
        self._client = None
        if self._api_key:
            try:
                from openai import OpenAI

                self._client = OpenAI(api_key=self._api_key)
            except ImportError as e:
                raise AIGenerationError(
                    "The 'openai' package is not installed. Run: pip install openai"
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

        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})

        try:
            response = self._client.chat.completions.create(
                model=self._model_name,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
                response_format={"type": "json_object"} if json_mode else None,
            )
            content = response.choices[0].message.content
            if not content:
                raise AIGenerationError("OpenAI returned an empty response.")
            return content
        except (AIProviderNotConfiguredError, AIGenerationError):
            raise
        except Exception as e:
            raise AIGenerationError(f"OpenAI generation failed: {e}") from e
