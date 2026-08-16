"""Pydantic schemas for the Explain Chart feature."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel


class ChartExplainRequest(BaseModel):
    kind: str
    columns: Dict[str, Any] = {}
    filters: Optional[Dict[str, Any]] = None
    # When false, returns the fast deterministic explanation only (no AI).
    use_ai: bool = True


class ChartExplainResponse(BaseModel):
    overview: str
    key_findings: List[str]
    business_interpretation: str
    potential_risks: List[str]
    recommendations: List[str]
    confidence: Literal["Low", "Medium", "High"]
    confidence_reason: str
