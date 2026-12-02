"use client";

import { useEffect, useSyncExternalStore } from "react";
import { parseTodayVariant, type TodayVariant } from "./todayModel";

/**
 * The Play page's "Today" element: option A (the track) by default; `/play?today=b|c` shows another option and the
 * browser remembers it; `?today=off` goes back to the old two boxes; `?today=a` returns to the default.
 */
const KEY = "quizball:play-today-variant";
const DEFAULT: TodayVariant = "a";
const listeners = new Set<() => void>();
let current: TodayVariant | null | undefined;

function fromUrl(): TodayVariant | "off" | null {
  try {
    return parseTodayVariant(new URLSearchParams(window.location.search).get("today"));
  } catch {
    return null;
  }
}

function read(): TodayVariant | null {
  if (current !== undefined) return current;
  const asked = fromUrl();
  let stored: TodayVariant | "off" | null = null;
  try {
    if (asked === "off") window.localStorage.removeItem(KEY);
    else if (asked) window.localStorage.setItem(KEY, asked);
    else stored = parseTodayVariant(window.localStorage.getItem(KEY));
  } catch {}
  const pick = asked ?? stored ?? DEFAULT;
  current = pick === "off" ? null : pick;
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Null = the old Today bar + Matchday calendar (`?today=off`). */
export function useTodayVariant(): TodayVariant | null {
  useEffect(() => {
    const asked = fromUrl();
    if (!asked) return;
    const want = asked === "off" ? null : asked;
    if (want !== read()) {
      current = undefined;
      read();
      listeners.forEach((listener) => listener());
    }
  }, []);
  return useSyncExternalStore(subscribe, read, () => DEFAULT);
}
