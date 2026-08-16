"""Pydantic schemas for the Executive Summary feature."""
from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel


class SummarySection(BaseModel):
    key: str
    title: str
    paragraphs: List[str] = []
    items: List[str] = []


class SummaryHighlights(BaseModel):
    records: int
    variables: int
    quality_score: int
    quality_status: Literal["Excellent", "Good", "Fair", "Poor"]
    primary_measure: Optional[str] = None
    primary_dimension: Optional[str] = None


class ExecutiveSummaryResponse(BaseModel):
    highlights: SummaryHighlights
    sections: List[SummarySection]
    ai_generated: bool = False
    dataset_title: str = ""
    dataset_description: str = ""
