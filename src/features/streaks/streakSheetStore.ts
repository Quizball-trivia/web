"use client";

import { useSyncExternalStore } from "react";
import { useAuthStore } from "@/stores/auth.store";

export type StreakSheetMode = "view" | "freeze";
export interface StreakSheetState {
  mode: StreakSheetMode;
  /** Where focus goes back to on close (the opener may have unmounted, e.g. the Today details). */
  returnTo: HTMLElement | null;
  /** The account signed in when it opened: the sheet (and any purchase in it) belongs to that account only. */
  owner: string | undefined;
  /** Bumped on every open, so a second open while open restarts the sheet (and its freeze confirm). */
  id: number;
}

let state: StreakSheetState | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

const signedIn = (auth: ReturnType<typeof useAuthStore.getState>) => (auth.status === "authenticated" ? auth.user?.id : undefined);
let watchingAuth = false;
/** Another account signing in (or signing out) closes the sheet and the purchase confirm inside it. */
function watchAuth() {
  if (watchingAuth || typeof useAuthStore.subscribe !== "function") return;
  watchingAuth = true;
  useAuthStore.subscribe((auth) => {
    if (state && signedIn(auth) !== state.owner) closeStreakSheet();
  });
}

/** Open the "Your streak" sheet; `"freeze"` opens it with the freeze purchase already up. Needs a mounted host. */
export function openStreakSheet(mode: StreakSheetMode = "view", returnTo?: HTMLElement | null): void {
  const active = typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null);
  watchAuth();
  state = { mode, returnTo: returnTo ?? active, owner: signedIn(useAuthStore.getState()), id: nextId++ };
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
