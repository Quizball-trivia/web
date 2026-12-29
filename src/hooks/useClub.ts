"use client";

import { useEffect, useSyncExternalStore } from "react";

import { clubOf } from "@/features/leaderboard/boards";
import { fanClubsNow, getClub, needsFanClubs, onFanClubs, type Club, type FanClubs } from "@/lib/clubs";

let asked: Promise<unknown> | null = null;
let failed = false;
const failListeners = new Set<() => void>();
function setFailed(value: boolean) {
  failed = value;
  for (const listener of [...failListeners]) listener();
}
const failedNow = () => failed;
function onFailed(listener: () => void) {
  failListeners.add(listener);
  return () => { failListeners.delete(listener); };
}

/** Fetches the clubs without a crest once; offline, the next such club asks again. */
export const loadFanClubs = () => (asked ??= import("@/lib/fanClubs").then(() => setFailed(false), () => { asked = null; setFailed(true); }));

/** The clubs without a crest, fetched when one of these (a stored name or an id) may be among them; null until then. */
export function useFanClubs(...values: (string | null | undefined)[]): FanClubs | null {
  const fans = useSyncExternalStore(onFanClubs, fanClubsNow, () => null);
  const wanted = fans ? "" : values.filter(needsFanClubs).join("\n");
  useEffect(() => { if (wanted) void loadFanClubs(); }, [wanted]);
  return fans;
}

/** Whether a club can be shown now: null is better than an old crest for a moment, but not if the list cannot be fetched. */
function useReady(...values: (string | null | undefined)[]): boolean {
  const fans = useFanClubs(...values);
  const gaveUp = useSyncExternalStore(onFailed, failedNow, () => false);
  return !!fans || gaveUp || !values.some(needsFanClubs);
}

/** getClub for a component; null while the club's list is still on its way. */
export function useClub(value: string | null | undefined): Club | null {
  return useReady(value) ? getClub(value) : null;
}

/** clubOf for a component: a hidden double shows as the club itself. */
export function useBoardClub(value: string | null | undefined): Club | null {
  return useReady(value, clubOf(value)?.id) ? clubOf(value) : null;
}
