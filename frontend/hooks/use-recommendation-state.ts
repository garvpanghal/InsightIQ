"use client";
import * as React from "react";

/** Per-recommendation user state (bookmarked / completed), persisted client-side.
 *
 * There's no user/auth concept in InsightIQ yet, so this intentionally stays
 * scoped to the browser via localStorage rather than adding a new backend
 * table — recommendations are regenerated fresh from the dataset on every
 * fetch (see `recommendation_service.py`), but their `id`s are deterministic
 * (derived from category + column names), so bookmark/complete state
 * survives re-fetches after uploads, filter changes, or re-analysis as long
 * as the same pattern is still detected in the data.
 */

type RecState = { bookmarked: Record<string, boolean>; completed: Record<string, boolean> };

const EMPTY: RecState = { bookmarked: {}, completed: {} };

function storageKey(datasetId: string) {
  return `insightiq:recommendations:${datasetId}`;
}

function loadState(datasetId: string): RecState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(storageKey(datasetId));
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw);
    return { bookmarked: parsed.bookmarked ?? {}, completed: parsed.completed ?? {} };
  } catch {
    return EMPTY;
  }
}

export function useRecommendationState(datasetId: string) {
  const [state, setState] = React.useState<RecState>(EMPTY);

  React.useEffect(() => {
    setState(loadState(datasetId));
  }, [datasetId]);

  const persist = React.useCallback(
    (next: RecState) => {
      setState(next);
      try {
        window.localStorage.setItem(storageKey(datasetId), JSON.stringify(next));
      } catch {
        // localStorage unavailable (private browsing, quota) — state stays in-memory for this session
      }
    },
    [datasetId],
  );

  const toggleBookmark = React.useCallback(
    (id: string) => {
      persist({ ...state, bookmarked: { ...state.bookmarked, [id]: !state.bookmarked[id] } });
    },
    [state, persist],
  );

  const toggleCompleted = React.useCallback(
    (id: string) => {
      persist({ ...state, completed: { ...state.completed, [id]: !state.completed[id] } });
    },
    [state, persist],
  );

  return {
    isBookmarked: (id: string) => !!state.bookmarked[id],
    isCompleted: (id: string) => !!state.completed[id],
    toggleBookmark,
    toggleCompleted,
  };
}
