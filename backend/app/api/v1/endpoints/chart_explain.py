"""Explain Chart endpoint — dynamic, data-grounded explanation for a single chart."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.chart_explain import ChartExplainRequest, ChartExplainResponse
from app.services import analysis_bundle, chart_explain_service, dataset_service

router = APIRouter(prefix="/explain-chart", tags=["explain-chart"])


@router.post("/{dataset_id}", response_model=ChartExplainResponse)
def explain_chart(dataset_id: str, body: ChartExplainRequest, db: Session = Depends(get_db)):
    """Explain the data behind one chart. `kind`/`columns` come from the
    chart's own spec (see /visualize/{id}/auto), so this explains exactly
    what's rendered — including the currently-applied filters."""
    ds = dataset_service.get_dataset(db, dataset_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    df = dataset_service.load_dataframe(ds)
    analysis = analysis_bundle.get_analysis_bundle(dataset_id, df, body.filters)
    return chart_explain_service.explain_chart(
        df, kind=body.kind, columns=body.columns, filters=body.filters,
        analysis=analysis, use_ai=body.use_ai,
    )
