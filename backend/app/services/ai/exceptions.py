"""Exceptions for the AI service layer.

Callers should catch these specifically (rather than a bare `Exception`) so
missing configuration and transient provider failures can be surfaced as
helpful, actionable messages instead of crashing the request.
"""
from __future__ import annotations


class AIProviderError(Exception):
    """Base class for all AI service layer errors."""


class AIProviderNotConfiguredError(AIProviderError):
    """Raised when a provider is selected but lacks required credentials.

    Endpoints should catch this and return a friendly 503 with the message
    below (which already includes setup instructions) rather than a 500.
    """


class AIGenerationError(AIProviderError):
    """Raised when a configured provider's API call fails (network error,
    invalid response, rate limit, etc.)."""
