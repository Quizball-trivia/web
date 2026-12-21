import { useEffect, useState } from "react";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";

/**
 * Season 3: a 1v1 room match opens on the showdown (design F, ranks only for confirmed ranked matches) while its ready gate is open. The seat holds
 * its ready until the showdown has played, so the server's gate (20 s) stays open for it and the game's clock starts
 * after it: no game loses play time. Kick Off draws its own showdown (its server has a showdown stage).
 */
export const ROOM_SHOWDOWN_MS = 3_800;

/** Time a held ready still needs before the gate closes: its delivery and one watchdog retry (2 s). */
const READY_MARGIN_MS = 3_000;

/** How long this seat holds its ready: the showdown's length, cut short so the ready still reaches a gate near its deadline. */
export function roomShowdownHoldMs(deadlineAt: string | null, serverNowMs: number): number {
  const deadline = deadlineAt ? Date.parse(deadlineAt) : NaN;
  if (!Number.isFinite(deadline)) return ROOM_SHOWDOWN_MS;
  return Math.max(0, Math.min(ROOM_SHOWDOWN_MS, deadline - serverNowMs - READY_MARGIN_MS));
}

export function roomShowdownWanted(snapshot: RoomStatePayload | null): boolean {
  if (!SEASON_3_ENABLED || !snapshot || snapshot.status !== "ready" || !snapshot.me.active) return false;
  if (snapshot.game === "zone_match") return false;
  // After a search only (a queue match has no lobby), and a table of two from the start: a friend room, or a bigger
  // table that lost players at the gate, keeps the game's usual gate.
  return snapshot.lobbyId === null && snapshot.seats.length === 2 && snapshot.seats.every((s) => s.active);
}

/** A gate still open well after the showdown (a slow opponent) goes back to the game's usual gate, with its clock and Leave. */
const SHOWDOWN_SCREEN_LIMIT_MS = ROOM_SHOWDOWN_MS + 4_000;

/**
 * Whether the match screen shows the showdown now. `blocked`: the screen must show something else (an error, a fatal
 * notice); the showdown then ends for good for that match. A seat already ready when the match is first seen (the page
 * reopened at the gate) skips it.
 */
export function useRoomShowdown(snapshot: RoomStatePayload | null, blocked = false): boolean {
  const match = roomShowdownWanted(snapshot) ? snapshot!.matchId : null;
  const [first, setFirst] = useState<{ matchId: string; skip: boolean } | null>(null);
  if (match && first?.matchId !== match) setFirst({ matchId: match, skip: snapshot!.me.ready });
  const [ended, setEnded] = useState<string | null>(null);
  if (match && blocked && ended !== match) setEnded(match);
  useEffect(() => {
    if (!match) return;
    const id = window.setTimeout(() => setEnded(match), SHOWDOWN_SCREEN_LIMIT_MS);
    return () => window.clearTimeout(id);
  }, [match]);
  const skip = first?.matchId === match ? first.skip : Boolean(snapshot?.me.ready);
  return match !== null && !blocked && !skip && ended !== match;
}
