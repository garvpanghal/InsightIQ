"""AI provider factory — the single place that knows which providers exist.

Business logic should never import a specific provider class directly. It
should call `get_ai_provider()` and program against the `AIProvider`
interface, or call `ai_status()` to check availability before generating.
"""
from __future__ import annotations

from functools import lru_cache
from typing import Dict, Type

from app.core.config import settings

from .base import AIProvider
from .exceptions import AIProviderError

# Registry of available providers, keyed by the AI_PROVIDER config value.
# To add a new provider: implement AIProvider in a new module, then add one
# line here. No other file needs to change.
_PROVIDER_REGISTRY: Dict[str, str] = {
    "gemini": "app.services.ai.gemini_provider.GeminiProvider",
    "openai": "app.services.ai.openai_provider.OpenAIProvider",
    "anthropic": "app.services.ai.anthropic_provider.AnthropicProvider",
}


def _import_provider_class(dotted_path: str) -> Type[AIProvider]:
    module_path, class_name = dotted_path.rsplit(".", 1)
    import importlib

    module = importlib.import_module(module_path)
    return getattr(module, class_name)


@lru_cache
def get_ai_provider() -> AIProvider:
    """Return the configured AI provider (selected via the AI_PROVIDER setting).

    Provider classes are imported lazily so that, e.g., selecting "openai"
    without installing the `openai` package only fails when that provider
    is actually requested — not at application startup.
    """
    provider_key = (settings.ai_provider or "gemini").strip().lower()
    dotted_path = _PROVIDER_REGISTRY.get(provider_key)
    if not dotted_path:
        raise AIProviderError(
            f"Unknown AI_PROVIDER '{provider_key}'. Supported providers: "
            f"{', '.join(_PROVIDER_REGISTRY)}."
        )
    provider_cls = _import_provider_class(dotted_path)
    return provider_cls()


def ai_status() -> dict:
    """A safe, exception-free status check — always returns a dict, never raises.

    Use this anywhere a user-facing "is AI available?" check is needed
    (e.g. before enabling a chat input, or for a status endpoint) instead of
    calling `get_ai_provider().generate(...)` speculatively.
    """
    try:
        provider = get_ai_provider()
    except AIProviderError as e:
        return {"provider": settings.ai_provider, "configured": False, "message": str(e)}

    if provider.is_configured():
        return {
            "provider": provider.name,
            "configured": True,
            "message": f"AI features are ready ({provider.name}).",
        }
    return {
        "provider": provider.name,
        "configured": False,
        "message": (
            f"AI features require a '{provider.name}' API key. "
            f"See backend/.env.example for setup instructions."
        ),
    }
