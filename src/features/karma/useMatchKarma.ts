"use client";

import { useCallback, useEffect, useState } from "react";
import { SEASON_3_ENABLED } from "@/lib/config";
import { getSocket } from "@/lib/realtime/socket-client";
import type { KarmaStatePayload } from "@/lib/realtime/socket.types";

type Source = KarmaStatePayload["source"];

/** Asked again: the match may only just be admitted, or the socket was reconnecting. */
const RETRY_MS = [1_200, 2_500];
/** While a vote is open: some answers, and its end, come without a word from the server. */
const VOTE_POLL_MS = 3_000;

export interface MatchKarma {
  state: KarmaStatePayload & { me: NonNullable<KarmaStatePayload["me"]> };
  /** When the open vote ends, on this device's clock. */
  voteEndsAt: number;
  refresh: () => void;
  startVote: () => void;
  vote: (yes: boolean) => void;
}

/** What this ranked match can do to the player's karma, and the vote to play it without. Null: karma isn't kept here. */
export function useMatchKarma(source: Source, matchId: string | null | undefined, enabled = true): MatchKarma | null {
  const [held, setHeld] = useState<{ state: KarmaStatePayload; at: number } | null>(null);
  const on = SEASON_3_ENABLED && enabled && !!matchId;
  const refresh = useCallback(() => {
    const socket = getSocket();
    if (on && matchId && socket.connected) socket.emit("karma:get", { source, matchId });
  }, [on, source, matchId]);

  useEffect(() => {
    if (!on) return;
    const socket = getSocket();
    const onState = (state: KarmaStatePayload) => {
      if (state.matchId === matchId && state.source === source) setHeld({ state, at: Date.now() });
    };
    socket.on("karma:state", onState);
    socket.on("karma:changed", refresh);
    socket.on("connect", refresh);
    refresh();
    const timers = RETRY_MS.map((ms) => window.setTimeout(refresh, ms));
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      socket.off("karma:state", onState);
      socket.off("karma:changed", refresh);
      socket.off("connect", refresh);
    };
  }, [on, source, matchId, refresh]);

  const state = on && held && held.state.matchId === matchId && held.state.source === source ? held.state : null;
  const voting = state?.vote?.state === "open";
  useEffect(() => {
    if (!voting) return;
    const id = window.setInterval(refresh, VOTE_POLL_MS);
    return () => window.clearInterval(id);
  }, [voting, refresh]);

  if (!state?.me || !matchId) return null;
  return {
    state: { ...state, me: state.me },
    voteEndsAt: held!.at + (state.vote?.endsInMs ?? 0),
    refresh,
    startVote: () => { getSocket().emit("karma:vote_start", { source, matchId }); },
    vote: (yes) => { getSocket().emit("karma:vote", { source, matchId, yes }); },
  };
}
