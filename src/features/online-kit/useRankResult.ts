"use client";

import { useContext, useEffect, useState } from "react";
import { QueryClientContext } from "@tanstack/react-query";
import { OWN_BEST_RANK_KEY } from "@/features/profile/season3/ownBestRankKey";
import { getSocket } from "@/lib/realtime/socket-client";
import type { RankResultPayload } from "@/lib/realtime/socket.types";

/** Ask again while the result is still being worked out (the server also pushes it once it is in). */
const RETRY_MS = [600, 1_200, 2_000, 3_000, 5_000, 8_000, 12_000];

/**
 * The player's own result of a rated match: asked over the socket (guests have no HTTP identity for it), pushed
 * by the server when the settlement lands, and asked again a few times in between. Null until the first answer;
 * `unrated` for a match that was never ranked (a friend room). `alsoId`: the id the server settles it under when that
 * differs (a Tic Tac Toe board is rated as its series).
 */
export function useRankResult(matchId: string | null, enabled = true, source: "room" | "grid" | "auction" = "room", alsoId: string | null = null): RankResultPayload | null {
  const [result, setResult] = useState<RankResultPayload | null>(null);
  const queryClient = useContext(QueryClientContext);
  useEffect(() => {
    if (!matchId || !enabled) return;
    const s = getSocket();
    let done = false;
    let attempt = 0;
    let timer: number | null = null;
    const ask = () => { if (s.connected) s.emit("rank:result_get", { source, matchId }); };
    const again = () => {
      if (done || attempt >= RETRY_MS.length) return;
      timer = window.setTimeout(() => { attempt += 1; ask(); again(); }, RETRY_MS[attempt]);
    };
    const onResult = (pushed: RankResultPayload) => {
      if (pushed.matchId !== matchId && (!alsoId || pushed.matchId !== alsoId)) return;
      const p = pushed.matchId === matchId ? pushed : { ...pushed, matchId };
      // A late "still working" answer never replaces a result that is already in.
      if (done && p.state === "pending") return;
      setResult(p);
      if (p.state !== "pending") { done = true; if (timer !== null) window.clearTimeout(timer); }
      if (p.state === "settled") void queryClient?.invalidateQueries({ queryKey: OWN_BEST_RANK_KEY });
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
  }, [matchId, alsoId, enabled, source, queryClient]);
  return result?.matchId === matchId ? result : null;
}
