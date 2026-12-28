'use client';

import { useSyncExternalStore } from 'react';

/** The `sideways:` classes' rule (application-utilities.css). The least width keeps out an upright phone with its keyboard open. */
const SIDEWAYS = '(orientation: landscape) and (min-width: 560px) and (max-width: 1023px) and (max-height: 500px)';

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia?.(SIDEWAYS);
  media?.addEventListener('change', onChange);
  return () => media?.removeEventListener('change', onChange);
}

/** A phone held sideways: no height for anything under the players, so it stands beside them. */
export const useSideways = (): boolean => useSyncExternalStore(subscribe, () => window.matchMedia?.(SIDEWAYS)?.matches ?? false, () => false);
