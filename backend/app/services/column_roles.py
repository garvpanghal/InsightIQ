"""Column-role inference — which columns play which business role.

Several features (Executive Summary, Recommendations, the shared analysis
bundle) need to know which numeric column is the business "measure", which
categorical column is the primary "dimension" / "segment". These heuristics
live here so every feature infers roles identically instead of each carrying
its own copy.

Pure, stateless: ``(DataFrame, groups)`` in, column name (or None) out.
"""
from __future__ import annotations

from typing import Dict, List, Optional

import pandas as pd

_MEASURE_KEYWORDS = ["revenue", "sales", "amount", "price", "total", "income",
                     "profit", "value", "cost", "spend", "quantity"]
_DIMENSION_KEYWORDS = ["category", "product", "department", "channel", "region",
                       "group", "type"]
_SEGMENT_KEYWORDS = ["segment", "customer", "client", "persona", "tier", "user"]


def _looks_like_identifier(series: pd.Series, name: str) -> bool:
    """Heuristic: sequential unique integers or an *_id-style name -> not a business measure."""
    name_l = name.lower()
    if name_l in ("id", "index") or name_l.endswith("_id") or name_l == "idx":
        return True
    if pd.api.types.is_integer_dtype(series) and series.nunique(dropna=True) == len(series.dropna()):
        return True
    return False


def find_measure_column(df: pd.DataFrame, groups: Dict[str, List[str]]) -> Optional[str]:
    """Pick the numeric column that reads as the primary business measure."""
    numeric = groups["numeric"]
    if not numeric:
        return None
    for col in numeric:
        if any(k in col.lower() for k in _MEASURE_KEYWORDS):
            return col
    candidates = [c for c in numeric if not _looks_like_identifier(df[c], c)]
    pool = candidates or numeric
    return max(pool, key=lambda c: float(df[c].abs().sum()))


def find_dimension_column(df: pd.DataFrame, groups: Dict[str, List[str]]) -> Optional[str]:
    """Pick the categorical column that segments the dataset by category/product/region."""
    cats = groups["categorical"]
    if not cats:
        return None
    for col in cats:
        if any(k in col.lower() for k in _DIMENSION_KEYWORDS):
            return col
    mid_cardinality = [c for c in cats if 2 <= df[c].nunique(dropna=True) <= 20]
    return (mid_cardinality or cats)[0]


def find_segment_column(df: pd.DataFrame, groups: Dict[str, List[str]], exclude: Optional[str]) -> Optional[str]:
    """Pick a second categorical column that reads as a customer/segment grouping."""
    for col in groups["categorical"]:
        if col == exclude:
            continue
        if any(k in col.lower() for k in _SEGMENT_KEYWORDS):
            return col
    return None
