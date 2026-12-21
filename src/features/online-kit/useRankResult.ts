"use client";

import { useContext, useEffect, useState } from "react";
import { QueryClientContext } from "@tanstack/react-query";
import { OWN_BEST_RANK_KEY } from "@/features/profile/season3/ownBestRankKey";
import { getSocket } from "@/lib/realtime/socket-client";
import type { RankResultPayload } from "@/lib/realtime/socket.types";

/** Ask again while the result is still being worked out (the server also pushes it once it is in). */
const RETRY_MS = [600, 1_200, 2_000, 3_000, 5_000, 8_000, 12_000];
/** A placement result waiting on another match (one left early that plays on): asked again until that one is in. */
const WAITING_MS = 15_000;
const WAITING_ASKS = 40;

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
    let waits = 0;
    let waiting = false;
    const ask = () => { if (s.connected) s.emit("rank:result_get", { source, matchId }); };
    const again = () => {
      if (done || attempt >= RETRY_MS.length) return;
      timer = window.setTimeout(() => { attempt += 1; ask(); again(); }, RETRY_MS[attempt]);
    };
    // Runs on its own clock: an ask that gets no answer (an error, a rate limit) never ends it.
    const waitTick = () => {
      timer = null;
      if (!waiting || waits >= WAITING_ASKS) return;
      waits += 1;
      ask();
      timer = window.setTimeout(waitTick, WAITING_MS);
    };
    const onResult = (pushed: RankResultPayload) => {
      if (pushed.source !== source || (pushed.matchId !== matchId && (!alsoId || pushed.matchId !== alsoId))) return;
      const p = pushed.matchId === matchId ? pushed : { ...pushed, matchId };
      // A late "still working" answer never replaces a result that is already in.
      if (done && p.state === "pending") return;
      setResult(p);
      if (p.state !== "pending") {
        done = true;
        const nowWaiting = p.state === "settled" && !p.placed && !!p.placement?.waiting;
        if (!nowWaiting || !waiting) {
          if (timer !== null) window.clearTimeout(timer);
          timer = nowWaiting ? window.setTimeout(waitTick, WAITING_MS) : null;
        }
        waiting = nowWaiting;
      }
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
  return enabled && result?.source === source && result.matchId === matchId ? result : null;
}
