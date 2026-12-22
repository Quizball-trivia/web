"use client";

import { createRealtimeCommandId } from "@/lib/realtime/command-id";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/contexts/LocaleContext";
import { useEnsureGuestPrincipal, useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { takePageReload } from "@/lib/realtime/pageReload";
import { getSocket } from "@/lib/realtime/socket-client";
import type { Flair } from "@/features/flair/api";
import type { RoomSearchStatePayload, SessionBlockedPayload } from "@/lib/realtime/socket.types";
import { useRealtimeConnection } from "@/lib/realtime/useRealtimeConnection";
import { ONLINE_QUEUED_MATCH_KEY } from "./onlineGames";

export type QueuePhase = "idle" | "starting" | "searching" | "found";
export type QueueOpponent = NonNullable<RoomSearchStatePayload["opponent"]>;

export interface RoomQueue {
  phase: QueuePhase;
  /** Milliseconds this search has been running (monotonic clock), read at call time; null when not searching. */
  searchingForMs: () => number | null;
  /** The match a table formed for (the screen moves there after its found moment). */
  matchId: string | null;
  opponent: QueueOpponent | null;
  /** An online table: every other seat (in seat order) once found. */
  opponents: QueueOpponent[];
  /** An online table while searching: people at this player's forming table, the player included (null: not told). */
  seated: number | null;
  /** Season 3: the player's own flair, sent with the opponent. */
  selfFlair: Flair | null;
  error: string | null;
  /** The search may have failed, and the server is being asked: shown as still searching, never as an error yet. */
  settling: boolean;
  /** Searches this screen has started (0 before the first). */
  attempts: number;
  /** The server has said where this player's search stands (or did not answer in time): a new search may start. */
  synced: boolean;
  /** `resume`: the page starts by itself after a reload, nobody pressed. */
  start: (options?: { resume?: boolean }) => void;
  cancel: () => void;
  /** The connection is up and the player has an identity (an account or a guest session). */
  ready: boolean;
}

/** The room now introduces the opponent. Multi-seat queues pass their own reveal time. */
export const FOUND_MS = 0;
/** How long a failure the server has not confirmed waits for a match that is just starting before it is shown. */
export const SETTLE_MS = 4_000;
/** A server that does not answer is asked this many times before the failure is shown anyway. */
export const SETTLE_TRIES = 4;

/**
 * The ranked 1v1 queue of one room game: the search on the server, its state, the move to the match once an opponent
 * is found, and a cancel when the screen goes away without a match. Every update is fenced: a state about another
 * (older) search is ignored, and "found" is final. On every connect the screen asks the server where it stands (a
 * reload, a second tab, a dropped connection), so a table that formed meanwhile still opens. The server never says
 * when a computer player would join, or whether the opponent is one.
 */
export function useRoomQueue(game: string, { foundMs = FOUND_MS }: { foundMs?: number } = {}): RoomQueue {
  const router = useRouter();
  const routerRef = useRef(router);
  useEffect(() => { routerRef.current = router; }, [router]);
  const { locale } = useLocale();
  useEnsureGuestPrincipal(locale);
  const principal = useRealtimePrincipal();
  const socket = useRealtimeConnection({ enabled: principal.kind !== "none", selfUserId: principal.userId });
  const [phase, setPhase] = useState<QueuePhase>("idle");
  const [matchId, setMatchId] = useState<string | null>(null);
  const [opponent, setOpponent] = useState<QueueOpponent | null>(null);
  const [opponents, setOpponents] = useState<QueueOpponent[]>([]);
  const [seated, setSeated] = useState<number | null>(null);
  const [selfFlair, setSelfFlair] = useState<Flair | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [synced, setSynced] = useState(false);
  /** Between a start and the server's answer to it: the answer names the search (the player's existing one, if any). */
  const startingRef = useRef(false);
  /** The last start was a reloaded page's own, not a press: refused over a waiting room or another game's search, the player belongs there. */
  const resumedRef = useRef(false);
  /** Searches this screen cancelled or gave up on: a late "searching" about one of them never brings it back. */
  const droppedRef = useRef(new Set<string>());
  /** Cancelled before the server answered the start: whichever search that answer names is cancelled too. */
  const cancelStartRef = useRef(false);
  const searchRef = useRef<string | null>(null);
  const foundRef = useRef(false);
  const matchRef = useRef<string | null>(null);
  const startedAtPerf = useRef<number | null>(null);
  const [settling, setSettling] = useState(false);
  const settleTimer = useRef<number | null>(null);
  /** The server has said where this player stands since the failure was suspected. */
  const answeredRef = useRef(false);

  const endSettling = useCallback(() => {
    if (settleTimer.current !== null) window.clearTimeout(settleTimer.current);
    settleTimer.current = null;
    setSettling(false);
  }, []);
  /** A failure this screen only infers: the match may be starting right now, so the server is asked before it is said. */
  const failUnlessFound = useCallback((code: string) => {
    if (settleTimer.current !== null) window.clearTimeout(settleTimer.current);
    setSettling(true);
    answeredRef.current = false;
    const ask = (tries: number) => {
      getSocket().emit("room:search_sync");
      settleTimer.current = window.setTimeout(() => {
        settleTimer.current = null;
        if (foundRef.current) return;
        if (!answeredRef.current && tries < SETTLE_TRIES) return ask(tries + 1);
        setSettling(false);
        setError(code);
      }, SETTLE_MS);
    };
    ask(1);
  }, []);
  useEffect(() => () => { if (settleTimer.current !== null) window.clearTimeout(settleTimer.current); }, []);

  useEffect(() => {
    const s = getSocket();
    const onState = (p: RoomSearchStatePayload) => {
      answeredRef.current = true;
      if (p.game && p.game !== game) {
        // A search of another game: nothing of this screen's, but the server has answered.
        setSynced(true);
        return;
      }
      setSynced(true);
      if (foundRef.current) return; // found is final for this screen
      // A state about another search than this screen's (an older one, a late echo) changes nothing, except as the
      // answer to this screen's own start: the server then names the search the player really has (a reload, a second
      // tab: the same search, under the id it was started with).
      const foreign = Boolean(searchRef.current && p.searchId && p.searchId !== searchRef.current && !startingRef.current);
      if (p.state === "found" && p.matchId) {
        if (foreign) return;
        foundRef.current = true;
        startingRef.current = false;
        searchRef.current = p.searchId;
        matchRef.current = p.matchId;
        endSettling();
        setError(null);
        setOpponent(p.opponent ?? null);
        setOpponents(p.opponents ?? (p.opponent ? [p.opponent] : []));
        setSelfFlair(p.selfFlair ?? null);
        setMatchId(p.matchId);
        setPhase("found");
        return;
      }
      if (foreign) return;
      if (p.state === "searching" && p.searchId && cancelStartRef.current) {
        // The start this screen cancelled was answered with the player's running search (another tab's, a reload's):
        // the player asked to stop searching, so that one is cancelled as well.
        cancelStartRef.current = false;
        droppedRef.current.add(p.searchId);
        // That search is this screen's now: its "idle" is the confirmation the screen waits for.
        searchRef.current = p.searchId;
        startingRef.current = false;
      }
      if (p.state === "searching" && p.searchId && droppedRef.current.has(p.searchId)) {
        // The answer to a start this screen has since cancelled: the server is told again, the screen stays as it is.
        s.emit("room:search_cancel", { searchId: p.searchId });
        return;
      }
      if (p.state === "searching" && p.searchId) {
        setAttempts((n) => Math.max(n, 1));
        startingRef.current = false;
        searchRef.current = p.searchId;
        // Anchored on the server's clock (a reload keeps the elapsed time), kept on the monotonic one.
        const elapsed = p.createdAt ? Math.max(0, Date.parse(p.serverNow) - Date.parse(p.createdAt)) : 0;
        startedAtPerf.current = performance.now() - elapsed;
        if (typeof p.seated === "number") setSeated(p.seated);
        setPhase("searching");
        endSettling();
        setError(null);
      } else if (p.state === "idle" && (p.searchId ? p.searchId === searchRef.current : !startingRef.current)) {
        // An idle about no search in particular is the server's answer to "where do I stand": nothing is open. It
        // counts unless a start of this screen is on its way (its own answer follows).
        const had = searchRef.current !== null;
        // Whatever was being cancelled is over: nothing later is cancelled on its account.
        cancelStartRef.current = false;
        startingRef.current = false;
        searchRef.current = null;
        startedAtPerf.current = null;
        setSeated(null);
        setPhase("idle");
        if (p.reason && p.reason !== "cancelled") {
          endSettling();
          setError(p.reason);
        } else if (had && !p.searchId) failUnlessFound("expired");
      }
    };
    const onError = (e: { code?: string; matchId?: string }) => {
      // The queue's own refusals, or a generic one (rate limit, bad request) that is not about a match.
      const queueError = e.code?.startsWith("room_") || (!e.matchId && (e.code === "rate_limited" || e.code === "invalid_request"));
      if (!queueError || !e.code || foundRef.current) return;
      if (e.code === "room_search_busy") {
        // The server could not confirm (the player's session was busy): nothing is assumed. A cancel is sent again, and
        // otherwise the server is asked where the search stands.
        window.setTimeout(() => {
          const id = searchRef.current;
          if (id && droppedRef.current.has(id)) s.emit("room:search_cancel", { searchId: id });
          else s.emit("room:search_sync");
        }, 1_500);
        return;
      }
      // "Already in a match" can be the very match this search just made: its "found" may be on the way.
      if (e.code === "room_already_playing") failUnlessFound(e.code);
      else {
        // The server said why: shown at once, never held back as a suspected failure.
        endSettling();
        setError(e.code === "rate_limited" ? "room_queue_rate_limited" : e.code);
      }
      // A start the server refused: this screen has no search.
      setPhase((current) => {
        if (current !== "starting") return current;
        startingRef.current = false;
        searchRef.current = null;
        startedAtPerf.current = null;
        return "idle";
      });
    };
    const sync = () => s.emit("room:search_sync");
    // Back from sleep or a hidden tab: where does the search stand now?
    const onVisible = () => { if (document.visibilityState === "visible" && s.connected) sync(); };
    // The session guard refused the start (a match or a search somewhere else): this screen has no search.
    const onBlocked = (b: SessionBlockedPayload) => {
      if (b.operation !== "room:search_start") return;
      if (resumedRef.current && (b.stateSnapshot?.waitingLobbyId || b.reason === "QUEUE_UNAVAILABLE")) routerRef.current.replace("/play");
      else onError({ code: "room_already_playing" });
    };
    s.on("room:search_state", onState);
    s.on("room:error", onError);
    s.on("session:blocked", onBlocked);
    s.on("connect", sync);
    document.addEventListener("visibilitychange", onVisible);
    if (s.connected) sync();
    // No answer (an older backend, a lost reply): the screen does not wait for ever to start its search.
    const assume = window.setTimeout(() => setSynced(true), 3_000);
    return () => {
      window.clearTimeout(assume);
      s.off("room:search_state", onState);
      s.off("room:error", onError);
      s.off("session:blocked", onBlocked);
      s.off("connect", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [game, socket, endSettling, failUnlessFound]);

  // A start nobody answered (the request or its answer was lost): ask where the search stands, then give up on it so
  // the screen is never stuck on "starting".
  useEffect(() => {
    if (phase !== "starting") return;
    const ask = window.setTimeout(() => getSocket().emit("room:search_sync"), 4_000);
    const giveUp = window.setTimeout(() => {
      cancelStartRef.current = true;
      // The server may still have taken the start: it is cancelled by its id, so it cannot seat a screen that moved on.
      if (searchRef.current) {
        droppedRef.current.add(searchRef.current);
        getSocket().emit("room:search_cancel", { searchId: searchRef.current });
      }
      startingRef.current = false;
      searchRef.current = null;
      startedAtPerf.current = null;
      failUnlessFound("default");
      setPhase((current) => (current === "starting" ? "idle" : current));
    }, 10_000);
    return () => { window.clearTimeout(ask); window.clearTimeout(giveUp); };
  }, [phase, failUnlessFound]);

  // Only when the screen really goes away (never when the connection object changes under it): closing it without a
  // match cancels the search. A table already found is left alone: another tab of the player may be the one playing
  // it, and a seat nobody takes is dropped by the ready gate (no contest).
  useEffect(() => () => {
    if (!foundRef.current && searchRef.current) getSocket().emit("room:search_cancel", { searchId: searchRef.current });
  }, []);

  useEffect(() => {
    if (phase !== "found" || !matchId) return;
    const id = window.setTimeout(() => {
      try { sessionStorage.setItem(ONLINE_QUEUED_MATCH_KEY, matchId); } catch { /* private mode: the room still opens */ }
      router.push(`/sala/${matchId}`);
    }, foundMs);
    return () => window.clearTimeout(id);
  }, [phase, matchId, router, foundMs]);

  const start = useCallback((options?: { resume?: boolean }) => {
    const resume = options?.resume === true;
    // Pressed: from here on the page is no longer just coming back.
    if (!resume) takePageReload();
    resumedRef.current = resume;
    const searchId = createRealtimeCommandId();
    searchRef.current = searchId;
    cancelStartRef.current = false;
    startingRef.current = true;
    foundRef.current = false;
    startedAtPerf.current = performance.now();
    endSettling();
    setError(null);
    setSeated(null);
    setAttempts((n) => n + 1);
    setPhase("starting");
    getSocket().emit("room:search_start", { game, searchId, locale, ...(resume ? { resume } : {}) });
  }, [game, locale, endSettling]);

  const cancel = useCallback(() => {
    endSettling();
    // The search stays on screen until the server says idle: a table that formed meanwhile still opens.
    if (searchRef.current) droppedRef.current.add(searchRef.current);
    if (startingRef.current) cancelStartRef.current = true;
    getSocket().emit("room:search_cancel", { searchId: searchRef.current });
  }, [endSettling]);

  const searchingForMs = useCallback(() => (startedAtPerf.current === null ? null : performance.now() - startedAtPerf.current), []);

  return { phase, searchingForMs, matchId, opponent, opponents, seated, selfFlair, error, settling, attempts, synced, start, cancel, ready: socket !== null && principal.kind !== "none" };
}
