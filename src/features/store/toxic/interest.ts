'use client';

import { useSyncExternalStore } from 'react';

/**
 * Why the next result screen should offer the Toxic Cards: this player tapped a locked one in the match, or a rival used
 * one on him. Kept for this tab, for the match that has just been played.
 */
export interface ToxicInterest { why: 'locked' | 'rival'; at: number }

const KEY = 'store:toxic-interest';
const FOR_MS = 20 * 60_000;
const listeners = new Set<() => void>();
let cached: { raw: string | null; value: ToxicInterest | null } = { raw: null, value: null };

function read(): ToxicInterest | null {
  let raw: string | null = null;
  try { raw = window.sessionStorage.getItem(KEY); } catch { return cached.value; }
  if (raw !== cached.raw) {
    try { cached = { raw, value: raw ? (JSON.parse(raw) as ToxicInterest) : null }; } catch { cached = { raw, value: null }; }
  }
  return cached.value;
}

export function noteToxicInterest(why: ToxicInterest['why']): void {
  // Being shown one is a weaker reason than having asked for one.
  if (why === 'rival' && read()?.why === 'locked') return;
  try { window.sessionStorage.setItem(KEY, JSON.stringify({ why, at: Date.now() })); } catch { /* storage unavailable */ }
  for (const listener of listeners) listener();
}

export function clearToxicInterest(): void {
  try { window.sessionStorage.removeItem(KEY); } catch { /* storage unavailable */ }
  for (const listener of listeners) listener();
}

export const freshInterest = (interest: ToxicInterest | null, now = Date.now()): ToxicInterest | null => (interest && now - interest.at < FOR_MS ? interest : null);

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useToxicInterest = (): ToxicInterest | null => useSyncExternalStore(subscribe, read, () => null);
