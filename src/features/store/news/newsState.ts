import { useSyncExternalStore } from "react";

/** Bump for the next news: everybody is told about it again. */
const NEWS = "2026-12-bundles";
/** `fresh`: told about it, the Store not opened since. `opened`: the Store has been opened with the news in it. */
export type NewsState = "fresh" | "opened" | null;

const keyOf = (userId: string) => `store:news:${NEWS}:${userId}`;
const listeners = new Set<() => void>();
/** For a browser that keeps nothing: remembered for this page view. */
const kept = new Map<string, NewsState>();

export function readNews(userId: string): NewsState {
  const here = kept.get(userId);
  if (here === "opened") return here;
  try {
    const value = window.localStorage.getItem(keyOf(userId));
    if (value === "fresh" || value === "opened") return value;
  } catch { /* storage unavailable */ }
  return here ?? null;
}

export function writeNews(userId: string, state: Exclude<NewsState, null>): void {
  const now = readNews(userId);
  if (now === state || now === "opened") return;
  kept.set(userId, state);
  try { window.localStorage.setItem(keyOf(userId), state); } catch { /* storage unavailable */ }
  for (const listener of [...listeners]) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => { listeners.delete(listener); window.removeEventListener("storage", listener); };
}

export const useNewsState = (userId: string | undefined): NewsState =>
  useSyncExternalStore(subscribe, () => (userId ? readNews(userId) : null), () => null);
