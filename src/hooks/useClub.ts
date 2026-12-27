"use client";

import { useEffect, useSyncExternalStore } from "react";

import { clubOf } from "@/features/leaderboard/boards";
import { fanClubsNow, getClub, needsFanClubs, onFanClubs, type Club, type FanClubs } from "@/lib/clubs";

let asked: Promise<unknown> | null = null;
/** Fetches the clubs without a crest once; offline, the next player with such a club asks again. */
export const loadFanClubs = () => (asked ??= import("@/lib/fanClubs").catch(() => { asked = null; }));

/** The clubs without a crest, fetched when one of these (a stored name or an id) may be among them; null until then. */
export function useFanClubs(...values: (string | null | undefined)[]): FanClubs | null {
  const fans = useSyncExternalStore(onFanClubs, fanClubsNow, () => null);
  const wanted = !fans && values.some(needsFanClubs);
  useEffect(() => { if (wanted) void loadFanClubs(); }, [wanted]);
  return fans;
}

/** getClub for a component; null while the club's list is still on its way. */
export function useClub(value: string | null | undefined): Club | null {
  const fans = useFanClubs(value);
  return !fans && needsFanClubs(value) ? null : getClub(value);
}

/** clubOf for a component: a hidden double shows as the club itself. */
export function useBoardClub(value: string | null | undefined): Club | null {
  const fans = useFanClubs(value);
  return !fans && needsFanClubs(value) ? null : clubOf(value);
}
