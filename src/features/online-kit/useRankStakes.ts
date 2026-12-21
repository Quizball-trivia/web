"use client";

import { useEffect, useState } from "react";
import { getSocket } from "@/lib/realtime/socket-client";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { RankStakesPayload } from "@/lib/realtime/socket.types";

/** Asked again if no answer came (the socket was reconnecting as the match was found). */
const RETRY_MS = [1_200, 2_500];

/** What a rated match is worth to this player, for its versus screen. Null until the answer, and for a match nothing is at stake in. */
export function useRankStakes(source: "room" | "grid" | "auction", matchId: string | null | undefined, enabled = true): RankStakesPayload | null {
  const answer = useRankStakesAnswer(source, matchId, enabled);
  return answer?.state === "rated" ? answer : null;
}

/** The server's answer as it is: `unrated` included (the match is played for nothing), null until it comes. */
export function useRankStakesAnswer(source: "room" | "grid" | "auction", matchId: string | null | undefined, enabled = true): RankStakesPayload | null {
  const [stakes, setStakes] = useState<RankStakesPayload | null>(null);
  useEffect(() => {
    if (!SEASON_3_ENABLED || !matchId || !enabled) return;
    const s = getSocket();
    const ask = () => { if (s.connected) s.emit("rank:stakes_get", { source, matchId }); };
    const timers = RETRY_MS.map((ms) => window.setTimeout(ask, ms));
    const onStakes = (p: RankStakesPayload) => {
      if (p.matchId !== matchId) return;
      timers.forEach((id) => window.clearTimeout(id));
      setStakes(p);
    };
    s.on("rank:stakes", onStakes);
    s.on("connect", ask);
    ask();
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      s.off("rank:stakes", onStakes);
      s.off("connect", ask);
    };
  }, [source, matchId, enabled]);
  return stakes && stakes.matchId === matchId ? stakes : null;
}
