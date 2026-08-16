"""AIProvider — the interface every AI backend implements.

Business logic (Executive Summary, Explain Chart, AI Recommendations, Chat
with Dataset, and anything future) should depend only on this interface via
`app.services.ai.get_ai_provider()` — never on a specific SDK. Swapping
Gemini for OpenAI, Anthropic, or a local model is then a config change
(`AI_PROVIDER` env var) plus implementing this interface once; no calling
code needs to change.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Optional


class AIProvider(ABC):
    """A minimal, provider-agnostic text-generation interface.

    Deliberately small: a single `generate()` call covers everything the
    current and near-term features need (narrative generation, structured
    JSON generation via `json_mode`, and conversational prompts via
    `system` + `prompt`). Providers that support richer APIs (tool use,
    streaming, multi-turn chat state) can still implement this interface by
    composing conversation history into `prompt` — callers that need more
    should extend this interface deliberately, not bypass it.
    """

    #: Short machine-readable name, e.g. "gemini", "openai", "anthropic".
    name: str = "base"

    @abstractmethod
    def is_configured(self) -> bool:
        """Whether this provider has the credentials it needs to run.

        Callers should check this (or use `app.services.ai.ai_status()`)
        before calling `generate()` so they can show a helpful setup message
        instead of letting an exception bubble up to the user.
        """
        raise NotImplementedError

    @abstractmethod
    def generate(
        self,
        prompt: str,
        system: Optional[str] = None,
        *,
        temperature: float = 0.4,
        max_tokens: int = 1024,
        json_mode: bool = False,
    ) -> str:
        """Generate text from a prompt.

        Args:
            prompt: The user/task prompt.
            system: Optional system instruction (persona, constraints, output format).
            temperature: Sampling temperature (0 = deterministic, higher = more varied).
            max_tokens: Upper bound on generated output length.
            json_mode: If True, ask the provider to return valid JSON (when supported).

        Raises:
            AIProviderNotConfiguredError: if credentials are missing.
            AIGenerationError: if the underlying provider call fails.
        """
        raise NotImplementedError
