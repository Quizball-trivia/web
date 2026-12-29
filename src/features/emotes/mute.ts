'use client';

import { useSyncExternalStore } from 'react';

/** (The key is the Auction's, from when only it had emotes: whoever muted them there has muted them everywhere.) */
const MUTE_KEY = 'auction2:reactions-muted';
const listeners = new Set<() => void>();
const onChange = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function emotesMuted(): boolean {
  try { return window.localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}
export function setEmotesMuted(muted: boolean): void {
  try { if (muted) window.localStorage.setItem(MUTE_KEY, '1'); else window.localStorage.removeItem(MUTE_KEY); } catch { /* storage unavailable */ }
  for (const listener of listeners) listener();
}
/** Emotes muted on this device: read from the browser (never on the server), and the same on every screen that asks. */
export function useMutedEmotes(): [boolean, (muted: boolean) => void] {
  return [useSyncExternalStore(onChange, emotesMuted, () => false), setEmotesMuted];
}
