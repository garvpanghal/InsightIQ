"""Pydantic schema for the AI provider status endpoint."""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel


class AIStatusResponse(BaseModel):
    provider: Optional[str]
    configured: bool
    message: str
