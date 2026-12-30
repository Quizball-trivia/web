/**
 * One creative for every stadium on this page: the Ads site shows the real games in a frame of its own, with the
 * visitor's brand on the boards. While it is set nothing is served from the ads API and nothing is counted. Null (every
 * page players see) changes nothing.
 */

import { useSyncExternalStore } from 'react';
import type { BoardPreview } from './usePreviewBoards';

let shown: BoardPreview | null = null;
let onShown: (() => void) | null = null;
const listeners = new Set<() => void>();

export function setPagePreview(preview: BoardPreview | null): void {
  shown = preview;
  listeners.forEach((tell) => tell());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const usePagePreview = (): BoardPreview | null => useSyncExternalStore(subscribe, () => shown, () => null);

/** Called once, the first time boards with the creative are drawn. */
export function whenPreviewShown(tell: () => void): () => void {
  onShown = tell;
  return () => { if (onShown === tell) onShown = null; };
}
/** The boards say it every frame; only the first one counts. */
export function tellPreviewShown(): void {
  const tell = onShown;
  onShown = null;
  tell?.();
}
