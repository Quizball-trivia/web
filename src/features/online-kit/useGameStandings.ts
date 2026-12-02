"use client";

import { useEffect, useState } from "react";
import { ONLINE_GAMES } from "./onlineGames";
import { fetchStanding, type GameStanding } from "./OnlineGameDialog";
import { useOpenOnlineSlugs } from "./useOpenOnlineGames";

/**
 * The signed-in player's own standing in every game whose ranked queue is open, by slug (null: no ranked match yet).
 * Empty with the flag off, for a backend that lists no game, or when not `enabled` (somebody else's profile).
 */
export function useGameStandings(enabled: boolean): Record<string, GameStanding | null> {
  const open = useOpenOnlineSlugs();
  const [standings, setStandings] = useState<Record<string, GameStanding | null>>({});
  useEffect(() => {
    if (!enabled || open.size === 0) return;
    let alive = true;
    const games = ONLINE_GAMES.filter((g) => open.has(g.slug));
    void Promise.all(games.map((g) => fetchStanding(g.id).catch(() => null))).then((values) => {
      if (alive) setStandings(Object.fromEntries(games.map((g, i) => [g.slug, values[i]])));
    });
    return () => { alive = false; };
  }, [enabled, open]);
  return standings;
}
