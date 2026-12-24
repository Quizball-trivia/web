'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LAST_AUCTION_MATCH_KEY, useAuctionActiveMatchStore } from '@/stores/auctionActiveMatch.store';
import { reconnectSocket } from '@/lib/realtime/socket-client';
import { useRealtimeMatchSocket } from '@/lib/realtime/useRealtimeConnection';
import { REACTION_EVERY_MS, awaitResultOf, paceServer } from './pace';
import type {
  Auction2FinishedPayload,
  Auction2FormationName,
  Auction2PriceBand,
  Auction2ReactionKind,
  Auction2ReactionPayload,
  Auction2SkipStage,
  Auction2Tactic,
  Auction2Seat,
  Auction2State,
  Auction2StateEvent,
  Auction2StatePayload,
} from './types';

export interface Auction2MatchError {
  code: string;
  message: string;
  /** What the server sent with the refusal (a maximum, a minimum). */
  meta?: Record<string, unknown>;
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
  /** When the server last refused a league tactic and a signing: each undoes only its own pick. */
  refusedAt: { tactic: number | null; transfer: number | null };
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
  /** "Guess the price" on the open lot (a manager who cannot bid on it). */
  guess?: (band: Auction2PriceBand) => void;
  /** A reaction for the room. At most one every two seconds: more are dropped here. */
  react?: (kind: Auction2ReactionKind) => void;
  /** Ask for (or agree to) the fast forward of a part of the league. */
  skip?: (stage: Auction2SkipStage) => void;
  /** Leave the league for the result: the seat frees at once, the place and rewards are settled as if he had stayed. */
  leaveLeague?: () => void;
  /** The reactions the room has just seen, oldest first (each drops out a few seconds after it came). */
  reactions?: Auction2ReactionPayload[];
  /** Forget the match on this screen (after it ended, before queueing again). */
  reset: () => void;
  /** This user's own formation and tactic as the server holds them, sent when the screen (re)joins. */
  own: Auction2StatePayload['own'] | null;
  /**
   * The server no longer has this user in the match this screen was in, or came back to: `away` when their seat was
   * given up while they were gone, `left` when they quit it themselves (here or in another tab), `over` when the match
   * is simply no longer there.
   */
  lost: 'away' | 'left' | 'over' | null;
}

/** What a reload of this page asks to come back to. */
function rememberAuctionMatch(matchId: string): void {
  try { window.sessionStorage.setItem(LAST_AUCTION_MATCH_KEY, matchId); } catch { /* storage unavailable */ }
}

const NOTHING_REFUSED: UseAuction2MatchResult['refusedAt'] = { tactic: null, transfer: null };
const PAY_CHECK_MS = 20_000;

function rememberedAuctionMatch(): string | null {
  try { return window.sessionStorage.getItem(LAST_AUCTION_MATCH_KEY); } catch { return null; }
}

function forgetRememberedAuctionMatch(): void {
  try { window.sessionStorage.removeItem(LAST_AUCTION_MATCH_KEY); } catch { /* storage unavailable */ }
}

/** Drops the "you are still in an auction" banner and the stored id used to rejoin after a reload. */
function forgetActiveAuctionMatch(): void {
  useAuctionActiveMatchStore.getState().clear();
  forgetRememberedAuctionMatch();
}

/**
 * Live Auction 2.0 match for this user. The server sends the whole public
 * state with every change, so there is nothing to reconcile here: keep the
 * newest version, drop anything older.
 */
