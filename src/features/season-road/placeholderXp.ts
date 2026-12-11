"use client";

/**
 * DEV ONLY placeholder Road XP for /dev/season-road (the live Road reads the server's Season XP): `?roadxp=1410` or
 * `?roadlevel=9` in the URL (kept in this browser), else the last one set, else the fixture below.
 */

import { useEffect, useSyncExternalStore } from "react";

import { DEV_MAX_XP, devXpForLevel } from "./devRoad";

/** The owner's example: Road level 8, 340 XP from the L10 celebration. */
export const FIXTURE_XP = 1410;

const KEY = "qb-road-xp-placeholder";
/** Fabricated XP only outside production builds (dev and tests); a staging or production build reads 0. */
const PLACEHOLDER = process.env.NODE_ENV !== "production";
/** The URL and storage steer the placeholder (dev builds). */
const STEERABLE = PLACEHOLDER;
const MAX_XP = DEV_MAX_XP;
const listeners = new Set<() => void>();
let current: number | null = null;

const clampXp = (xp: number) => Math.min(MAX_XP, Math.max(0, Math.round(xp)));

function read(): number {
  if (current !== null) return current;
  if (!PLACEHOLDER) return (current = 0);
  const linked = fromUrl();
  if (linked !== null) {
    setPlaceholderXp(linked);
    return current ?? FIXTURE_XP;
  }
  try {
    const saved = window.localStorage.getItem(KEY);
    current = saved !== null && Number.isFinite(Number(saved)) ? clampXp(Number(saved)) : FIXTURE_XP;
  } catch {
    current = FIXTURE_XP;
  }
  return current;
}

export function setPlaceholderXp(xp: number) {
  if (!STEERABLE || !Number.isFinite(xp)) return;
  current = clampXp(xp);
  try {
    window.localStorage.setItem(KEY, String(current));
  } catch {
    // Not kept; still used on this page.
  }
  listeners.forEach((l) => l());
}

/** `?roadxp=` / `?roadlevel=` from the address bar (dev links and screenshots). */
function fromUrl(): number | null {
  const params = new URLSearchParams(window.location.search);
  const xp = params.get("roadxp");
  if (xp !== null && Number.isFinite(Number(xp))) return Number(xp);
  const level = params.get("roadlevel");
  if (level !== null && Number.isFinite(Number(level))) return devXpForLevel(Math.max(1, Math.floor(Number(level))));
  return null;
}

export interface RoadXp {
  xp: number;
  placeholder: true;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useRoadXp(): RoadXp {
  // A client navigation to another ?roadxp= (the first read already took the address bar's).
  useEffect(() => {
    const linked = STEERABLE ? fromUrl() : null;
    if (linked !== null && clampXp(linked) !== current) setPlaceholderXp(linked);
  }, []);
  const xp = useSyncExternalStore(subscribe, read, () => (PLACEHOLDER ? FIXTURE_XP : 0));
  return { xp, placeholder: true };
}
