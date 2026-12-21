'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LAST_AUCTION_MATCH_KEY, useAuctionActiveMatchStore } from '@/stores/auctionActiveMatch.store';
import { useRealtimeMatchSocket } from '@/lib/realtime/useRealtimeConnection';
import type {
  Auction2FinishedPayload,
  Auction2FormationName,
  Auction2Tactic,
  Auction2Seat,
  Auction2State,
  Auction2StateEvent,
  Auction2StatePayload,
} from './types';

export interface Auction2MatchError {
  code: string;
  message: string;
  /** Changes on every error so the same message can be shown twice in a row. */
  at: number;
}

export interface UseAuction2MatchResult {
  /** Null until the server says this user is seated in an Auction 2.0 match. */
  state: Auction2State | null;
  selfSeat: Auction2Seat | null;
  /** What the last server message was about, for one-shot effects (sold flash, sounds). */
  lastEvent: Auction2StateEvent | null;
  /** Add to Date.now() to get the server's clock. */
  serverOffsetMs: number;
  finished: Auction2FinishedPayload | null;
  error: Auction2MatchError | null;
  bid: (amount: number) => void;
  out: () => void;
  /** Before the first lot: the shape to buy for. */
  /** `ready` locks the choice in; the first lot opens once every manager has. */
  setFormation: (formation: Auction2FormationName, ready?: boolean) => void;
  /** Before the league: `ready` locks the choice in. */
  setTactic: (tactic: Auction2Tactic, ready: boolean) => void;
  /** January transfer window: one signing, or none (`null`). */
  setTransfer: (choice: { inId: string; outId: string } | null) => void;
  /** After the auction: the shape and who stands in each of its slots (one footballer id per slot, goalkeeper first). */
  setLineup: (formation: string, order: string[]) => void;
  forfeit: () => void;
  /** Forget the match on this screen (after it ended, before queueing again). */
  reset: () => void;
  /** This user's own formation and tactic as the server holds them, sent when the screen (re)joins. */
  own: Auction2StatePayload['own'] | null;
  /** The server no longer has this user in the match that was on screen (the reconnect window ran out). */
  lost: boolean;
}

/** Drops the "you are still in an auction" banner and the stored id used to rejoin after a reload. */
function forgetActiveAuctionMatch(): void {
  useAuctionActiveMatchStore.getState().clear();
  try { window.sessionStorage.removeItem(LAST_AUCTION_MATCH_KEY); } catch { /* storage unavailable */ }
}

/**
 * Live Auction 2.0 match for this user. The server sends the whole public
 * state with every change, so there is nothing to reconcile here: keep the
 * newest version, drop anything older.
 */
