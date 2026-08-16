"""Pydantic schemas for the Business Health Score feature."""
from __future__ import annotations

from typing import Any, Dict, List, Literal

from pydantic import BaseModel

Status = Literal["Excellent", "Good", "Fair", "Poor"]


class ScoreFactor(BaseModel):
    label: str
    detail: str
    impact: int  # negative points deducted from that sub-score


class SubScore(BaseModel):
    key: str
    label: str
    score: int
    weight: float
    status: Status
    factors: List[ScoreFactor]


class HealthScoreResponse(BaseModel):
    overall_score: int
    status: Status
    sub_scores: List[SubScore]
    top_factors: List[ScoreFactor]
    suggestions: List[str]
