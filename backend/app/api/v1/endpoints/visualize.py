"""Visualization endpoints — auto chart generation + filter options."""
from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services import dataset_service, viz_service

router = APIRouter(prefix="/visualize", tags=["visualize"])


class FilterRequest(BaseModel):
    filters: Optional[Dict[str, Any]] = None


@router.get("/{dataset_id}/options")
def get_filter_options(dataset_id: str, db: Session = Depends(get_db)):
    """Return which columns can be filtered and their value ranges."""
    ds = dataset_service.get_dataset(db, dataset_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    df = dataset_service.load_dataframe(ds)
    return viz_service.filter_options(df)


@router.post("/{dataset_id}/auto")
def auto_charts(
    dataset_id: str,
    body: FilterRequest = FilterRequest(),
    db: Session = Depends(get_db),
):
    """Generate charts. Body may contain a `filters` object to slice the data."""
    ds = dataset_service.get_dataset(db, dataset_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    df = dataset_service.load_dataframe(ds)
    charts = viz_service.auto_visualize(df, filters=body.filters)
    return {"count": len(charts), "charts": charts}
