"""Business Health Score endpoint — weighted quality/reliability scoring."""
from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.health_score import HealthScoreResponse
from app.services import analysis_bundle, dataset_service, health_score_service

router = APIRouter(prefix="/health-score", tags=["health-score"])


class FilterRequest(BaseModel):
    filters: Optional[Dict[str, Any]] = None


@router.post("/{dataset_id}", response_model=HealthScoreResponse)
def get_health_score(
    dataset_id: str,
    body: FilterRequest = FilterRequest(),
    db: Session = Depends(get_db),
):
    """Compute the Business Health Score. Body may contain a `filters` object
    (same shape as /visualize/{id}/auto) to score the currently-filtered slice."""
    ds = dataset_service.get_dataset(db, dataset_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    df = dataset_service.load_dataframe(ds)
    analysis = analysis_bundle.get_analysis_bundle(dataset_id, df, body.filters)
    # Reuse the bundle's filtered frame + precomputed analysis so the expensive
    # detective / profiling work is not repeated per request.
    return health_score_service.compute_health_score(
        analysis["df"],
        stats=analysis["stats"],
        profiles=analysis["profiles"],
        groups=analysis["groups"],
        insights=analysis["insights"],
    )
