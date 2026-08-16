"""Pydantic schemas for dataset-related API responses."""
from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class DatasetSummary(BaseModel):
    """Lightweight dataset entry for lists."""
    id: str
    name: str
    original_filename: str
    rows: int
    columns: int
    file_size: int
    created_at: datetime

    class Config:
        from_attributes = True


class ColumnProfile(BaseModel):
    name: str
    dtype: str                      # "numeric" | "categorical" | "datetime" | "text" | "boolean"
    raw_dtype: str                  # original pandas dtype
    missing: int
    missing_pct: float
    unique: int
    sample_values: List[Any] = Field(default_factory=list)
    # numeric-only stats
    min: Optional[float] = None
    max: Optional[float] = None
    mean: Optional[float] = None
    std: Optional[float] = None


class DatasetStats(BaseModel):
    """Aggregate statistics shown on the dashboard overview."""
    rows: int
    columns: int
    numeric_columns: int
    categorical_columns: int
    datetime_columns: int
    missing_values: int
    missing_cells_pct: float
    duplicate_rows: int
    memory_bytes: int
    memory_human: str


class DatasetDetail(BaseModel):
    id: str
    name: str
    original_filename: str
    file_size: int
    created_at: datetime
    stats: DatasetStats
    columns_profile: List[ColumnProfile]


class DatasetPreview(BaseModel):
    columns: List[str]
    rows: List[Dict[str, Any]]
    total_rows: int
    returned_rows: int


class UploadResponse(BaseModel):
    id: str
    name: str
    rows: int
    columns: int
    message: str = "Dataset uploaded successfully"
