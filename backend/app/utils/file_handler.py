"""File I/O helpers — read uploaded CSV / Excel into pandas DataFrames."""
from __future__ import annotations

from pathlib import Path

import pandas as pd

ALLOWED_EXT = {".csv", ".xlsx", ".xls"}


class UnsupportedFileType(Exception):
    """Raised when the uploaded file extension is not supported."""


def validate_extension(filename: str) -> str:
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXT:
        raise UnsupportedFileType(
            f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXT))}"
        )
    return ext


def read_dataframe(path: Path) -> pd.DataFrame:
    """Load a CSV or Excel file into a DataFrame with sensible defaults."""
    ext = path.suffix.lower()
    if ext == ".csv":
        # Try utf-8, fall back to latin-1 for legacy exports
        try:
            return pd.read_csv(path)
        except UnicodeDecodeError:
            return pd.read_csv(path, encoding="latin-1")
    if ext in (".xlsx", ".xls"):
        return pd.read_excel(path)
    raise UnsupportedFileType(f"Cannot read file: {path.name}")