export function useAuction2Match(params: { enabled: boolean; selfUserId: string | null }): UseAuction2MatchResult {
  const { enabled, selfUserId } = params;
  const socket = useRealtimeMatchSocket({ enabled, selfUserId });
  const [state, setState] = useState<Auction2State | null>(null);
  const [lastEvent, setLastEvent] = useState<Auction2StateEvent | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [finished, setFinished] = useState<Auction2FinishedPayload | null>(null);
  const [error, setError] = useState<Auction2MatchError | null>(null);
  const [own, setOwn] = useState<Auction2StatePayload['own'] | null>(null);
  const [lost, setLost] = useState(false);
  const stateRef = useRef<Auction2State | null>(null);
  // A match this screen has let go of (ended, or the user left): late packets for it are ignored.
  const dismissedRef = useRef<string | null>(null);

  // Nothing of the previous identity's match may come back if realtime is enabled again.
  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (wasEnabled !== enabled) {
    setWasEnabled(enabled);
    if (!enabled) {
      setState(null);
      setLastEvent(null);
      setFinished(null);
      setOwn(null);
      setLost(false);
    }
  }

  useEffect(() => {
    if (!enabled) {
      stateRef.current = null;
      return;
    }

    const onState = (payload: Auction2StatePayload) => {
      if (payload.matchId === dismissedRef.current) return;
      const current = stateRef.current;
      if (current && current.matchId === payload.matchId && payload.stateVersion < current.version) return;
      stateRef.current = payload.state;
      setState(payload.state);
      if (payload.own) setOwn(payload.own);
      setLost(false);
      setLastEvent(payload.event);
      const serverNow = Date.parse(payload.serverNow);
      if (Number.isFinite(serverNow)) setServerOffsetMs(serverNow - Date.now());
    };
    const onFinished = (payload: Auction2FinishedPayload) => {
      if (payload.matchId === dismissedRef.current) return;
      setFinished(payload);
    };
    const onError = (payload: { code: string; message: string }) => {
      // The match on screen is gone for this user: stop showing it, or its controls would act on a seat that no longer exists.
      if ((payload.code === 'auction2_match_not_found' || payload.code === 'auction2_not_in_match') && stateRef.current) {
        dismissedRef.current = stateRef.current.matchId;
        stateRef.current = null;
        setState(null);
        setLastEvent(null);
        setOwn(null);
        forgetActiveAuctionMatch();
        setLost(true);
        return;
      }
      setError({ code: payload.code, message: payload.message, at: Date.now() });
    };
    // The socket may have connected (and the server pushed our state) before
    // this screen existed, and it reconnects on its own after a drop: ask.
    const sync = () => {
      const matchId = stateRef.current?.matchId;
      socket.emit('auction2:sync', matchId ? { matchId } : {});
    };

    socket.on('auction2:state', onState);
    socket.on('auction2:finished', onFinished);
    socket.on('auction2:error', onError);
    socket.on('connect', sync);
    if (socket.connected) sync();
    return () => {
      socket.off('auction2:state', onState);
      socket.off('auction2:finished', onFinished);
      socket.off('auction2:error', onError);
      socket.off('connect', sync);
    };
  }, [enabled, socket]);

  const bid = useCallback((amount: number) => {
    const current = stateRef.current;
    if (!current?.currentLot) return;
    socket.emit('auction2:bid', { matchId: current.matchId, lotId: current.currentLot.lotId, amount });
  }, [socket]);

  const out = useCallback(() => {
    const current = stateRef.current;
    if (!current?.currentLot) return;
    socket.emit('auction2:out', { matchId: current.matchId, lotId: current.currentLot.lotId });
  }, [socket]);

  const setFormation = useCallback((formation: Auction2FormationName, ready = false) => {
    const current = stateRef.current;
    if (!current) return;
    socket.emit('auction2:formation', { matchId: current.matchId, formation, ready });
  }, [socket]);

  const setTactic = useCallback((tactic: Auction2Tactic, ready: boolean) => {
    const current = stateRef.current;
    if (!current) return;
    socket.emit('auction2:tactic', { matchId: current.matchId, tactic, ready });
  }, [socket]);

  /** January transfer window: sign one player in place of one of your own, or nobody (`null`). */
  const setTransfer = useCallback((choice: { inId: string; outId: string } | null) => {
    const current = stateRef.current;
    if (!current) return;
    socket.emit('auction2:transfer', { matchId: current.matchId, choice });
  }, [socket]);

  const setLineup = useCallback((formation: string, order: string[]) => {
    const current = stateRef.current;
    if (!current) return;
    socket.emit('auction2:lineup', { matchId: current.matchId, formation, order });
  }, [socket]);

  const reset = useCallback(() => {
    dismissedRef.current = stateRef.current?.matchId ?? dismissedRef.current;
    stateRef.current = null;
    setState(null);
    setLastEvent(null);
    setFinished(null);
    setError(null);
    setOwn(null);
    setLost(false);
  }, []);

  const forfeit = useCallback(() => {
    const current = stateRef.current;
    if (!current) return;
    socket.emit('auction2:forfeit', { matchId: current.matchId });
    // The server drops this socket from the match before it tells the table, so nothing else would clear the rejoin banner.
    forgetActiveAuctionMatch();
  }, [socket]);

  const selfSeat = useMemo(
    () => (selfUserId ? state?.seats.find((seat) => seat.userId === selfUserId) ?? null : null),
    [selfUserId, state],
  );

  // Signed out while the screen stayed up: the match that was on it belongs to nobody here.
  if (!enabled) return { state: null, selfSeat: null, lastEvent: null, serverOffsetMs, finished: null, error: null, bid, out, setFormation, setTactic, setTransfer, setLineup, forfeit, reset, own: null, lost: false };
  return { state, selfSeat, lastEvent, serverOffsetMs, finished, error, bid, out, setFormation, setTactic, setTransfer, setLineup, forfeit, reset, own, lost };
}

/** Re-renders on an interval and returns the server's current time; for countdowns and the league replay. */
export function useServerNow(serverOffsetMs: number, everyMs = 100, active = true): number {
  const [now, setNow] = useState(() => Date.now() + serverOffsetMs);
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now() + serverOffsetMs);
    tick();
    const id = window.setInterval(tick, everyMs);
    return () => window.clearInterval(id);
  }, [active, everyMs, serverOffsetMs]);
  return now;
}
