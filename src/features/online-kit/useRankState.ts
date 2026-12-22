"use client";

import { useEffect, useState } from "react";
import { API_BASE_URL, SEASON_3_ENABLED } from "@/lib/config";

export interface RankState { season: { number: number } | null; games: string[]; placementGames: number }

let cached: { at: number; value: RankState } | null = null;
let inFlight: Promise<RankState | null> | null = null;
const TTL_MS = 30_000;

/** The last answer while it still counts (the same 30 s), for a first paint that does not wait. */
export const lastRankState = (): RankState | null => (cached && Date.now() - cached.at < TTL_MS ? cached.value : null);

/** The backend's release state of ranked play (which games have a ranked queue now). Null when it cannot be read. */
export async function fetchRankState(): Promise<RankState | null> {
  if (!SEASON_3_ENABLED) return null;
  if (cached && Date.now() - cached.at < TTL_MS) return cached.value;
  inFlight ??= fetch(`${API_BASE_URL}/api/v1/rank/state`, { headers: { Accept: "application/json" } })
    .then(async (res) => {
      if (!res.ok) return null;
      const value = (await res.json()) as RankState;
      cached = { at: Date.now(), value };
      return value;
    })
    .catch(() => null)
    .finally(() => { inFlight = null; });
  return inFlight;
}

export type RankedOpen = "unknown" | "open" | "closed";

/**
 * Whether a game's ranked queue is open: the Season 3 flag in this build AND the backend listing the game under an open
 * season. "unknown" until the backend has answered, so nothing ranked ever shows (or connects) on a build or a backend
 * where it is off.
 */
export function useRankedOpenState(gameId: string): RankedOpen {
  const [open, setOpen] = useState<RankedOpen>(SEASON_3_ENABLED ? "unknown" : "closed");
  useEffect(() => {
    if (!SEASON_3_ENABLED) return;
    let alive = true;
    const read = () => void fetchRankState().then((state) => { if (alive) setOpen(state?.season && state.games.includes(gameId) ? "open" : "closed"); });
    read();
    // A page left open follows the switch: asked again when the tab comes back (the answer is cached for 30 s).
    const onVisible = () => { if (document.visibilityState === "visible") read(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { alive = false; document.removeEventListener("visibilitychange", onVisible); };
  }, [gameId]);
  return open;
}

export const useRankedOpen = (gameId: string): boolean => useRankedOpenState(gameId) === "open";
