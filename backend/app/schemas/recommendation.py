"""Pydantic schemas for the AI Recommendations Engine."""
from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel

Priority = Literal["Low", "Medium", "High", "Critical"]


class RecommendationMetric(BaseModel):
    label: str
    value: str


class RecommendationEvidence(BaseModel):
    related_chart_id: Optional[str] = None
    metrics: List[RecommendationMetric] = []
    columns: List[str] = []


class Recommendation(BaseModel):
    id: str
    title: str
    summary: str
    explanation: str
    why_generated: str
    expected_impact: str
    confidence: int
    priority: Priority
    category: str
    section: str
    next_action: str
    evidence: RecommendationEvidence


class RecommendationsResponse(BaseModel):
    count: int
    recommendations: List[Recommendation]
