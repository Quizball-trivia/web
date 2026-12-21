import { create } from "zustand";
import type { RoomFoundPayload } from "@/lib/realtime/socket.types";

/**
 * The newest `room:found` for a friend room, kept so the room screen can hand off to `/sala/<matchId>`. Written by the
 * global socket listener, so a found that lands before the room screen subscribes is not lost.
 */
export interface FriendRoomHandoff extends RoomFoundPayload {
  receivedAt: number;
  /** Receipt order (a counter, not a clock): "arrived after I asked" never depends on two events' milliseconds. */
  seq: number;
}

let receipts = 0;
/** The receipt counter now: a pointer with a higher `seq` arrived after this call. */
export const roomReceiptMark = () => receipts;

/** Matches already over in this tab: a late or repeated `room:found` for one of them is ignored. */
const ENDED_LIMIT = 20;

/**
 * A live room match remembered in the browser too: a guest has no connection outside game and room pages, so a reopened
 * tab needs a reason to resolve one. Only a hint; the server's answer decides whether anything shows.
 */
const HINT_KEY = "qb.room.live";
const HINT_MAX_AGE_MS = 60 * 60 * 1000;

function readHint(): { matchId: string; seenAt: number } | null {
  try {
    const raw = window.localStorage.getItem(HINT_KEY);
    return raw ? (JSON.parse(raw) as { matchId: string; seenAt: number }) : null;
  } catch {
    return null;
  }
}

function keepHint(matchId: string): void {
  try {
    window.localStorage.setItem(HINT_KEY, JSON.stringify({ matchId, seenAt: Date.now() }));
  } catch {
    // storage unavailable (private mode): this tab still has the pointer
  }
}

function dropHint(matchId?: string): void {
  try {
    if (!matchId || readHint()?.matchId === matchId) window.localStorage.removeItem(HINT_KEY);
  } catch {
    // storage unavailable: nothing was kept
  }
}

/** Whether this browser was in a room match recently (so a guest identity is worth resolving). */
export function remembersRoomMatch(): boolean {
  const hint = readHint();
  return !!hint && Date.now() - hint.seenAt < HINT_MAX_AGE_MS;
}

interface FriendRoomHandoffState {
  found: FriendRoomHandoff | null;
  /** The room match this player is seated in, from a friend room or an online queue: the way back into it. */
  live: { matchId: string; startedAt?: number } | null;
  /**
   * A live room match this player is not playing in (left it, withdrawn, or left out at the gate): its room shows, not
   * a spinner. Set by the match screen, and by the server on every connect (`room:sitting_out`), so a reload keeps it.
   */
  sittingOut: { matchId: string; lobbyId: string } | null;
  endedIds: string[];
  /** How many "where do I stand" answers (room:active, either way) have arrived: a counter, never a clock. */
  answers: number;
  /** Whether the latest answer pointed at a live seat. */
  lastAnswerLive: boolean;
  /** Database time of the read behind the latest answer (null from older servers). */
  lastAnswerAsOf: number | null;
  /** The match the latest answer pointed at: it says nothing about any other one. */
  lastAnswerMatchId: string | null;
  answered: (live: boolean, asOf?: number | null, matchId?: string | null) => void;
  /** Identity changed (sign-in / sign-out): nothing about the previous player's room may steer the new one. */
  reset: () => void;
  setFound: (payload: RoomFoundPayload) => void;
  /** A live match of an online queue: no friend room behind it, so nothing is handed off. */
  setLive: (payload: RoomFoundPayload) => void;
  /** This player's seat in that match is out while the others play on. */
  leftLive: (matchId: string) => void;
  consume: (matchId: string) => void;
  /**
   * A match ended (its id), or the server says this player has no live seat (no id): drop pointers into it. "No live
   * seat" is also true while sitting a match out, so only the end of that match clears `sittingOut`.
   */
  ended: (matchId?: string) => void;
  setSittingOut: (value: { matchId: string; lobbyId: string } | null) => void;
}

const initial = { found: null, live: null as FriendRoomHandoffState["live"], sittingOut: null, endedIds: [] as string[], answers: 0, lastAnswerLive: false, lastAnswerAsOf: null, lastAnswerMatchId: null };

const liveFrom = (payload: RoomFoundPayload, current: FriendRoomHandoffState["live"]): FriendRoomHandoffState["live"] => ({
  matchId: payload.matchId,
  // A confirmation of the same match (room:active) keeps the start time its room:found carried.
  startedAt: payload.startedAt ?? (current?.matchId === payload.matchId ? current.startedAt : undefined),
});

export const useFriendRoomHandoffStore = create<FriendRoomHandoffState>()((set) => ({
  ...initial,
  answered: (live, asOf = null, matchId = null) => set((state) => ({ answers: state.answers + 1, lastAnswerLive: live, lastAnswerAsOf: asOf, lastAnswerMatchId: matchId })),
  // `answers` keeps counting up: a screen waiting for "an answer after I asked" must not see the counter go back.
  reset: () => {
    dropHint();
    set((state) => ({ ...initial, answers: state.answers }));
  },
  setFound: (payload) => set((state) => {
    if (state.endedIds.includes(payload.matchId)) return state;
    const sittingOut = state.sittingOut?.matchId === payload.matchId ? state.sittingOut : null;
    receipts += 1;
    if (!sittingOut) keepHint(payload.matchId);
    // A confirmation of the same match (room:active) keeps the start time its room:found carried.
    const startedAt = payload.startedAt ?? (state.found?.matchId === payload.matchId ? state.found.startedAt : undefined);
    return { found: { ...payload, startedAt, receivedAt: Date.now(), seq: receipts }, live: sittingOut ? null : liveFrom(payload, state.live), sittingOut };
  }),
  setLive: (payload) => set((state) => {
    if (state.endedIds.includes(payload.matchId)) return state;
    keepHint(payload.matchId);
    return { live: liveFrom(payload, state.live) };
  }),
  leftLive: (matchId) => set((state) => {
    dropHint(matchId);
    return {
      live: state.live?.matchId === matchId ? null : state.live,
      // A seat that is out stays out: an answer read before that must not bring the match back.
      endedIds: state.endedIds.includes(matchId) ? state.endedIds : [...state.endedIds, matchId].slice(-ENDED_LIMIT),
    };
  }),
  consume: (matchId) => set((state) => (state.found?.matchId === matchId ? { found: null } : state)),
  ended: (matchId) => set((state) => {
    dropHint(matchId);
    const clearsSittingOut = Boolean(matchId && state.sittingOut?.matchId === matchId);
    return {
      found: !matchId || state.found?.matchId === matchId ? null : state.found,
      live: !matchId || state.live?.matchId === matchId ? null : state.live,
      sittingOut: clearsSittingOut ? null : state.sittingOut,
      endedIds: matchId && !state.endedIds.includes(matchId) ? [...state.endedIds, matchId].slice(-ENDED_LIMIT) : state.endedIds,
    };
  }),
  setSittingOut: (value) => set((state) => {
    if (value && state.endedIds.includes(value.matchId)) return state;
    if (state.sittingOut?.matchId === value?.matchId) return state;
    if (value) dropHint(value.matchId);
    return { sittingOut: value, live: value && state.live?.matchId === value.matchId ? null : state.live };
  }),
}));
