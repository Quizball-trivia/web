"use client";

import { useEffect, useState } from "react";
import { SEASON_3_ENABLED } from "@/lib/config";
import { ONLINE_GAMES } from "./onlineGames";
import { fetchRankState } from "./useRankState";

const NONE: ReadonlySet<string> = new Set();

/** The slugs of the games whose ranked queue is open now (empty until the backend has said so, and with the flag off). */
export function useOpenOnlineSlugs(): ReadonlySet<string> {
  const [slugs, setSlugs] = useState<ReadonlySet<string>>(NONE);
  useEffect(() => {
    if (!SEASON_3_ENABLED) return;
    let alive = true;
    const read = () => void fetchRankState().then((state) => {
      if (!alive) return;
      const next = state?.season ? ONLINE_GAMES.filter((g) => state.games.includes(g.id)).map((g) => g.slug) : [];
      // The same set keeps its identity (nothing downstream re-runs for an unchanged answer).
      setSlugs((current) => (current.size === next.length && next.every((slug) => current.has(slug)) ? current : new Set(next)));
    });
    read();
    // A page left open follows the switch: asked again when the tab comes back (the answer is cached for 30 s).
    const onVisible = () => { if (document.visibilityState === "visible") read(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { alive = false; document.removeEventListener("visibilitychange", onVisible); };
  }, []);
  return slugs;
}