export function useAuction2Match(params: {
  enabled: boolean;
  selfUserId: string | null;
  /** The match this screen was opened to come back to. */
  attachMatchId?: string | null;
}): UseAuction2MatchResult {
  const { enabled, selfUserId, attachMatchId = null } = params;
  const socket = useRealtimeMatchSocket({ enabled, selfUserId });
  const [state, setState] = useState<Auction2State | null>(null);
  const [lastEvent, setLastEvent] = useState<Auction2StateEvent | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [finished, setFinished] = useState<Auction2FinishedPayload | null>(null);
  const [error, setError] = useState<Auction2MatchError | null>(null);
  const [refusedAt, setRefusedAt] = useState(NOTHING_REFUSED);
  const [own, setOwn] = useState<Auction2StatePayload['own'] | null>(null);
  const [lost, setLost] = useState<UseAuction2MatchResult['lost']>(null);
  const [reactions, setReactions] = useState<Auction2ReactionPayload[]>([]);
  const lastReactAt = useRef(0);
  const stateRef = useRef<Auction2State | null>(null);
  // A match this screen has let go of (ended, or the user left): late packets for it are ignored.
  const dismissedRef = useRef<string | null>(null);
  const attachMatchIdRef = useRef(attachMatchId);
  useEffect(() => { attachMatchIdRef.current = attachMatchId; }, [attachMatchId]);

  // Nothing of the previous identity's match may come back if realtime is enabled again.
  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (wasEnabled !== enabled) {
    setWasEnabled(enabled);
    if (!enabled) {
      setState(null);
      setLastEvent(null);
      setFinished(null);
      setOwn(null);
      setLost(null);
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
      // The podium of some other, finished match (a league left earlier, answered late) never replaces a match being played.
      if (current && current.matchId !== payload.matchId && current.phase !== 'finished' && payload.state.phase === 'finished') return;
      // Another match than the one that was here: its result, choices and refusals are not this one's.
      if (current && current.matchId !== payload.matchId) {
        setFinished(null);
        setOwn(null);
        setError(null);
        setRefusedAt(NOTHING_REFUSED);
      }
      stateRef.current = payload.state;
      setState(payload.state);
      if (payload.own) setOwn(payload.own);
      if (payload.state.seats.some((seat) => seat.userId !== null && seat.userId === selfUserId && !seat.forfeited)) {
        rememberAuctionMatch(payload.matchId);
      }
      setLost(null);
      setLastEvent(payload.event);
      const serverNow = Date.parse(payload.serverNow);
      if (Number.isFinite(serverNow)) setServerOffsetMs(serverNow - Date.now());
    };
    const onFinished = (payload: Auction2FinishedPayload) => {
      // A result saved late can be about an earlier match.
      if (payload.matchId !== stateRef.current?.matchId) return;
      setFinished((shown) => (payload.payoutPending && shown?.matchId === payload.matchId && !shown.payoutPending ? shown : payload));
    };
    const onError = (payload: { code: string; message: string; meta?: { matchId?: string; reason?: string } }) => {
      // The match on screen is gone for this user: stop showing it, or its controls would act on a seat that no longer exists.
      if (payload.code === 'auction2_match_not_found' || payload.code === 'auction2_not_in_match') {
        const about = payload.meta?.matchId;
        const current = stateRef.current;
        // It may be about a match played in another tab. A result on screen stays: that match is over for everyone.
        const mine = current
          ? current.phase !== 'finished' && (!about || about === current.matchId)
          : !!about && about !== dismissedRef.current && (about === attachMatchIdRef.current || about === rememberedAuctionMatch());
        if (!mine) return;
        dismissedRef.current = current?.matchId ?? about ?? null;
        stateRef.current = null;
        setState(null);
        setLastEvent(null);
        setOwn(null);
        forgetActiveAuctionMatch();
        const reason = payload.meta?.reason;
        setLost(reason === 'quit' || reason === 'left' ? 'left' : reason === 'forfeited' ? 'away' : 'over');
        return;
      }
      const at = Date.now();
      setError({ code: payload.code, message: payload.message, at, ...(payload.meta ? { meta: payload.meta } : {}) });
      if (payload.code === 'auction2_busy_elsewhere') setRefusedAt((last) => ({ ...last, tactic: at }));
      if (payload.code === 'auction2_transfer_refused') setRefusedAt((last) => ({ ...last, transfer: at }));
    };
    // The socket may have connected (and the server pushed our state) before
    // this screen existed, and it reconnects on its own after a drop: ask.
    const sync = () => {
      const matchId = stateRef.current?.matchId;
      socket.emit('auction2:sync', matchId ? { matchId } : {});
    };

    const onReaction = (payload: Auction2ReactionPayload) => {
      if (payload.matchId !== stateRef.current?.matchId) return;
      // Kept a little: the room shows each one at its sender's seat, the newest of a seat replacing his last.
      setReactions((shown) => [...shown.filter((entry) => entry.seatId !== payload.seatId).slice(-11), payload]);
    };
    socket.on('auction2:state', onState);
    socket.on('auction2:finished', onFinished);
    socket.on('auction2:error', onError);
    socket.on('auction2:reaction', onReaction);
    socket.on('connect', sync);
    if (socket.connected) sync();
    // A phone that slept: the connection may be gone, or have missed what happened meanwhile.
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || !stateRef.current || stateRef.current.phase === 'finished') return;
      if (socket.connected) sync();
      else reconnectSocket();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      socket.off('auction2:state', onState);
      socket.off('auction2:finished', onFinished);
      socket.off('auction2:error', onError);
      socket.off('auction2:reaction', onReaction);
      socket.off('connect', sync);
    };
  }, [enabled, selfUserId, socket]);

  // Paid a little later than the result (the database was away): nothing announces it, so an open podium asks.
  const payAwaited = enabled && finished?.payoutPending ? finished.matchId : null;
  useEffect(() => {
    if (!payAwaited) return;
    const timer = window.setInterval(() => { if (socket.connected) socket.emit('auction2:sync', { matchId: payAwaited }); }, PAY_CHECK_MS);
    return () => window.clearInterval(timer);
  }, [payAwaited, socket]);

  // Leaving the screen inside the app: the rejoin banner leads back from here on. A reload never gets here.
  useEffect(() => () => {
    if (stateRef.current) forgetRememberedAuctionMatch();
  }, []);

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
    if (stateRef.current) forgetRememberedAuctionMatch();
    dismissedRef.current = stateRef.current?.matchId ?? dismissedRef.current;
    stateRef.current = null;
    setState(null);
    setLastEvent(null);
    setFinished(null);
    setError(null);
    setRefusedAt(NOTHING_REFUSED);
    setOwn(null);
    setLost(null);
    setReactions([]);
  }, []);

  const forfeit = useCallback(() => {
    const current = stateRef.current;
    if (!current) return;
    socket.emit('auction2:forfeit', { matchId: current.matchId });
    // The server drops this socket from the match before it tells the table, so nothing else would clear the rejoin banner.
    forgetActiveAuctionMatch();
  }, [socket]);

  const guess = useCallback((band: Auction2PriceBand) => {
    const current = stateRef.current;
    if (!current?.currentLot) return;
    socket.emit('auction2:guess', { matchId: current.matchId, lotId: current.currentLot.lotId, min: band.min, max: band.max });
  }, [socket]);

  const react = useCallback((kind: Auction2ReactionKind) => {
    const current = stateRef.current;
    const now = Date.now();
    if (!current || now - lastReactAt.current < REACTION_EVERY_MS) return;
    lastReactAt.current = now;
    socket.emit('auction2:react', { matchId: current.matchId, kind });
  }, [socket]);

  const skip = useCallback((stage: Auction2SkipStage) => {
    const current = stateRef.current;
    if (!current) return;
    socket.emit('auction2:skip', { matchId: current.matchId, stage });
  }, [socket]);

  /** During the league the server takes a forfeit as "left the replay": nothing is lost, the seat frees. */
  const leaveLeague = useCallback(() => {
    const current = stateRef.current;
    if (!current || current.phase !== 'tournament') return;
    // Only where the server will hand the podium back to someone who left (it tells so by speaking the new rules).
    if (paceServer(current)) awaitResultOf(current.matchId);
    socket.emit('auction2:forfeit', { matchId: current.matchId });
    forgetActiveAuctionMatch();
  }, [socket]);

  const selfSeat = useMemo(
    () => (selfUserId ? state?.seats.find((seat) => seat.userId === selfUserId) ?? null : null),
    [selfUserId, state],
  );

  // Signed out while the screen stayed up: the match that was on it belongs to nobody here.
  if (!enabled) return { state: null, selfSeat: null, lastEvent: null, serverOffsetMs, finished: null, error: null, refusedAt: NOTHING_REFUSED, bid, out, setFormation, setTactic, setTransfer, setLineup, forfeit, reset, own: null, lost: null };
  return { state, selfSeat, lastEvent, serverOffsetMs, finished, error, refusedAt, bid, out, setFormation, setTactic, setTransfer, setLineup, forfeit, guess, react, skip, leaveLeague, reactions, reset, own, lost };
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
