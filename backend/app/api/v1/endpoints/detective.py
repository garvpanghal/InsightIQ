"""Data Detective endpoints — automatic anomaly & pattern detection."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.detective import DetectiveResponse
from app.services import analysis_bundle, dataset_service

router = APIRouter(prefix="/detective", tags=["detective"])


@router.get("/{dataset_id}", response_model=DetectiveResponse)
def get_detective_insights(dataset_id: str, db: Session = Depends(get_db)):
    """Run automatic analysis and return severity-ranked insight cards."""
    ds = dataset_service.get_dataset(db, dataset_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    df = dataset_service.load_dataframe(ds)
    # Reuse the shared analysis bundle's Data Detective pass (no filters for
    # the detective view) so it is computed once, not once per endpoint.
    analysis = analysis_bundle.get_analysis_bundle(dataset_id, df, filters=None)
    insights = analysis["insights"]
    return {"count": len(insights), "insights": insights}
