"use client";

import { useCallback, useSyncExternalStore } from "react";

/** The player's pinned games, in this browser only (no account sync yet). */
export const FAVOURITES_KEY = "qb-play-favs";

const NONE: readonly string[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedValue: readonly string[] = NONE;
/** Where favourites live for this visit when the browser refuses storage. */
let memory: readonly string[] = NONE;

export function parseFavourites(raw: string | null): readonly string[] {
  if (!raw) return NONE;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((slug): slug is string => typeof slug === "string") : NONE;
  } catch {
    return NONE;
  }
}

function read(): readonly string[] {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(FAVOURITES_KEY);
  } catch {
    // Storage blocked (private mode, site data off): favourites last for this visit only.
    return memory;
  }
  // Same string, same array: useSyncExternalStore needs a stable snapshot.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parseFavourites(raw);
  }
  return cachedValue;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => { if (event.key === FAVOURITES_KEY) listener(); };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function toggleFavourite(favs: readonly string[], slug: string): string[] {
  return favs.includes(slug) ? favs.filter((entry) => entry !== slug) : [...favs, slug];
}

export function useFavourites() {
  // The server render and the first client render have none, so both agree.
  const favs = useSyncExternalStore(subscribe, read, () => NONE);
  const toggle = useCallback((slug: string) => {
    const next = toggleFavourite(read(), slug);
    try {
      window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(next));
    } catch {
      memory = next;
    }
    listeners.forEach((listener) => listener());
  }, []);
  return { favs, toggle };
}
