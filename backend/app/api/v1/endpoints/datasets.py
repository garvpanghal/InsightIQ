"""Dataset endpoints — upload, list, detail, preview, delete."""
from __future__ import annotations

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.schemas.dataset import (
    DatasetDetail,
    DatasetPreview,
    DatasetSummary,
    UploadResponse,
)
from app.services import analysis_bundle, dataset_service
from app.utils.file_handler import UnsupportedFileType

router = APIRouter(prefix="/datasets", tags=["datasets"])


@router.post("/upload", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Upload a CSV or Excel file. Returns the new dataset id + basic shape info."""
    content = await file.read()
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds {settings.max_upload_mb} MB limit",
        )
    try:
        ds = dataset_service.save_upload(db, file.filename or "upload", content)
    except UnsupportedFileType as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:  # pragma: no cover — surface parser errors cleanly
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {e}")

    return UploadResponse(id=ds.id, name=ds.name, rows=ds.rows, columns=ds.columns)


@router.get("", response_model=list[DatasetSummary])
def list_all(db: Session = Depends(get_db)):
    return dataset_service.list_datasets(db)


@router.get("/{dataset_id}", response_model=DatasetDetail)
def get_detail(dataset_id: str, db: Session = Depends(get_db)):
    ds = dataset_service.get_dataset(db, dataset_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    df = dataset_service.load_dataframe(ds)
    # Reuse the shared analysis bundle so profiling runs once per dataset,
    # not once for this endpoint and again for health/exec/recommendations.
    analysis = analysis_bundle.get_analysis_bundle(dataset_id, df, filters=None)
    if analysis["stats"] is None:
        # Empty dataset edge case — fall back to the original builder so the
        # response shape (and zeroed stats) is unchanged.
        return dataset_service.build_detail(ds)
    return {
        "id": ds.id,
        "name": ds.name,
        "original_filename": ds.original_filename,
        "file_size": ds.file_size,
        "created_at": ds.created_at,
        "stats": analysis["stats"],
        "columns_profile": analysis["profiles"],
    }


@router.get("/{dataset_id}/preview", response_model=DatasetPreview)
def preview(
    dataset_id: str,
    rows: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    ds = dataset_service.get_dataset(db, dataset_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return dataset_service.build_preview(ds, rows=rows)


@router.delete("/{dataset_id}", status_code=204)
def delete(dataset_id: str, db: Session = Depends(get_db)):
    ok = dataset_service.delete_dataset(db, dataset_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Dataset not found")
