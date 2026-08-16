"""Pydantic schemas for the Data Detective feature."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel


class InsightCard(BaseModel):
    """A single automatically-detected finding about the dataset."""
    id: str
    title: str
    category: str
    severity: Literal["Low", "Medium", "High"]
    explanation: str
    why_it_matters: str
    suggested_action: str
    chart: Optional[Dict[str, Any]] = None  # ChartSpec-shaped: {id, title, kind, figure}


class DetectiveResponse(BaseModel):
    count: int
    insights: List[InsightCard]
