import { useCallback, useEffect, useState } from 'react';

export type CollectionViewMode = 'table' | 'card';

const memoryViewStore = new Map<string, CollectionViewMode>();
const STORAGE_PREFIX = 'tw_view_mode:';

function readPersistedMode(viewId: string, fallback: CollectionViewMode): CollectionViewMode {
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
      const saved = window.localStorage.getItem(`${STORAGE_PREFIX}${viewId}`);
      if (saved === 'table' || saved === 'card') {
        memoryViewStore.set(viewId, saved);
        return saved;
      }
      memoryViewStore.delete(viewId);
      return fallback;
    }
  } catch {
    // Safe fallback when storage is unavailable
  }
  return memoryViewStore.get(viewId) ?? fallback;
}

function writePersistedMode(viewId: string, mode: CollectionViewMode): void {
  memoryViewStore.set(viewId, mode);
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(`${STORAGE_PREFIX}${viewId}`, mode);
    }
  } catch {
    // Ignore storage quota / security errors
  }
}

/**
 * Per-tab / per-collection Table vs Card view preference hook.
 * Scoped by `viewId` so unrelated tabs keep independent preferences.
 */
export function useViewMode(
  viewId: string,
  defaultMode: CollectionViewMode = 'table'
): [CollectionViewMode, (next: CollectionViewMode) => void] {
  const [mode, setModeState] = useState<CollectionViewMode>(() =>
    readPersistedMode(viewId, defaultMode)
  );

  useEffect(() => {
    setModeState(readPersistedMode(viewId, defaultMode));
  }, [viewId, defaultMode]);

  const setMode = useCallback(
    (next: CollectionViewMode) => {
      writePersistedMode(viewId, next);
      setModeState(next);
    },
    [viewId]
  );

  return [mode, setMode];
}
