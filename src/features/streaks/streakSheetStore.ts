"use client";

import { useSyncExternalStore } from "react";

export type StreakSheetMode = "view" | "freeze";
export interface StreakSheetState {
  mode: StreakSheetMode;
  /** Where focus goes back to on close (the opener may have unmounted, e.g. the Today details). */
  returnTo: HTMLElement | null;
  /** Bumped on every open, so a second open while open restarts the sheet (and its freeze confirm). */
  id: number;
}

let state: StreakSheetState | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

/** Open the "Your streak" sheet; `"freeze"` opens it with the freeze purchase already up. Needs a mounted host. */
export function openStreakSheet(mode: StreakSheetMode = "view", returnTo?: HTMLElement | null): void {
  const active = typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null);
  state = { mode, returnTo: returnTo ?? active, id: nextId++ };
  emit();
}

export function closeStreakSheet(): void {
  if (!state) return;
  state = null;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useStreakSheet(): StreakSheetState | null {
  return useSyncExternalStore(subscribe, () => state, () => null);
}
