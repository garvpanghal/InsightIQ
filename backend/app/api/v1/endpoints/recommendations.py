"""AI Recommendations endpoint — actionable, business-framed suggestions for a dataset."""
from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.recommendation import RecommendationsResponse
from app.services import analysis_bundle, dataset_service, recommendation_service

router = APIRouter(prefix="/recommendations", tags=["recommendations"])


class FilterRequest(BaseModel):
    filters: Optional[Dict[str, Any]] = None
    # When false, returns the fast deterministic recommendations only (no AI) —
    # used by the frontend to render immediately and upgrade in place later.
    use_ai: bool = True


@router.post("/{dataset_id}", response_model=RecommendationsResponse)
def get_recommendations(
    dataset_id: str,
    body: FilterRequest = FilterRequest(),
    db: Session = Depends(get_db),
):
    """Generate recommendations. Body may contain a `filters` object (same
    shape as /visualize/{id}/auto) to base recommendations on the
    currently-filtered slice."""
    ds = dataset_service.get_dataset(db, dataset_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    df = dataset_service.load_dataframe(ds)
    analysis = analysis_bundle.get_analysis_bundle(dataset_id, df, body.filters)
    return recommendation_service.generate_recommendations(
        df, filters=body.filters, analysis=analysis, use_ai=body.use_ai,
    )
