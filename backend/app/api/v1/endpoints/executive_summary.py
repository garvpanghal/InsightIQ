"""Executive Summary endpoint — automatic business narrative for a dataset."""
from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.cache import result_cache
from app.core.database import get_db
from app.schemas.executive_summary import ExecutiveSummaryResponse
from app.services import analysis_bundle, dataset_service, executive_summary_service

router = APIRouter(prefix="/executive-summary", tags=["executive-summary"])

# Result-cache feature key. The cache is keyed by (dataset_id, filters) and
# invalidated wholesale when the dataset is deleted (see
# ``dataset_service.delete_dataset``). Because datasets are immutable once
# uploaded, a cached response is always current for the same filter slice.
_CACHE_FEATURE = "executive_summary"


class FilterRequest(BaseModel):
    filters: Optional[Dict[str, Any]] = None
    # When false, returns only the fast deterministic summary (no AI call) —
    # used by the frontend to render immediately and upgrade in place later.
    use_ai: bool = True


@router.post("/{dataset_id}", response_model=ExecutiveSummaryResponse)
def get_executive_summary(
    dataset_id: str,
    body: FilterRequest = FilterRequest(),
    db: Session = Depends(get_db),
):
    """Generate the Executive Summary. Body may contain a `filters` object
    (same shape as /visualize/{id}/auto) to summarize the currently-filtered slice.

    AI-enhanced results are cached per (dataset_id, filters) so repeated
    requests during a session skip both the deterministic analysis and the
    (slow) AI call. Deterministic results (``use_ai=false``) are cheap because
    the shared analysis bundle is cached separately, and are not stored.
    """
    # Cache hit — return the stored AI-enhanced response verbatim.
    if body.use_ai:
        cached = result_cache.get(dataset_id, _CACHE_FEATURE, body.filters)
        if cached is not None:
            return cached

    ds = dataset_service.get_dataset(db, dataset_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    df = dataset_service.load_dataframe(ds)
    analysis = analysis_bundle.get_analysis_bundle(dataset_id, df, body.filters)
    result = executive_summary_service.generate_executive_summary(
        df, filters=body.filters, analysis=analysis, use_ai=body.use_ai,
    )
    if body.use_ai:
        result_cache.set(dataset_id, _CACHE_FEATURE, body.filters, result)
    return result
