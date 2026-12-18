"use client";

import { QueryClientContext } from "@tanstack/react-query";
import { useContext, useEffect, useState } from "react";
import { getSocket } from "@/lib/realtime/socket-client";
import type { RankResultPayload } from "@/lib/realtime/socket.types";

/** Ask again while the result is still being worked out (the server also pushes it once it is in). */
const RETRY_MS = [600, 1_200, 2_000, 3_000, 5_000, 8_000, 12_000];

/**
 * The player's own result of a rated room match: asked over the socket (guests have no HTTP identity for it), pushed
 * by the server when the settlement lands, and asked again a few times in between. Null until the first answer;
 * `unrated` for a match that was never ranked (a friend room).
 */
export function useRankResult(matchId: string | null, enabled = true): RankResultPayload | null {
  const client = useContext(QueryClientContext);
  const [result, setResult] = useState<RankResultPayload | null>(null);
  useEffect(() => {
    if (!matchId || !enabled) return;
    const s = getSocket();
    let done = false;
    let attempt = 0;
    let timer: number | null = null;
    const ask = () => { if (s.connected) s.emit("rank:result_get", { source: "room", matchId }); };
    const again = () => {
      if (done || attempt >= RETRY_MS.length) return;
      timer = window.setTimeout(() => { attempt += 1; ask(); again(); }, RETRY_MS[attempt]);
    };
    const onResult = (p: RankResultPayload) => {
      if (p.matchId !== matchId) return;
      // A late "still working" answer never replaces a result that is already in.
      if (done && p.state === "pending") return;
      // Season 3 rooms settle separately from match:final_results. Refresh
      // mounted rank chips and cached rows once on the decisive answer.
      if (!done && p.state === "settled" && (p.game === "zone_match" || p.game === "football_grid")) {
        void client?.invalidateQueries({ queryKey: ["leaderboard", "rank-layer-me", p.game] });
        void client?.invalidateQueries({ queryKey: ["leaderboard", "rank-layer", p.game] });
      }
      setResult(p);
      if (p.state !== "pending") { done = true; if (timer !== null) window.clearTimeout(timer); }
    };
    s.on("rank:result", onResult);
    s.on("connect", ask);
    ask();
    again();
    return () => {
      done = true;
      if (timer !== null) window.clearTimeout(timer);
      s.off("rank:result", onResult);
      s.off("connect", ask);
    };
  }, [matchId, enabled, client]);
  return result?.matchId === matchId ? result : null;
}
