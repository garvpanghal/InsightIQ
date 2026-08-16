"""In-process caches for expensive, repeated work.

Two bounded, thread-safe caches live here:

- ``df_cache`` — parsed DataFrames keyed by ``dataset_id``. Parsing an uploaded
  CSV/Excel into a pandas DataFrame is the most expensive single operation in
  the backend, and it was repeated on nearly every request (the dashboard
  fires ~8 requests per page load, each re-reading the file). Caching the
  parsed frame means every request for the same dataset shares one parse. Each
  entry stores a fingerprint (file size + mtime) so a replaced file is
  detected and re-parsed rather than returning stale data.

- ``result_cache`` — computed responses (e.g. the AI Executive Summary) keyed
  by a dataset namespace + feature + canonical filter key, with a TTL. Avoids
  re-running expensive deterministic + AI work for identical inputs within a
  short window — exactly what happens when the dashboard re-requests the same
  dataset + filter combination during a session.

Both are guarded by locks because FastAPI sync endpoints run in a threadpool.
They are intentionally namespaced by ``dataset_id`` so that deleting a dataset
evicts everything cached for it with a single call.
"""
from __future__ import annotations

import json
import os
import threading
import time
from collections import OrderedDict
from typing import Any, Dict, Optional

# Bounds — small enough to keep memory in check, large enough to cover the
# datasets a single user is realistically working with at once.
_DF_CACHE_MAX = 16
_RESULT_CACHE_MAX = 128
_ANALYSIS_CACHE_MAX = 8  # bundles carry DataFrames; keep this cache tighter
_DEFAULT_RESULT_TTL = 600  # seconds (10 min) — bounds staleness defensively


# ---------------------------------------------------------------------------
# DataFrame cache
# ---------------------------------------------------------------------------


class _DFCacheEntry:
    __slots__ = ("df", "size", "mtime")

    def __init__(self, df: Any, size: int, mtime: float):
        self.df = df
        self.size = size
        self.mtime = mtime


class DataFrameCache:
    """Bounded LRU cache of parsed DataFrames keyed by dataset id."""

    def __init__(self, max_entries: int = _DF_CACHE_MAX):
        self._max = max_entries
        self._entries: "OrderedDict[str, _DFCacheEntry]" = OrderedDict()
        self._lock = threading.Lock()

    @staticmethod
    def _fingerprint(path) -> Optional[tuple]:
        """(size, mtime) of the file on disk, or None if it can't be stat'd."""
        try:
            st = os.stat(path)
            return (st.st_size, st.st_mtime)
        except OSError:
            return None

    def get(self, dataset_id: str, path) -> Optional[Any]:
        """Return the cached DataFrame for ``dataset_id``, or None.

        Returns None if the entry is missing or the file on disk no longer
        matches the cached fingerprint (i.e. the file was replaced).
        """
        fp = self._fingerprint(path)
        if fp is None:
            return None
        with self._lock:
            entry = self._entries.get(dataset_id)
            if entry is None or entry.size != fp[0] or entry.mtime != fp[1]:
                return None
            self._entries.move_to_end(dataset_id)
            return entry.df

    def set(self, dataset_id: str, df: Any, path) -> None:
        fp = self._fingerprint(path)
        if fp is None:
            return
        with self._lock:
            self._entries[dataset_id] = _DFCacheEntry(df, fp[0], fp[1])
            self._entries.move_to_end(dataset_id)
            while len(self._entries) > self._max:
                self._entries.popitem(last=False)

    def invalidate(self, dataset_id: str) -> None:
        with self._lock:
            self._entries.pop(dataset_id, None)


df_cache = DataFrameCache()


# ---------------------------------------------------------------------------
# Computed-result cache (TTL)
# ---------------------------------------------------------------------------


class ResultCache:
    """Bounded, namespaced TTL cache for computed responses.

    Keys are ``(dataset_id, feature:canonical_filters)`` pairs. The namespace
    is the dataset id so deleting a dataset evicts every cached result for it
    with one call. The TTL bounds staleness defensively; because datasets are
    immutable once uploaded, a hit within the TTL is always current.
    """

    def __init__(self, max_entries: int = _RESULT_CACHE_MAX, ttl: float = _DEFAULT_RESULT_TTL):
        self._max = max_entries
        self._ttl = ttl
        self._data: "OrderedDict[tuple, tuple]" = OrderedDict()  # (ns, key) -> (expires_at, value)
        self._lock = threading.Lock()

    @staticmethod
    def _canonical_filters(filters: Optional[Dict[str, Any]]) -> str:
        """Deterministic string form of a filter dict (order-insensitive)."""
        if not filters:
            return "null"
        return json.dumps(filters, sort_keys=True, separators=(",", ":"), default=str)

    def _key(self, dataset_id: str, feature: str, filters: Optional[Dict[str, Any]]) -> tuple:
        return (dataset_id, f"{feature}:{self._canonical_filters(filters)}")

    def get(self, dataset_id: str, feature: str, filters: Optional[Dict[str, Any]] = None) -> Optional[Any]:
        key = self._key(dataset_id, feature, filters)
        with self._lock:
            item = self._data.get(key)
            if item is None:
                return None
            expires_at, value = item
            if expires_at < time.monotonic():
                del self._data[key]
                return None
            self._data.move_to_end(key)
            return value

    def set(
        self,
        dataset_id: str,
        feature: str,
        filters: Optional[Dict[str, Any]] = None,
        value: Any = None,
        ttl: Optional[float] = None,
    ) -> None:
        key = self._key(dataset_id, feature, filters)
        lifetime = ttl if ttl is not None else self._ttl
        with self._lock:
            self._data[key] = (time.monotonic() + lifetime, value)
            self._data.move_to_end(key)
            while len(self._data) > self._max:
                self._data.popitem(last=False)

    def invalidate_dataset(self, dataset_id: str) -> None:
        with self._lock:
            stale = [k for k in self._data if k[0] == dataset_id]
            for k in stale:
                del self._data[k]


result_cache = ResultCache()

# A tighter cache for shared deterministic analysis bundles (see
# ``app.services.analysis_bundle``). Bundles reference DataFrames, so the
# entry cap is lower than the generic result cache to keep memory bounded.
analysis_cache = ResultCache(max_entries=_ANALYSIS_CACHE_MAX)


def invalidate_dataset(dataset_id: str) -> None:
    """Evict every cache entry belonging to a dataset (delete/replace).

    Call this wherever a dataset is removed so no stale DataFrame, analysis
    bundle, or computed result (e.g. AI Executive Summary) outlives it.
    """
    df_cache.invalidate(dataset_id)
    result_cache.invalidate_dataset(dataset_id)
    analysis_cache.invalidate_dataset(dataset_id)
