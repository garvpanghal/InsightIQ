"""AI provider status endpoint — for graceful degradation.

Lets the frontend check whether AI-powered features are available (and
which provider is configured) before showing them, instead of discovering
via a failed request. Always returns 200 — "not configured" is a normal,
expected state, not an error.
"""
from __future__ import annotations

from fastapi import APIRouter

from app.schemas.ai_status import AIStatusResponse
from app.services.ai import ai_status

router = APIRouter(prefix="/ai", tags=["ai"])


@router.get("/status", response_model=AIStatusResponse)
def get_ai_status():
    return ai_status()
