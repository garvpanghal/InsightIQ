"""Dataset business logic — upload, list, profile, preview."""
from __future__ import annotations

import math
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from app.core.cache import df_cache, invalidate_dataset
from app.core.config import settings
from app.models.dataset import Dataset
from app.utils.file_handler import read_dataframe, validate_extension
from app.utils.profiler import compute_stats, profile_all


def _json_safe(value: Any) -> Any:
    """Convert a value to something JSON-serializable (NaN/Inf → None)."""
    if value is None:
        return None
    if isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            return None
        return value
    if isinstance(value, (np.floating,)):
        f = float(value)
        return None if math.isnan(f) or math.isinf(f) else f
    if isinstance(value, (np.integer,)):
        return int(value)
    if isinstance(value, (np.bool_,)):
        return bool(value)
    if isinstance(value, pd.Timestamp):
        return value.isoformat()
    return value


def save_upload(db: Session, filename: str, content: bytes) -> Dataset:
    """Persist an uploaded file to disk and create a Dataset row."""
    validate_extension(filename)

    dataset_id = uuid.uuid4().hex
    ext = Path(filename).suffix.lower()
    stored_path = settings.raw_dir / f"{dataset_id}{ext}"
    stored_path.write_bytes(content)

    # Load once to capture shape metadata
    df = read_dataframe(stored_path)

    ds = Dataset(
        id=dataset_id,
        name=Path(filename).stem,
        original_filename=filename,
        file_path=str(stored_path),
        file_size=len(content),
        rows=int(df.shape[0]),
        columns=int(df.shape[1]),
        created_at=datetime.now(timezone.utc),
    )
    db.add(ds)
    db.commit()
    db.refresh(ds)
    return ds


def list_datasets(db: Session) -> List[Dataset]:
    return db.query(Dataset).order_by(Dataset.created_at.desc()).all()


def get_dataset(db: Session, dataset_id: str) -> Optional[Dataset]:
    return db.query(Dataset).filter(Dataset.id == dataset_id).first()


def delete_dataset(db: Session, dataset_id: str) -> bool:
    ds = get_dataset(db, dataset_id)
    if not ds:
        return False
    try:
        Path(ds.file_path).unlink(missing_ok=True)
    except OSError:
        pass
    db.delete(ds)
    db.commit()
    # Evict everything cached for this dataset — the parsed DataFrame, any
    # shared analysis bundle, and any computed results (e.g. AI Executive
    # Summary) must not outlive it.
    invalidate_dataset(dataset_id)
    return True


def load_dataframe(ds: Dataset) -> pd.DataFrame:
    """Load a dataset's DataFrame from disk, cached in-process per dataset.

    Parsing the file is the most expensive operation in the backend; the cache
    (see ``app.core.cache``) ensures the ~8 requests a dashboard fires share a
    single parse. The cache is keyed by dataset id and invalidated on delete,
    and each entry is fingerprint-checked against the file on disk so a
    replaced file is re-parsed instead of serving stale data.
    """
    path = Path(ds.file_path)
    cached = df_cache.get(ds.id, path)
    if cached is not None:
        return cached
    df = read_dataframe(path)
    df_cache.set(ds.id, df, path)
    return df


def build_detail(ds: Dataset) -> Dict[str, Any]:
    """Full dashboard payload: aggregate stats + per-column profiles."""
    df = load_dataframe(ds)
    return {
        "id": ds.id,
        "name": ds.name,
        "original_filename": ds.original_filename,
        "file_size": ds.file_size,
        "created_at": ds.created_at,
        "stats": compute_stats(df),
        "columns_profile": profile_all(df),
    }


def build_preview(ds: Dataset, rows: int = 50) -> Dict[str, Any]:
    """Return a JSON-safe sample of the dataset for table preview."""
    df = load_dataframe(ds)
    head = df.head(rows)
    records: List[Dict[str, Any]] = []
    for _, row in head.iterrows():
        records.append({col: _json_safe(row[col]) for col in df.columns})
    return {
        "columns": [str(c) for c in df.columns],
        "rows": records,
        "total_rows": int(df.shape[0]),
        "returned_rows": len(records),
    }
