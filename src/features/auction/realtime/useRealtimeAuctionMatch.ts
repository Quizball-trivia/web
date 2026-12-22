'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRealtimeMatchSocket } from '@/lib/realtime/useRealtimeConnection';
import { takePageReload } from '@/lib/realtime/pageReload';
import { reconnectSocket } from '@/lib/realtime/socket-client';
import { logger } from '@/utils/logger';
import type { AuctionActions, AuctionPendingTurnAction } from '../hooks/useAuctionGame';
import type { AuctionGameState } from '../types';
import type { AvatarCustomization } from '@/types/game';
import type { Locale } from '@/lib/i18n/locale';
import type {
  AuctionBiddingStartedPayload,
  AuctionBidAcceptedPayload,
  AuctionClueRevealedPayload,
  AuctionErrorPayload,
  AuctionFoldAcceptedPayload,
  AuctionOpponentDisconnectedPayload,
  AuctionPausedPayload,
  AuctionPlayerForfeitedPayload,
  AuctionResumePayload,
  AuctionRejoinAvailablePayload,
  AuctionResumeCountdownPayload,
  AuctionSearchCancelledPayload,
  AuctionSearchStartedPayload,
  AuctionSearchStatusPayload,
  AuctionWaitingForReadyPayload,
  AuctionMatchFoundPayload,
  AuctionMatchFinishedPayload,
  AuctionMatchStartedPayload,
  AuctionRoundRevealedPayload,
  AuctionRoundStartedPayload,
  AuctionSoloPickSelectedPayload,
  AuctionSoloPickStartedPayload,
  AuctionSquadUpdatedPayload,
  AuctionStatePayload,
  AuctionTurnStartedPayload,
  AuctionTurnTimeoutPayload,
  AuctionFormationName,
  AuctionQueuedPlayerSummary,
  AuctionUiReadyPhase,
  ServerToClientEvents,
  SessionBlockedPayload,
} from '@/lib/realtime/socket.types';
import {
  findMyAuctionSeatId,
  toClientAuctionState,
} from './auction-realtime.adapter';
import {
  applyAuctionRealtimeEvent,
  EMPTY_AUCTION_REALTIME_STATE,
  type AuctionRealtimeState,
} from './auction-realtime.reducer';

const POST_CONNECT_AUCTION_HYDRATION_GRACE_MS = 500;
import { LAST_AUCTION_MATCH_KEY } from '@/stores/auctionActiveMatch.store';
const VERSION_GAP_RECONNECT_DELAY_MS = 250;
// If a match is found but no state arrives in this window, reconnect once to
// force the server's rejoin (which joins the match room and re-emits state).
const MATCH_FOUND_REJOIN_DELAY_MS = 1_500;

type AuctionConnectionStatus =
  | 'auth_required'
  | 'connecting'
  | 'searching'
  | 'playing'
  | 'finished'
  | 'error';

export interface UseRealtimeAuctionMatchParams {
  enabled: boolean;
  autoStart?: boolean;
  /** 'practice' = guest "Play now": the server seats anonymous bots immediately (no queue, no AP). */
  matchmakingMode?: 'ai' | 'search' | 'practice';
  /**
   * Attach to an already-created match instead of starting matchmaking. Set when
   * the screen is entered with a match already running (friend-lobby hand-off, or
   * the app-shell "still in an auction" banner): the hook emits `auction:rejoin`
   * to join the match room and pull state, and never queues a search.
   */
  attachMatchId?: string | null;
  /** The found match is being played on another event family (Auction 2.0),
   *  so no classic state will ever arrive: don't reconnect to chase one. */
  externalMatchActive?: boolean;
  selfUserId: string | null;
  locale: Locale;
  formation?: AuctionFormationName;
  humanAvatarSeed: string;
  /** Real logged-in user's layered avatar (rendered on the human seat). */
  humanAvatarCustomization?: AvatarCustomization | null;
}

export interface UseRealtimeAuctionMatchResult {
  state: AuctionGameState | null;
  actions: AuctionActions;
  humanPlayerId: string | null;
  matchId: string | null;
  status: AuctionConnectionStatus;
  error: string | null;
  isConnected: boolean;
  versionGapDetected: boolean;
  waitingForReady: AuctionWaitingForReadyState | null;
  pause: AuctionPauseState | null;
  /** Transient announcement about another seat (dropped / returned / quit). */
  matchNotice: AuctionMatchNotice | null;
  /** Human seats currently inside their reconnect grace window. */
  disconnectedSeatIds: readonly string[];
  /** Set when reloading into a paused match this client was disconnected from. */
  rejoinAvailable: AuctionRejoinAvailablePayload | null;
  /** Server resume "get ready" countdown end (this client's clock). */
  resumeCountdownEndsAtMs: number | null;
  search: AuctionSearchState | null;
  /** A new search was refused: this player is still in an auction, in a friend room, or in a match of another game. */
  blockedBy: 'match' | 'lobby' | 'elsewhere' | null;
  /** Coins this client earned for the finished match (500 win / 300 finish / 0). null until settled. */
  coinsAwarded: number | null;
  /** Auction Points this client earned (1st 50 / 2nd 30 / 3rd 10 / 0 forfeit).
   *  null until settled, and stays null for friendly lobbies (no AP awarded). */
  apEarned: number | null;
  /** The server removed THIS player from the match (disconnect/reconnect-limit forfeit). */
  selfForfeited: boolean;
  /** The `attachMatchId` handed to this hook is no longer joinable (server said
   *  auction_rejoin_unavailable). The owner must drop it, or the screen stays
   *  stuck: auto-start is suppressed and cancel is hidden while it is set. */
  attachUnavailable: boolean;
  /** A hard reload/back-forward restored a stored match id and the hook is
   *  re-attaching to it — the screen should show a quiet loader, not the
   *  matchmaking search animation. */
  restoringFromReload: boolean;
}

export type AuctionWaitingForReadyState = AuctionWaitingForReadyPayload & {
  forceStartsAtMs: number;
};

export type AuctionPauseState = {
  matchId: string;
  seatId: string;
  userId: string;
  pauseUntil: string;
  pauseUntilMs: number;
  graceMs: number;
  remainingReconnects: number;
  reason: AuctionPausedPayload['reason'] | AuctionPlayerForfeitedPayload['reason'];
};

/**
 * A one-off thing that happened to ANOTHER seat, worth telling this player
 * about. `id` changes on every occurrence so the UI can re-animate even when
 * the same seat drops twice.
 */
export type AuctionMatchNotice = {
  id: number;
  kind: 'opponent-disconnected' | 'opponent-returned' | 'opponent-forfeited';
  seatId: string;
};

export type AuctionSearchState = {
  phase: 'starting' | 'queued' | 'match_found' | 'cancelled';
  /** Present once the server has locked the three-seat lineup. */
  matchId?: string | null;
  searchId: string | null;
  locale: Locale;
  queuedUserCount: number;
  seatsNeeded: number;
  fallbackAt: string | null;
  fallbackAtMs: number | null;
  queuedPlayers: AuctionQueuedPlayerSummary[];
  botCount: number;
  botPlayers: Array<{ seatId: string; displayName: string }>;
  humanUserIds?: string[];
  /** Server-authoritative pre-match boundaries, converted to client clock. */
  lineupEndsAtMs?: number | null;
  showdownEndsAtMs?: number | null;
  /** Server-authoritative pre-match countdown end, converted to client clock. */
  countdownEndsAtMs?: number | null;
};

/** The last cancel this tab sent, `searchId` null when it knew none: what the server still says about that search may reach a page opened since. */
let lastCancel: { searchId: string | null; at: number } | null = null;
const CANCEL_ECHO_MS = 10_000;
export function __forgetAuctionCancel(): void {
  lastCancel = null;
}
const recentCancel = () => (lastCancel && Date.now() - lastCancel.at < CANCEL_ECHO_MS ? lastCancel : null);

export function useRealtimeAuctionMatch({
  enabled,
  autoStart = true,
  matchmakingMode = 'ai',
  attachMatchId = null,
  externalMatchActive = false,
  selfUserId,
  locale,
  formation,
  humanAvatarSeed,
  humanAvatarCustomization,
}: UseRealtimeAuctionMatchParams): UseRealtimeAuctionMatchResult {
  const socket = useRealtimeMatchSocket({ enabled, selfUserId });
  const [isConnected, setIsConnected] = useState(() => socket.connected);
  const [realtimeState, setRealtimeState] = useState<AuctionRealtimeState>(
    EMPTY_AUCTION_REALTIME_STATE,
  );
  const [serverTimeOffsetMs, setServerTimeOffsetMs] = useState<number | null>(null);
  const [pendingTurnAction, setPendingTurnAction] = useState<AuctionPendingTurnAction | null>(null);
  const [waitingForReady, setWaitingForReady] = useState<AuctionWaitingForReadyState | null>(null);
  const [pause, setPause] = useState<AuctionPauseState | null>(null);
  // Transient "what just happened to someone else" announcement. With three
  // players a rival dropping or quitting was previously invisible — the board
  // simply froze, or lots went uncontested with no explanation.
  const [matchNotice, setMatchNotice] = useState<AuctionMatchNotice | null>(null);
  const [disconnectedSeatIds, setDisconnectedSeatIds] = useState<readonly string[]>([]);
  // Reload-into-paused-match: server prompts to rejoin; we show a prompt and the
  // user opts in (auction:rejoin). Mirrors ranked's rejoin handshake.
  const [rejoinAvailable, setRejoinAvailable] = useState<AuctionRejoinAvailablePayload | null>(null);
  const [attachUnavailable, setAttachUnavailable] = useState(false);
  // Server-authoritative resume "get ready" countdown end (this client's clock).
  const [resumeCountdownEndsAtMs, setResumeCountdownEndsAtMs] = useState<number | null>(null);
  // Coins this client earned for the finished match (win = 500, finish = 300,
  // forfeit = 0). Set from match_finished's per-user map; drives the reward
  // animation on the results screen. null until/unless the match settles.
  const [coinsAwarded, setCoinsAwarded] = useState<number | null>(null);
  // Auction Points this client earned (1st = 50, 2nd = 30, 3rd = 10, forfeit =
  // 0). Friendly-lobby matches award none and omit the map entirely, so this
  // stays null there and the results screen renders no AP at all.
  const [apEarned, setApEarned] = useState<number | null>(null);

  // Watchdog: the rejoin prompt is only valid for the grace window. If the
  // player doesn't tap in time (seat forfeits server-side), auto-dismiss so
  // the UI falls through to the normal flow instead of hanging on the prompt.
  useEffect(() => {
    if (!rejoinAvailable) return;
    const id = window.setTimeout(
      () => setRejoinAvailable(null),
      Math.max(0, rejoinAvailable.graceMs) + 3_000,
    );
    return () => window.clearTimeout(id);
  }, [rejoinAvailable]);

  // Watchdog: if the server's auction:resume never arrives (dropped socket at
  // the wrong instant), don't leave the client on the countdown screen forever.
  useEffect(() => {
    if (resumeCountdownEndsAtMs === null) return;
    const id = window.setTimeout(
      () => setResumeCountdownEndsAtMs(null),
      Math.max(0, resumeCountdownEndsAtMs - Date.now()) + 4_000,
    );
    return () => window.clearTimeout(id);
  }, [resumeCountdownEndsAtMs]);
  const [search, setSearch] = useState<AuctionSearchState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [blockedBy, setBlockedBy] = useState<UseRealtimeAuctionMatchResult['blockedBy']>(null);
  const startRequestedRef = useRef(false);
  // Latches once autoStart has queued a search and never resets for the life
  // of this mount. startRequestedRef resets on auth flaps (session refresh
  // when a backgrounded tab wakes), which used to let a stale tab silently
  // queue a brand-new match hours after the user left. Explicit user actions
  // (startGame / play again) bypass this and are unaffected.
  const autoStartConsumedRef = useRef(false);
  const autoStartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const versionGapReconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recoveredVersionGapKeyRef = useRef<string | null>(null);
  const matchFoundRejoinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const matchFoundRejoinKeyRef = useRef<string | null>(null);
  // The id of the match this client belongs to, captured from match_found before
  // any public state has hydrated. Lets a fresh socket re-attach on (re)connect
  // via auction:rejoin even when publicState isn't set yet.
  const activeMatchIdRef = useRef<string | null>(null);
  const serverTimeOffsetMsRef = useRef<number | null>(null);

  // A hard reload means "get back to what I was doing", never "queue a new
  // match": suppress auto-start and re-attach to the last known match. The
  // server resumes a live match and REPLAYS a finished one (results screen),
  // so reloading on the results screen no longer discards it for a fresh
  // search. Older than the server's state TTL → rejoin declines → idle screen.
  const [restoringFromReload, setRestoringFromReload] = useState(false);
  useEffect(() => {
    const nav = performance.getEntriesByType?.('navigation')?.[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (nav?.type !== 'reload' && nav?.type !== 'back_forward') return;
    let stored: string | null = null;
    try {
      stored = window.sessionStorage.getItem(LAST_AUCTION_MATCH_KEY);
    } catch {
      // Storage unavailable — nothing to restore.
    }
    // Suppress auto-start ONLY when there is a match to restore: a reload with
    // nothing stored (e.g. mid-search) must fall through to normal matchmaking,
    // not strand the user on an idle searching screen.
    if (stored) {
      autoStartConsumedRef.current = true;
      activeMatchIdRef.current = stored;
      setRestoringFromReload(true);
    }
  }, []);
  const pendingTurnActionRef = useRef<AuctionPendingTurnAction | null>(null);
  // Latch for solo-pick submissions (keyed matchId:pickStartedAt): rapid taps
  // on A then B must not emit twice. Cleared on rejection so a transient
  // failure can be retried until the pick resolves.
  const soloPickSentRef = useRef<string | null>(null);
  const publicStateRef = useRef<AuctionRealtimeState['publicState']>(null);
  const searchRef = useRef<AuctionSearchState | null>(null);
  /** Cancelled here. An end the server reports is never as final: this page's start may still be answered. */
  const searchCancelledRef = useRef(false);
  const endedSearchIdRef = useRef<string | null>(null);
  /** This page's start went out and nothing sure has answered it: a search nobody shows may come of it. Whether it asked for one back by name. */
  const startUnansweredRef = useRef<'press' | 'resume' | null>(null);
  const ignoredMatchIdsRef = useRef(new Set<string>());
  const lastUiReadyAckKeyRef = useRef<string | null>(null);
  const revealReadyKeyRef = useRef<string | null>(null);
  // Round ('clue_reveal') ack is held until the full-screen round intro has
  // played, so the server does not start revealing clues behind it.
  const roundReadyKeyRef = useRef<string | null>(null);

  const publicState = realtimeState.publicState;
  const matchId = publicState?.matchId ?? null;
  const publicPhase = publicState?.phase ?? null;
  const publicStateVersion = publicState?.version ?? null;
  const currentRoundId = publicState?.currentRound?.roundId ?? null;
  const humanPlayerId = useMemo(
    () => findMyAuctionSeatId(publicState, selfUserId),
    [publicState, selfUserId],
  );

  // This client's own seat, once hydrated. Drives both the self-forfeit exit and
  // the "am I still a live participant" gate that stops eliminated/forfeited
  // spectators from acking ui-ready and reconnect-storming forever.
  const selfSeat = useMemo(
    () =>
      selfUserId && publicState
        ? publicState.seats.find((seat) => seat.userId === selfUserId) ?? null
        : null,
    [publicState, selfUserId],
  );
  const selfForfeited = selfSeat?.forfeited === true;
  // A live participant has a present human seat that is neither forfeited nor
  // eliminated. Only participants ack ui-ready / trigger reconnect recovery;
  // spectators still receive and render every state, they just stay silent.
  const isLiveParticipant = Boolean(selfSeat) && !selfForfeited && selfSeat?.isEliminated !== true;
  const isLiveParticipantRef = useRef(isLiveParticipant);
  useEffect(() => {
    isLiveParticipantRef.current = isLiveParticipant;
  }, [isLiveParticipant]);

  const state = useMemo(
    () =>
      publicState
        ? toClientAuctionState(publicState, {
            humanSeatId: humanPlayerId,
            humanAvatarSeed,
            humanAvatarCustomization,
            serverTimeOffsetMs,
            locale,
          })
        : null,
    [humanAvatarSeed, humanAvatarCustomization, humanPlayerId, publicState, serverTimeOffsetMs, locale],
  );

  const updateServerTimeOffset = useCallback((serverNow: string | undefined): number | null => {
    const offset = computeAuctionServerTimeOffsetMs(serverNow);
    if (offset === undefined) return serverTimeOffsetMsRef.current;
    serverTimeOffsetMsRef.current = offset;
    setServerTimeOffsetMs(offset);
    return offset;
  }, []);

  const setPendingTurnActionValue = useCallback((next: AuctionPendingTurnAction | null) => {
    pendingTurnActionRef.current = next;
    setPendingTurnAction(next);
  }, []);

  const setSearchValue = useCallback((next: AuctionSearchState | null) => {
    searchRef.current = next;
    setSearch(next);
  }, []);

  useEffect(() => {
    publicStateRef.current = publicState;
  }, [publicState]);

  // The pressed start went out: whatever is sent after it is this page resuming, not the player asking.
  const startSentRef = useRef(false);
  useEffect(() => { if (takePageReload()) startSentRef.current = true; }, []);
  // Answered with a refusal or an error, which is on screen: only the player asks again.
  const startRefusedRef = useRef(false);
  const emitAuctionStart = useCallback((event: 'auction:search_start' | 'auction:practice_bot_start') => {
    const searchId = searchRef.current?.searchId;
    const startSentBefore = startSentRef.current;
    socket.emit(event, { locale: locale, formation, ...(startSentBefore ? { resume: true, ...(searchId ? { searchId } : {}) } : {}) });
    startSentRef.current = true;
    startUnansweredRef.current = startSentBefore && searchId ? 'resume' : 'press';
  }, [formation, locale, socket]);

  // Named, as the server may have lost it with the connection while this page is asking for it back. With a press still
  // unanswered no name is sure: one that is not the new search's would leave that one running.
  const emitSearchCancel = useCallback(() => {
    const searchId = startUnansweredRef.current === 'press' ? null : searchRef.current?.searchId;
    lastCancel = { searchId: searchId ?? null, at: Date.now() };
    if (searchId) socket.emit('auction:search_cancel', { searchId });
    else socket.emit('auction:search_cancel');
  }, [socket]);

  // Cancelled, here or in another tab, before this screen sent its own start: that start must not follow.
  const dropAutoStart = useCallback(() => {
    autoStartConsumedRef.current = true;
    if (autoStartTimerRef.current) clearTimeout(autoStartTimerRef.current);
    autoStartTimerRef.current = null;
  }, []);

  // Re-attach a freshly (re)connected socket to a live match without going
  // through search. match_found stops re-running the search on reconnect (that
  // regressed the lineup), so the routine socket swap at match entry would
  // otherwise leave the new socket unattached — the server then arms grace and
  // pushes a spurious rejoin prompt. Emitting auction:rejoin joins the match
  // room and re-emits state; the server treats a re-attach of an already-
  // attached socket as a no-op state resend, so this is idempotent.
  const emitAuctionRejoinForActiveMatch = useCallback(() => {
    const rejoinMatchId = publicStateRef.current?.matchId ?? activeMatchIdRef.current;
    if (!rejoinMatchId || searchCancelledRef.current) return;
    socket.emit('auction:rejoin', { matchId: rejoinMatchId });
  }, [socket]);

  const emitRevealReadyIfComplete = useCallback(() => {
    if (!isLiveParticipantRef.current) return;
    const activeState = publicStateRef.current;
    const roundId = activeState?.currentRound?.roundId ?? null;
    if (!activeState || activeState.phase !== 'reveal' || !roundId || !socket.connected) return;

    const ackKey = getAuctionUiReadyKey(activeState.matchId, 'reveal', roundId, activeState.version);
    if (revealReadyKeyRef.current !== ackKey || lastUiReadyAckKeyRef.current === ackKey) return;

    lastUiReadyAckKeyRef.current = ackKey;
    socket.emit('auction:ui_ready', {
      matchId: activeState.matchId,
      phase: 'reveal',
      roundId,
      stateVersion: activeState.version,
    });
  }, [socket]);

  const requestStart = useCallback((options: { force?: boolean; automatic?: boolean } = {}) => {
    if (!enabled || !selfUserId) return;
    // Pressed while the connection is down: everything of the last match goes now, and `connect` sends the search.
    const online = socket.connected;
    // (A guest's Play Again after a rejoin switches autoStart on with the same press, one render later.)
    if (!online && (matchmakingMode === 'ai' || (!autoStart && matchmakingMode !== 'practice'))) return;
    if (!options.force && startRequestedRef.current) return;
    if (autoStartTimerRef.current) {
      clearTimeout(autoStartTimerRef.current);
      autoStartTimerRef.current = null;
    }
    startRequestedRef.current = true;
    if (!options.automatic) startSentRef.current = false;
    startRefusedRef.current = false;
    serverTimeOffsetMsRef.current = null;
    setServerTimeOffsetMs(null);
    setPendingTurnActionValue(null);
    setWaitingForReady(null);
    setPause(null);
    setDisconnectedSeatIds([]);
    setError(null);
    setBlockedBy(null);
    setRealtimeState(EMPTY_AUCTION_REALTIME_STATE);
    ignoredMatchIdsRef.current.clear();
    activeMatchIdRef.current = null;
    // An explicit (re)start ends any reload-restoration: without this, the
    // play-again search hides behind the quiet reload loader forever. The
    // stored id goes too — reloading mid-search must not resurrect the
    // previous finished match (match_found will store the new id).
    setRestoringFromReload(false);
    try {
      window.sessionStorage.removeItem(LAST_AUCTION_MATCH_KEY);
    } catch {
      // Storage unavailable — nothing stored to clear.
    }

    searchCancelledRef.current = false;
    if (matchmakingMode === 'search') {
      setSearchValue({
        phase: 'starting',
        searchId: null,
        locale: locale,
        queuedUserCount: 1,
        seatsNeeded: 2,
        fallbackAt: null,
        fallbackAtMs: null,
        queuedPlayers: [],
        botCount: 0,
        botPlayers: [],
      });
      if (online) emitAuctionStart('auction:search_start');
      return;
    }

    setSearchValue(null);
    if (!online) return;
    if (matchmakingMode === 'practice') emitAuctionStart('auction:practice_bot_start');
    else socket.emit('auction:start_ai_match', { locale: locale, formation });
  }, [
    autoStart,
    emitAuctionStart,
    enabled,
    formation,
    locale,
    matchmakingMode,
    selfUserId,
    setPendingTurnActionValue,
    setSearchValue,
    socket,
  ]);

  useEffect(() => {
    const handleConnect = () => {
      setIsConnected(true);
      const activeSearch = searchRef.current;
      // Once we belong to a live match (found lineup or hydrated state), a fresh
      // socket must re-attach to the match room instead of re-queuing — this is
      // the only thing that reattaches the swapped socket the server expects.
      const belongsToLiveMatch =
        !searchCancelledRef.current &&
        (Boolean(publicStateRef.current?.matchId) ||
          activeSearch?.phase === 'match_found' ||
          Boolean(activeMatchIdRef.current));
      if (belongsToLiveMatch) {
        emitAuctionRejoinForActiveMatch();
      } else if (
        enabled &&
        autoStart &&
        matchmakingMode === 'practice' &&
        startRequestedRef.current &&
        !startRefusedRef.current &&
        !searchCancelledRef.current &&
        !publicStateRef.current
      ) {
        // A practice start lost to a connection drop is retried: the server
        // re-attaches the guest to a table that did get created (idempotent).
        emitAuctionStart('auction:practice_bot_start');
      } else if (
        enabled &&
        autoStart &&
        matchmakingMode === 'search' &&
        activeSearch &&
        activeSearch.phase !== 'cancelled' &&
        // A match was already found — reconnecting must only re-attach to its
        // room (handled above), never re-queue. Re-emitting search_start here
        // made the server reply with a low queued count that regressed the
        // shown lineup from "3 found" back to a partial "searching" state.
        activeSearch.phase !== 'match_found' &&
        // Refused before it ever ran: the screen offers Try again.
        !(startRefusedRef.current && activeSearch.phase === 'starting') &&
        !publicStateRef.current
      ) {
        emitAuctionStart('auction:search_start');
      }
      emitRevealReadyIfComplete();
    };
    const handleDisconnect = () => {
      lastUiReadyAckKeyRef.current = null;
      setIsConnected(false);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    queueMicrotask(() => setIsConnected(socket.connected));
    // Reload-recovery restores the match id BEFORE this effect runs. When the
    // singleton socket is ALREADY connected there is no future 'connect' event
    // to trigger the re-attach — emit the rejoin now or the quiet reload
    // loader spins forever.
    if (socket.connected && activeMatchIdRef.current && !publicStateRef.current) {
      emitAuctionRejoinForActiveMatch();
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
    };
  }, [autoStart, emitAuctionRejoinForActiveMatch, emitAuctionStart, emitRevealReadyIfComplete, enabled, matchmakingMode, socket]);

  const wasSignedInRef = useRef(false);
  useEffect(() => {
    if (enabled && selfUserId) wasSignedInRef.current = true;
    // Still finding out who this is: nothing to wipe yet, and a reload's match to go back to must survive the wait.
    else if (!wasSignedInRef.current) return;
    if (!enabled || !selfUserId) {
      startRequestedRef.current = false;
      if (autoStartTimerRef.current) {
        clearTimeout(autoStartTimerRef.current);
        autoStartTimerRef.current = null;
      }
      if (versionGapReconnectTimerRef.current) {
        clearTimeout(versionGapReconnectTimerRef.current);
        versionGapReconnectTimerRef.current = null;
      }
      recoveredVersionGapKeyRef.current = null;
      queueMicrotask(() => {
        setRealtimeState(EMPTY_AUCTION_REALTIME_STATE);
        serverTimeOffsetMsRef.current = null;
        setServerTimeOffsetMs(null);
        setPendingTurnActionValue(null);
        setWaitingForReady(null);
        setPause(null);
        setDisconnectedSeatIds([]);
        setSearchValue(null);
        searchCancelledRef.current = false;
        ignoredMatchIdsRef.current.clear();
        activeMatchIdRef.current = null;
        lastUiReadyAckKeyRef.current = null;
        revealReadyKeyRef.current = null;
        roundReadyKeyRef.current = null;
        setError(null);
      });
      return;
    }
    // Entered with a live match (lobby hand-off / banner rejoin): attach to it
    // rather than queueing. The socket is a persistent singleton, so arriving by
    // client-side navigation fires no `connect` event — without this the
    // autoStart timer below would start a second, unwanted search.
    if (attachMatchId) return;
    // Opened onto a running match: that is what the screen was for, so its end (or quitting it) starts no new search.
    if (externalMatchActive) {
      autoStartConsumedRef.current = true;
      // The match a refused or repeated search was after has arrived: nothing may ask for another one, on its podium least of all.
      startRequestedRef.current = false;
      startUnansweredRef.current = null;
      setBlockedBy(null);
      if (searchRef.current && searchRef.current.phase !== 'match_found') setSearchValue(null);
      return;
    }
    // A reload restoration is in flight — never auto-queue over it. When the
    // restore fails (rejoin unavailable) the flag flips false, this effect
    // re-runs, and the normal auto-start below picks up the fresh search.
    if (restoringFromReload) return;
    if (!autoStart || !isConnected || startRequestedRef.current || publicState) return;
    if (autoStartConsumedRef.current) return;
    autoStartTimerRef.current = setTimeout(() => {
      autoStartTimerRef.current = null;
      autoStartConsumedRef.current = true;
      requestStart({ automatic: true });
    }, POST_CONNECT_AUCTION_HYDRATION_GRACE_MS);
    return () => {
      if (autoStartTimerRef.current) {
        clearTimeout(autoStartTimerRef.current);
        autoStartTimerRef.current = null;
      }
    };
  }, [attachMatchId, autoStart, enabled, externalMatchActive, isConnected, publicState, requestStart, restoringFromReload, selfUserId, setPendingTurnActionValue, setSearchValue]);

  // Attach-on-entry: emit `auction:rejoin` for a match this client already
  // belongs to. Registering the id in `activeMatchIdRef` also makes the
  // connect handler re-attach (never re-queue) if the socket later drops.
  const attachedMatchIdRef = useRef<string | null>(null);
  // Read inside the socket handlers without making them re-subscribe per change.
  const externalMatchActiveRef = useRef(externalMatchActive);
  useEffect(() => {
    externalMatchActiveRef.current = externalMatchActive;
  }, [externalMatchActive]);
  const attachMatchIdRef = useRef<string | null>(attachMatchId);
  useEffect(() => {
    attachMatchIdRef.current = attachMatchId;
    // A new (or cleared) attach target invalidates the previous failure.
    setAttachUnavailable(false);
  }, [attachMatchId]);
  useEffect(() => {
    if (!enabled || !selfUserId || !attachMatchId || !isConnected) return;
    activeMatchIdRef.current = attachMatchId;
    searchCancelledRef.current = false;
    // The server treats re-attaching an already-attached socket as a state
    // resend, but only emit once per match to keep entry quiet.
    if (attachedMatchIdRef.current === attachMatchId) return;
    attachedMatchIdRef.current = attachMatchId;
    startRequestedRef.current = true;
    logger.info('Attaching to existing auction match', { matchId: attachMatchId });
    socket.emit('auction:rejoin', { matchId: attachMatchId });
  }, [attachMatchId, enabled, isConnected, selfUserId, socket]);

  useEffect(() => () => {
    const activeSearch = searchRef.current;
    const unanswered = startUnansweredRef.current && !startRefusedRef.current;
    if (
      matchmakingMode === 'ai' ||
      externalMatchActiveRef.current ||
      (!unanswered && (!activeSearch || activeSearch.phase === 'cancelled')) ||
      activeSearch?.phase === 'match_found' ||
      publicStateRef.current ||
      searchCancelledRef.current
    ) {
      return;
    }
    searchCancelledRef.current = true;
    if (socket.connected) {
      emitSearchCancel();
    }
  }, [emitSearchCancel, matchmakingMode, socket]);

  useEffect(() => {
    if (!enabled || !selfUserId || !matchId || !isConnected || !currentRoundId || publicStateVersion === null || !publicPhase) return;
    // Forfeited/eliminated spectators keep receiving state but must never ack —
    // the server ignores their acks, and re-acking on every reconnect storms.
    if (!isLiveParticipant) return;
    const phase = getUiReadyPhase(publicPhase);
    if (!phase) return;
    const ackKey = getAuctionUiReadyKey(matchId, phase, currentRoundId, publicStateVersion);
    if (phase === 'reveal' && revealReadyKeyRef.current !== ackKey) return;
    if (phase === 'round' && roundReadyKeyRef.current !== ackKey) return;
    if (lastUiReadyAckKeyRef.current === ackKey) return;

    lastUiReadyAckKeyRef.current = ackKey;
    socket.emit('auction:ui_ready', {
      matchId,
      phase,
      roundId: currentRoundId,
      stateVersion: publicStateVersion,
    });
  }, [
    currentRoundId,
    enabled,
    isConnected,
    isLiveParticipant,
    matchId,
    publicPhase,
    publicStateVersion,
    selfUserId,
    socket,
  ]);

  // Depend on scalar slices of publicState, not the object: every applied event
  // produces a new publicState reference, and re-running this effect on each one
  // would clear the pending reconnect timer while the latch below blocks a
  // reschedule — the recovery would then never fire.
  const gapRecoveryMatchId = publicState?.matchId ?? null;
  // Terminal-phase BOOLEAN, not the raw phase: mid-match phase churn (clue →
  // bidding → reveal) must not re-run the effect, or its cleanup cancels the
  // pending reconnect timer while the matchId latch blocks a reschedule.
  const gapRecoveryFinished = (publicState?.phase ?? null) === 'finished';
  useEffect(() => {
    if (!enabled || !isConnected || !gapRecoveryMatchId || !realtimeState.versionGapDetected) {
      recoveredVersionGapKeyRef.current = null;
      return;
    }
    if (gapRecoveryFinished) return;
    // Spectators (forfeited/eliminated) should not drive the reconnect recovery:
    // they'd reconnect on every version gap forever with nothing to re-sync.
    if (!isLiveParticipant) return;

    // Key the recovery by matchId ONLY (not version). Reconnecting drops the
    // shared socket and the match advances several versions while we're away,
    // so the next state always looks like a fresh gap — keying by version made
    // this reconnect every few seconds forever. One reconnect per match is the
    // most a genuine one-off gap should ever need; the rejoin-on-connect and
    // the next full state snapshot self-heal the rest.
    const gapKey = gapRecoveryMatchId;
    if (recoveredVersionGapKeyRef.current === gapKey) return;
    recoveredVersionGapKeyRef.current = gapKey;

    if (versionGapReconnectTimerRef.current) {
      clearTimeout(versionGapReconnectTimerRef.current);
    }
    versionGapReconnectTimerRef.current = setTimeout(() => {
      versionGapReconnectTimerRef.current = null;
      reconnectSocket();
    }, VERSION_GAP_RECONNECT_DELAY_MS);

    return () => {
      if (versionGapReconnectTimerRef.current) {
        clearTimeout(versionGapReconnectTimerRef.current);
        versionGapReconnectTimerRef.current = null;
      }
    };
  }, [enabled, isConnected, isLiveParticipant, gapRecoveryMatchId, gapRecoveryFinished, realtimeState.versionGapDetected]);

  useEffect(() => {
    if (!enabled || !matchId || publicState?.phase === 'finished') return;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (socket.connected) return;
      reconnectSocket();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
    // `socket` (a stable singleton from useRealtimeConnection) is included so the
    // handler always reads the live `socket.connected`; `reconnectSocket` is a
    // module-level import and needs no dep.
  }, [enabled, matchId, publicState?.phase, socket]);

  useEffect(() => {
    const clearPendingForMatch = (eventMatchId: string | null | undefined) => {
      const pending = pendingTurnActionRef.current;
      if (pending && (!eventMatchId || pending.matchId === eventMatchId)) {
        setPendingTurnActionValue(null);
      }
    };

    const apply = <T extends Parameters<typeof applyAuctionRealtimeEvent>[1]>(event: T) => {
      if (ignoredMatchIdsRef.current.has(event.payload.matchId)) return;
      const eventServerTimeOffsetMs = updateServerTimeOffset(getAuctionEventServerNow(event));
      setRealtimeState((prev) => {
        try {
          const next = applyAuctionRealtimeEvent(prev, event);
          if (next.publicState) {
            // Probe call: result discarded — this only surfaces an adapter throw
            // early so we can reconnect for repair. Avatar inputs don't affect
            // whether it throws, so they're intentionally omitted here.
            toClientAuctionState(next.publicState, {
              humanSeatId: findMyAuctionSeatId(next.publicState, selfUserId),
              humanAvatarSeed,
              serverTimeOffsetMs: eventServerTimeOffsetMs,
            });
          }
          return next;
        } catch (applyError) {
          queueMicrotask(() => {
            logger.warn('Auction realtime event application failed; reconnecting for state repair', {
              eventType: event.type,
              message: applyError instanceof Error ? applyError.message : 'Unknown error',
            });
            setError('Auction state changed unexpectedly. Reconnecting.');
            reconnectSocket();
          });
          return prev;
        }
      });
      if (shouldClearPendingAfterEvent(event)) {
        clearPendingForMatch(event.payload.matchId);
      }
      if (shouldClearWaitingForReadyAfterEvent(event)) {
        setWaitingForReady(null);
      }
      if (shouldClearSearchAfterEvent(event)) {
        setSearchValue(null);
        searchCancelledRef.current = false;
      }
      if (event.type === 'round_revealed') {
        revealReadyKeyRef.current = null;
      }
      if (event.type === 'state' || event.type === 'match_finished') {
        // The pick resolved (or the match moved on) — allow future picks.
        soloPickSentRef.current = null;
      }
      setError(null);
    };

    const onError = (payload: AuctionErrorPayload) => {
      if (payload.code === 'auction_rejoin_unavailable') {
        // The rejoin prompt expired (grace ran out / match ended before the
        // tap). Drop the blocking prompt + countdown and fall through to the
        // normal flow — this is not a visible error condition.
        setRejoinAvailable(null);
        setResumeCountdownEndsAtMs(null);
        // If we got here from an attach-on-entry, the match is gone: tell the
        // owner to drop attachMatchId so search can auto-start / be cancelled.
        if (attachMatchIdRef.current) setAttachUnavailable(true);
        // Reload-recovery target is gone too (state TTL expired): drop the
        // stored id, release the auto-start suppression and the restoring
        // flag, so the screen falls back to a normal fresh search instead of
        // retrying the dead match id forever.
        activeMatchIdRef.current = null;
        autoStartConsumedRef.current = false;
        startRequestedRef.current = false;
        setRestoringFromReload(false);
        try {
          window.sessionStorage.removeItem(LAST_AUCTION_MATCH_KEY);
        } catch {
          // Storage unavailable — nothing stored to clear.
        }
        return;
      }
      clearPendingForMatch(null);
      soloPickSentRef.current = null;
      startRefusedRef.current = true;
      if (payload.code === 'auction_search_blocked') {
        setBlockedBy(payload.meta?.reason === 'lobby' ? 'lobby' : payload.meta?.reason === 'match' ? 'elsewhere' : 'match');
        setSearchValue(null);
      }
      setError(friendlyAuctionError(payload, locale));
    };
    // The same refusal from the shared session check, which every game's search goes through.
    const onSessionBlocked = (payload: SessionBlockedPayload) => {
      if (payload.operation !== 'auction:search_start' && payload.operation !== 'auction:practice_bot_start') return;
      if (searchCancelledRef.current || publicStateRef.current) return;
      startRefusedRef.current = true;
      // A room the player waits in is refused under the same reason as a running match.
      const { waitingLobbyId, primaryLobbyStatus, activeMatchId } = payload.stateSnapshot ?? {};
      const room = waitingLobbyId && primaryLobbyStatus !== 'active' && !activeMatchId;
      setBlockedBy(payload.reason !== 'ACTIVE_MATCH' ? null : payload.matchStarting ? 'match' : room ? 'lobby' : 'elsewhere');
      setSearchValue(null);
      setError(AUCTION_ERROR_GENERIC[locale]);
    };
    const rememberMatchId = (matchId: string | undefined | null) => {
      if (!matchId) return;
      try {
        window.sessionStorage.setItem(LAST_AUCTION_MATCH_KEY, matchId);
      } catch {
        // Storage unavailable → reload recovery just won't apply.
      }
    };
    const onMatchStarted = (payload: AuctionMatchStartedPayload) => {
      rememberMatchId(payload.matchId);
      apply({ type: 'match_started', payload });
    };
    const onState = (payload: AuctionStatePayload) => {
      // A full snapshot proves this socket is attached and hydrated — any
      // pending rejoin prompt is obsolete (stale prompts otherwise stick
      // forever, since nothing else clears them on this path), and a reload
      // restoration (if one was in flight) has succeeded.
      setRejoinAvailable(null);
      setRestoringFromReload(false);
      rememberMatchId(payload.matchId);
      apply({ type: 'state', payload });
    };
    const onRoundStarted = (payload: AuctionRoundStartedPayload) =>
      apply({ type: 'round_started', payload });
    const onClueRevealed = (payload: AuctionClueRevealedPayload) =>
      apply({ type: 'clue_revealed', payload });
    const onBiddingStarted = (payload: AuctionBiddingStartedPayload) =>
      apply({ type: 'bidding_started', payload });
    const onTurnStarted = (payload: AuctionTurnStartedPayload) =>
      apply({ type: 'turn_started', payload });
    const onBidAccepted = (payload: AuctionBidAcceptedPayload) =>
      apply({ type: 'bid_accepted', payload });
    const onFoldAccepted = (payload: AuctionFoldAcceptedPayload) =>
      apply({ type: 'fold_accepted', payload });
    const onTurnTimeout = (payload: AuctionTurnTimeoutPayload) =>
      apply({ type: 'turn_timeout', payload });
    const onRoundRevealed = (payload: AuctionRoundRevealedPayload) =>
      apply({ type: 'round_revealed', payload });
    const onSquadUpdated = (payload: AuctionSquadUpdatedPayload) =>
      apply({ type: 'squad_updated', payload });
    const onSoloPickStarted = (payload: AuctionSoloPickStartedPayload) =>
      apply({ type: 'solo_pick_started', payload });
    const onSoloPickSelected = (payload: AuctionSoloPickSelectedPayload) =>
      apply({ type: 'solo_pick_selected', payload });
    const onMatchFinished = (payload: AuctionMatchFinishedPayload) => {
      if (selfUserId) {
        setCoinsAwarded(payload.coinsByUserId?.[selfUserId] ?? 0);
        // Absent map = friendly lobby (no AP at stake): keep null so the
        // results screen hides AP entirely, rather than showing "+0 AP".
        setApEarned(payload.apByUserId ? (payload.apByUserId[selfUserId] ?? 0) : null);
      }
      // The match is over — a later reconnect must not try to re-attach to it.
      activeMatchIdRef.current = null;
      setDisconnectedSeatIds([]);
      apply({ type: 'match_finished', payload });
    };
    const onWaitingForReady = (payload: AuctionWaitingForReadyPayload) => {
      const offset = updateServerTimeOffset(payload.serverNow);
      // Everyone is already ready — the strip would otherwise linger over the
      // board until the next phase event happened to clear it.
      if (payload.totalCount > 0 && payload.readyCount >= payload.totalCount) {
        setWaitingForReady(null);
        return;
      }
      // While WE are the one the gate is waiting on (intro/reveal animation
      // still playing), "waiting for players" is nonsense — surface the strip
      // only once our own ack is in and we're genuinely held up by others.
      const selfPending =
        selfUserId !== null &&
        (payload.waitingUserIds?.includes(selfUserId) ?? false) &&
        !(payload.readyUserIds?.includes(selfUserId) ?? false);
      if (selfPending) {
        setWaitingForReady(null);
        return;
      }
      const forceStartsAtMs = Date.parse(payload.forceStartsAt);
      setWaitingForReady({
        ...payload,
        forceStartsAtMs: Number.isFinite(forceStartsAtMs)
          ? forceStartsAtMs
          : Date.now() + (offset ?? 0),
      });
    };
    // Another tab's search too: what this page sends after it is that search going on.
    const followSearch = (payload: AuctionSearchStartedPayload | AuctionSearchStatusPayload) => {
      const cancelled = recentCancel();
      // The search just cancelled, or before this page asked for anything what may be it.
      if (cancelled && (payload.searchId === cancelled.searchId || (!cancelled.searchId && autoStartTimerRef.current))) return;
      if (payload.searchId && payload.searchId === endedSearchIdRef.current) {
        endSearch(payload.searchId);
        return;
      }
      setError(null);
      setSearchValue(toAuctionSearchState('queued', payload));
      startRequestedRef.current = true;
      startSentRef.current = true;
      startRefusedRef.current = false;
      // Right after a cancel that knew no id this may be that search, and not the answer.
      if (!cancelled || cancelled.searchId) startUnansweredRef.current = null;
      setBlockedBy(null);
    };
    const onSearchStarted = (payload: AuctionSearchStartedPayload) => {
      // Under a table (or its podium) it is another tab's: taken over, leaving this page would cancel it.
      if (searchCancelledRef.current || externalMatchActiveRef.current) return;
      // Once a match is found the lineup is locked in — never downgrade back to
      // a queued/searching state (a late search echo after reconnect would
      // otherwise flip "3 found" back to "preparing").
      if (searchRef.current?.phase === 'match_found') return;
      followSearch(payload);
    };
    const onSearchStatus = (payload: AuctionSearchStatusPayload) => {
      if (searchCancelledRef.current || externalMatchActiveRef.current) return;
      if (searchRef.current?.phase === 'match_found') return;
      followSearch(payload);
    };
    const onMatchFound = (payload: AuctionMatchFoundPayload) => {
      if (searchCancelledRef.current) {
        ignoredMatchIdsRef.current.add(payload.matchId);
        return;
      }
      // Convert every server-owned pre-match boundary to this client's clock.
      // This keeps web/mobile on the same lineup, showdown and countdown even
      // when their device clocks differ.
      const measuredOffset = payload.serverNow
        ? updateServerTimeOffset(payload.serverNow)
        : serverTimeOffsetMsRef.current;
      const offset = measuredOffset ?? 0;
      const toClientTime = (value?: string): number | null => {
        const serverMs = value ? Date.parse(value) : NaN;
        return Number.isFinite(serverMs) ? serverMs - offset : null;
      };
      setSearchValue({
        phase: 'match_found',
        matchId: payload.matchId,
        searchId: searchRef.current?.searchId ?? null,
        locale: payload.locale,
        queuedUserCount: payload.humanUserIds.length,
        seatsNeeded: payload.botCount,
        fallbackAt: null,
        fallbackAtMs: null,
        botCount: payload.botCount,
        botPlayers: payload.botPlayers?.map((player) => ({ ...player })) ?? [],
        queuedPlayers: searchRef.current?.queuedPlayers ?? [],
        humanUserIds: [...payload.humanUserIds],
        lineupEndsAtMs: toClientTime(payload.lineupEndsAt),
        showdownEndsAtMs: toClientTime(payload.showdownEndsAt),
        countdownEndsAtMs: toClientTime(payload.countdownEndsAt),
      });
      startRequestedRef.current = true;
      // Remember the match we now belong to so a socket that (re)connects before
      // any state hydrates can still re-attach via auction:rejoin. Session
      // storage carries it across a hard reload (reload-recovery above).
      activeMatchIdRef.current = payload.matchId;
      try {
        window.sessionStorage.setItem(LAST_AUCTION_MATCH_KEY, payload.matchId);
      } catch {
        // Storage may be unavailable (private mode quotas); recovery just won't
        // survive a reload, which is the pre-existing behaviour.
      }

      // The match's state/round events are broadcast to the match room. The
      // server joins our sockets to that room at match creation, but if this
      // socket wasn't the one joined (timing/multi-socket), the match state
      // never arrives and we'd hang on "connecting players". If no public
      // state shows up shortly after match_found, reconnect ONCE — that fires
      // the server's rejoin-on-connect, which joins the room and re-emits
      // state. Guarded so it can't loop.
      if (matchFoundRejoinTimerRef.current) {
        clearTimeout(matchFoundRejoinTimerRef.current);
      }
      matchFoundRejoinTimerRef.current = setTimeout(() => {
        matchFoundRejoinTimerRef.current = null;
        if (
          !publicStateRef.current &&
          !externalMatchActiveRef.current &&
          !searchCancelledRef.current &&
          matchFoundRejoinKeyRef.current !== payload.matchId
        ) {
          matchFoundRejoinKeyRef.current = payload.matchId;
          reconnectSocket();
        }
      }, MATCH_FOUND_REJOIN_DELAY_MS);
    };
    const onSearchCancelled = (payload: AuctionSearchCancelledPayload) => {
      const { searchId } = payload;
      const cancelled = recentCancel();
      // This page has asked for nothing yet: the answer to a cancel of the page before.
      if (autoStartTimerRef.current && (!searchId || (cancelled && (!cancelled.searchId || cancelled.searchId === searchId)))) return;
      const shown = searchRef.current;
      // The server names the search that ended, and answers every start: neither the one on screen nor one still
      // waiting for its answer ends with another.
      const waiting = startUnansweredRef.current && !startRefusedRef.current;
      const showsAnother = Boolean(shown?.searchId) && shown?.phase !== 'cancelled' && shown?.searchId !== searchId;
      if (showsAnother || (waiting && searchId && shown?.searchId !== searchId)) {
        endedSearchIdRef.current = searchId ?? endedSearchIdRef.current;
        return;
      }
      endSearch(searchId);
    };
    const endSearch = (searchId: string | null) => {
      endedSearchIdRef.current = searchId ?? endedSearchIdRef.current;
      startRequestedRef.current = false;
      dropAutoStart();
      activeMatchIdRef.current = null;
      setSearchValue({
        phase: 'cancelled',
        searchId,
        locale,
        queuedUserCount: 0,
        seatsNeeded: 0,
        fallbackAt: null,
        fallbackAtMs: null,
        queuedPlayers: [],
        botCount: 0,
        botPlayers: [],
      });
    };
    const onOpponentDisconnected = (payload: AuctionOpponentDisconnectedPayload) => {
      updateServerTimeOffset(payload.serverNow);
      setError(null);
      setDisconnectedSeatIds((current) => (
        current.includes(payload.seatId) ? current : [...current, payload.seatId]
      ));
      // Play continues until the turn order reaches the missing seat, at which
      // point the board hard-pauses. Announce the drop now so that freeze has a
      // cause the other two players can see coming.
      setMatchNotice({ id: Date.now(), kind: 'opponent-disconnected', seatId: payload.seatId });
    };
    const onPaused = (payload: AuctionPausedPayload) => {
      const pauseOffset = updateServerTimeOffset(payload.serverNow);
      setDisconnectedSeatIds((current) => (
        current.includes(payload.seatId) ? current : [...current, payload.seatId]
      ));
      apply({
        type: 'state',
        payload: {
          matchId: payload.matchId,
          state: payload.state,
          stateVersion: payload.stateVersion,
          serverNow: payload.serverNow,
        },
      });
      setPause(toAuctionPauseState(payload, pauseOffset));
      setWaitingForReady(null);
      setPendingTurnActionValue(null);
    };
    const onResume = (payload: AuctionResumePayload) => {
      updateServerTimeOffset(payload.serverNow);
      apply({
        type: 'state',
        payload: {
          matchId: payload.matchId,
          state: payload.state,
          stateVersion: payload.stateVersion,
          serverNow: payload.serverNow,
        },
      });
      setPause(null);
      setDisconnectedSeatIds((current) => current.filter((seatId) => seatId !== payload.seatId));
      setResumeCountdownEndsAtMs(null);
      setRejoinAvailable(null);
      setError(null);
      if (payload.userId !== selfUserId) {
        setMatchNotice({ id: Date.now(), kind: 'opponent-returned', seatId: payload.seatId });
      }
    };
    const onRejoinAvailable = (payload: AuctionRejoinAvailablePayload) => {
      updateServerTimeOffset(payload.serverNow);
      setRejoinAvailable(payload);
    };
    const onResumeCountdown = (payload: AuctionResumeCountdownPayload) => {
      const offset = updateServerTimeOffset(payload.serverNow);
      const endsAtMs = Date.parse(payload.countdownEndsAt);
      setRejoinAvailable(null);
      setResumeCountdownEndsAtMs(
        Number.isFinite(endsAtMs) ? endsAtMs - (offset ?? 0) : Date.now() + 5000,
      );
    };
    const onPlayerForfeited = (payload: AuctionPlayerForfeitedPayload) => {
      updateServerTimeOffset(payload.serverNow);
      apply({
        type: 'state',
        payload: {
          matchId: payload.matchId,
          state: payload.state,
          stateVersion: payload.stateVersion,
          serverNow: payload.serverNow,
        },
      });
      setPause(null);
      setDisconnectedSeatIds((current) => current.filter((seatId) => seatId !== payload.seatId));
      setPendingTurnActionValue(null);
      // A three-player match just became a two-player one. Without this the
      // remaining players only saw lots quietly stop being contested.
      if (payload.userId !== selfUserId) {
        setMatchNotice({ id: Date.now(), kind: 'opponent-forfeited', seatId: payload.seatId });
      } else {
        // Our own forfeit: the server detaches us from the match room right
        // after this emit, so auction:match_finished never reaches us and
        // publicPhase never becomes 'finished'. Clear the start latch or the
        // results screen's "Play Again" silently no-ops.
        startRequestedRef.current = false;
        activeMatchIdRef.current = null;
        try {
          window.sessionStorage.removeItem(LAST_AUCTION_MATCH_KEY);
        } catch {
          // Storage unavailable — the in-memory state still transitions.
        }
      }
    };

    // Single source of truth for listeners: `bind` registers each handler AND
    // records the [event, handler] pair, so cleanup replays exactly what was
    // registered — no hand-mirrored `off` list to drift out of sync. Each call
    // site stays fully type-checked (handler must match the event's payload);
    // the cast is only on the socket.io plumbing, whose generic listener type
    // (FallbackToUntypedListener) doesn't simplify under a generic event param.
    type Listener = (...args: never[]) => void;
    const bound: Array<[keyof ServerToClientEvents, Listener]> = [];
    // socket.on/off are typed per-event via overloads that don't resolve under a
    // generic event param; treat them as (event, listener) only inside bind. Call
    // sites below stay fully type-checked — `handler` must match the event payload.
    const rawOn = socket.on.bind(socket) as (event: string, handler: Listener) => void;
    const bind = <E extends keyof ServerToClientEvents>(
      event: E,
      handler: ServerToClientEvents[E],
    ) => {
      rawOn(event, handler as Listener);
      bound.push([event, handler as Listener]);
    };

    bind('auction:error', onError);
    bind('session:blocked', onSessionBlocked);
    bind('auction:search_start', onSearchStarted);
    bind('auction:search_status', onSearchStatus);
    bind('auction:search_cancelled', onSearchCancelled);
    bind('auction:match_found', onMatchFound);
    bind('auction:match_started', onMatchStarted);
    bind('auction:state', onState);
    bind('auction:round_started', onRoundStarted);
    bind('auction:clue_revealed', onClueRevealed);
    bind('auction:bidding_started', onBiddingStarted);
    bind('auction:turn_started', onTurnStarted);
    bind('auction:bid_accepted', onBidAccepted);
    bind('auction:fold_accepted', onFoldAccepted);
    bind('auction:turn_timeout', onTurnTimeout);
    bind('auction:opponent_disconnected', onOpponentDisconnected);
    bind('auction:paused', onPaused);
    bind('auction:resume', onResume);
    bind('auction:rejoin_available', onRejoinAvailable);
    bind('auction:resume_countdown', onResumeCountdown);
    bind('auction:player_forfeited', onPlayerForfeited);
    bind('auction:round_revealed', onRoundRevealed);
    bind('auction:squad_updated', onSquadUpdated);
    bind('auction:solo_pick_started', onSoloPickStarted);
    bind('auction:solo_pick_selected', onSoloPickSelected);
    bind('auction:match_finished', onMatchFinished);
    bind('auction:waiting_for_ready', onWaitingForReady);

    return () => {
      for (const [event, handler] of bound) {
        socket.off(event, handler);
      }
      if (matchFoundRejoinTimerRef.current) {
        clearTimeout(matchFoundRejoinTimerRef.current);
        matchFoundRejoinTimerRef.current = null;
      }
    };
  }, [dropAutoStart, humanAvatarSeed, locale, selfUserId, setPendingTurnActionValue, setSearchValue, socket, updateServerTimeOffset]);

  const actions = useMemo<AuctionActions>(() => ({
    startGame: () => {
      requestStart({ force: publicPhase === 'finished' });
    },
    resetSearchLatch: () => {
      startRequestedRef.current = false;
    },
    retry: (options) => {
      const back = publicStateRef.current || attachUnavailable ? null : attachMatchId ?? (restoringFromReload ? activeMatchIdRef.current : null);
      if (!back) {
        startRequestedRef.current = false;
        requestStart({ force: publicPhase === 'finished', automatic: options?.automatic === true });
        return;
      }
      setError(null);
      // Offline, `connect` asks.
      if (socket.connected) socket.emit('auction:rejoin', { matchId: back });
    },
    placeBid: (amount: number) => {
      if (!matchId) return;
      if (pendingTurnActionRef.current) return;
      setPendingTurnActionValue({
        kind: 'bid',
        amount,
        matchId,
        roundId: currentRoundId,
      });
      socket.emit('auction:bid', { matchId, amount });
    },
    fold: () => {
      if (!matchId) return;
      if (pendingTurnActionRef.current) return;
      setPendingTurnActionValue({
        kind: 'fold',
        matchId,
        roundId: currentRoundId,
      });
      socket.emit('auction:fold', { matchId });
    },
    confirmRoundIntro: () => {
      if (!matchId || publicPhase !== 'clue_reveal' || !currentRoundId || publicStateVersion === null) return;
      const ackKey = getAuctionUiReadyKey(matchId, 'round', currentRoundId, publicStateVersion);
      roundReadyKeyRef.current = ackKey;
      if (!socket.connected || lastUiReadyAckKeyRef.current === ackKey) return;
      lastUiReadyAckKeyRef.current = ackKey;
      socket.emit('auction:ui_ready', {
        matchId,
        phase: 'round',
        roundId: currentRoundId,
        stateVersion: publicStateVersion,
      });
    },
    confirmReveal: () => {
      if (!matchId || publicPhase !== 'reveal' || !currentRoundId || publicStateVersion === null) return;
      const ackKey = getAuctionUiReadyKey(matchId, 'reveal', currentRoundId, publicStateVersion);
      revealReadyKeyRef.current = ackKey;
      if (!socket.connected || lastUiReadyAckKeyRef.current === ackKey) return;
      lastUiReadyAckKeyRef.current = ackKey;
      socket.emit('auction:ui_ready', {
        matchId,
        phase: 'reveal',
        roundId: currentRoundId,
        stateVersion: publicStateVersion,
      });
    },
    pickSoloOption: (option: 'A' | 'B') => {
      if (!matchId || !publicState?.soloPick) return;
      const pickKey = `${matchId}:${publicState.soloPick.startedAt}`;
      if (soloPickSentRef.current === pickKey) return;
      soloPickSentRef.current = pickKey;
      socket.emit('auction:solo_pick_select', { matchId, option });
    },
    forfeit: () => {
      if (!matchId) return;
      // Permanently leave the match. The server removes this seat, keeps the
      // match running for the others, and sends this player their result.
      if (socket.connected) {
        socket.emit('auction:forfeit', { matchId });
      }
    },
    rejoin: (rejoinMatchId: string) => {
      // Opt in to rejoin a paused match after a reload. matchId comes from the
      // rejoin_available prompt (publicState's matchId isn't set yet here).
      if (socket.connected) {
        socket.emit('auction:rejoin', { matchId: rejoinMatchId });
      }
    },
    setPhase: () => {},
    cancelSearch: () => {
      dropAutoStart();
      searchCancelledRef.current = true;
      startRequestedRef.current = false;
      activeMatchIdRef.current = null;
      setSearchValue((searchRef.current && {
        ...searchRef.current,
        phase: 'cancelled',
      }) ?? {
        phase: 'cancelled',
        searchId: null,
        locale: locale,
        queuedUserCount: 0,
        seatsNeeded: 0,
        fallbackAt: null,
        fallbackAtMs: null,
        queuedPlayers: [],
        botCount: 0,
        botPlayers: [],
      });
      if (socket.connected) emitSearchCancel();
    },
    pendingTurnAction,
  }), [
    dropAutoStart,
    emitSearchCancel,
    attachMatchId,
    attachUnavailable,
    restoringFromReload,
    locale,
    currentRoundId,
    matchId,
    pendingTurnAction,
    publicPhase,
    publicState,
    publicStateVersion,
    requestStart,
    setPendingTurnActionValue,
    setSearchValue,
    socket,
  ]);

  const status = getStatus({
    enabled,
    error,
    isConnected,
    state,
  });

  return {
    state,
    actions,
    humanPlayerId,
    matchId,
    status,
    error,
    isConnected,
    versionGapDetected: realtimeState.versionGapDetected,
    waitingForReady,
    pause,
    matchNotice,
    disconnectedSeatIds,
    rejoinAvailable,
    resumeCountdownEndsAtMs,
    search,
    blockedBy,
    coinsAwarded,
    apEarned,
    selfForfeited,
    attachUnavailable,
    restoringFromReload,
  };
}

function toAuctionSearchState(
  phase: AuctionSearchState['phase'],
  payload: AuctionSearchStartedPayload | AuctionSearchStatusPayload,
): AuctionSearchState {
  const fallbackAtMs = Date.parse(payload.fallbackAt);
  return {
    phase,
    searchId: payload.searchId,
    locale: payload.locale,
    queuedUserCount: payload.queuedUserCount,
    seatsNeeded: payload.seatsNeeded,
    fallbackAt: payload.fallbackAt,
    fallbackAtMs: Number.isFinite(fallbackAtMs) ? fallbackAtMs : null,
    queuedPlayers: payload.queuedPlayers?.map((player) => ({ ...player })) ?? [],
    botCount: payload.botCount ?? 0,
    botPlayers: [],
  };
}

function toAuctionPauseState(
  payload: AuctionPausedPayload | AuctionPlayerForfeitedPayload,
  serverTimeOffsetMs?: number | null,
): AuctionPauseState {
  const pauseUntil = 'pauseUntil' in payload ? payload.pauseUntil : new Date().toISOString();
  const parsedPauseUntilMs = Date.parse(pauseUntil);
  // Rebase onto this client's clock like every other server deadline here.
  // Without it a skewed clock showed a wrong — often instantly-zero —
  // countdown while the real grace window was still 30s long.
  const localPauseUntilMs = Number.isFinite(parsedPauseUntilMs)
    ? parsedPauseUntilMs - (serverTimeOffsetMs ?? 0)
    : Date.now();
  return {
    matchId: payload.matchId,
    seatId: payload.seatId,
    userId: payload.userId,
    pauseUntil,
    pauseUntilMs: localPauseUntilMs,
    graceMs: 'graceMs' in payload ? payload.graceMs : 0,
    remainingReconnects: 'remainingReconnects' in payload ? payload.remainingReconnects : 0,
    reason: payload.reason,
  };
}

// Map server auction error codes to friendly, localized messages. The server
// sends raw English + a code (e.g. "auction_search_blocked"); we never show
// that verbatim. Unknown codes fall back to a generic translated message.
const AUCTION_ERROR_MESSAGES: Record<string, Record<Locale, string>> = {
  auction_search_blocked: {
    en: "You're already in a match. Reconnecting…",
    ka: 'თქვენ უკვე მატჩში ხართ. ხელახლა დაკავშირება…',
    es: 'Ya estás en una partida. Reconectando…',
    tr: 'Zaten bir maçtasın. Yeniden bağlanılıyor…',
    ru: "Ты уже в матче. Переподключаемся…",
    pt: 'Você já está em uma partida. Reconectando…',
    de: 'Du bist schon in einem Match. Verbindung wird wiederhergestellt…',
    id: "Kamu sudah berada dalam pertandingan. Menghubungkan kembali…",
    ar: "أنت في مباراة بالفعل. جارٍ إعادة الاتصال…",
    it: "Sei già in una partita. Riconnessione in corso…",
    fr: 'Tu es déjà dans un match. Reconnexion…',
    el: 'Παίζεις ήδη σε αγώνα. Επανασύνδεση…',
  },
  auction_content_unavailable: {
    en: 'No auction content is available right now.',
    ka: 'ამჟამად აუქციონის კონტენტი მიუწვდომელია.',
    es: 'No hay contenido de subasta disponible ahora mismo.',
    tr: 'Şu anda kullanılabilir açık artırma içeriği yok.',
    ru: 'Сейчас аукцион недоступен.',
    pt: 'O conteúdo do leilão não está disponível no momento.',
    de: 'Momentan sind keine Auktionsinhalte verfügbar.',
    id: "Konten lelang pemain belum tersedia saat ini.",
    ar: "لا يتوفر محتوى للمزاد حاليًا.",
    it: "Al momento non sono disponibili contenuti per l’asta.",
    fr: 'Aucun contenu pour les enchères n’est disponible pour le moment.',
    el: 'Δεν υπάρχει διαθέσιμο περιεχόμενο δημοπρασίας αυτή τη στιγμή.',
  },
  // Turn-action rejections. These are the ones a player actually hits mid-match
  // (double-tap, losing a race to a rival, tapping after their turn passed), so
  // they must say what happened to the bid rather than "something went wrong".
  auction_not_current_turn: {
    en: "That turn has already passed — your bid wasn't placed.",
    ka: 'სვლა უკვე დასრულდა — თქვენი ფსონი არ განთავსდა.',
    es: 'Ese turno ya terminó; tu puja no se realizó.',
    tr: 'O tur çoktan geçti — teklifin verilmedi.',
    ru: "Этот ход уже прошёл — твоё предложение не принято.",
    pt: 'Essa rodada já passou — seu lance não foi realizado.',
    de: 'Diese Runde ist bereits vorbei — dein Gebot wurde nicht abgegeben.',
    id: "Giliran itu sudah lewat — tawaranmu tidak diajukan.",
    ar: "انتهى دورك بالفعل — لم يُقدَّم عرضك.",
    it: "Il turno è già passato: la tua offerta non è stata piazzata.",
    fr: 'Le tour est déjà passé — ton enchère n’a pas été placée.',
    el: 'Η σειρά σου πέρασε — η προσφορά σου δεν καταχωρίστηκε.',
  },
  auction_no_active_bidding: {
    en: 'Bidding is not open right now.',
    ka: 'ვაჭრობა ამჟამად დახურულია.',
    es: 'Las pujas no están abiertas ahora mismo.',
    tr: 'Teklif verme şu anda açık değil.',
    ru: 'Сейчас нельзя делать предложения.',
    pt: 'Não é possível dar lances no momento.',
    de: 'Gebote sind gerade nicht möglich.',
    id: "Lelang belum dibuka saat ini.",
    ar: "المزايدة غير مفتوحة حاليًا.",
    it: "Al momento non è possibile fare offerte.",
    fr: 'Les enchères ne sont pas ouvertes pour le moment.',
    el: 'Η υποβολή προσφορών δεν είναι διαθέσιμη τώρα.',
  },
  auction_seat_already_folded: {
    en: 'You already folded on this player.',
    ka: 'თქვენ უკვე გაჰყევით ამ მოთამაშეზე.',
    es: 'Ya te retiraste de la puja por este jugador.',
    tr: 'Bu oyuncu için zaten pas geçtin.',
    ru: 'Ты уже отказался от этого игрока.',
    pt: 'Você já desistiu de dar lances por este jogador.',
    de: 'Du hast bei diesem Spieler bereits gepasst.',
    id: "Kamu sudah mundur dari penawaran untuk pemain ini.",
    ar: "لقد انسحبت من المزايدة على هذا اللاعب بالفعل.",
    it: "Hai già passato su questo calciatore.",
    fr: 'Tu t’es déjà retiré des enchères pour ce joueur.',
    el: 'Έχεις ήδη αποσυρθεί για αυτόν τον παίκτη.',
  },
  auction_high_bidder_self_bid: {
    en: 'You already hold the highest bid.',
    ka: 'თქვენ უკვე გაქვთ უმაღლესი ფსონი.',
    es: 'Ya tienes la puja más alta.',
    tr: 'En yüksek teklif zaten sende.',
    ru: 'Твоё предложение уже самое высокое.',
    pt: 'Você já tem o maior lance.',
    de: 'Du hast bereits das höchste Gebot.',
    id: "Kamu sudah memegang tawaran tertinggi.",
    ar: "لديك أعلى عرض بالفعل.",
    it: "Hai già l’offerta più alta.",
    fr: 'Tu as déjà l’enchère la plus élevée.',
    el: 'Έχεις ήδη την υψηλότερη προσφορά.',
  },
  auction_seat_cannot_bid: {
    en: "You can't bid on this player.",
    ka: 'ამ მოთამაშეზე ვერ დადებთ ფსონს.',
    es: 'No puedes pujar por este jugador.',
    tr: 'Bu oyuncuya teklif veremezsin.',
    ru: "Ты не можешь сделать предложение за этого игрока.",
    pt: 'Você não pode dar lances por este jogador.',
    de: 'Du kannst für diesen Spieler kein Gebot abgeben.',
    id: "Kamu tidak bisa menawar pemain ini.",
    ar: "لا يمكنك المزايدة على هذا اللاعب.",
    it: "Non puoi fare offerte per questo calciatore.",
    fr: 'Tu ne peux pas enchérir sur ce joueur.',
    el: 'Δεν μπορείς να κάνεις προσφορά για αυτόν τον παίκτη.',
  },
  auction_invalid_bid: {
    en: "That bid isn't valid any more — the price moved.",
    ka: 'ფსონი აღარ არის მოქმედი — ფასი შეიცვალა.',
    es: 'Esa puja ya no es válida; el precio ha cambiado.',
    tr: 'Bu teklif artık geçerli değil — fiyat değişti.',
    ru: "Это предложение больше не действует — цена изменилась.",
    pt: 'Esse lance não é mais válido — o preço mudou.',
    de: 'Dieses Gebot ist nicht mehr gültig — der Preis hat sich geändert.',
    id: "Tawaran itu sudah tidak valid — harganya berubah.",
    ar: "لم يعد هذا العرض صالحًا — فقد تغيّر السعر.",
    it: "L’offerta non è più valida: il prezzo è cambiato.",
    fr: 'Cette enchère n’est plus valable — le prix a changé.',
    el: 'Η προσφορά δεν ισχύει πια — η τιμή άλλαξε.',
  },
  auction_solo_pick_not_yours: {
    en: "That choice belongs to another player.",
    ka: 'ეს არჩევანი სხვა მოთამაშეს ეკუთვნის.',
    es: 'Esa elección pertenece a otro jugador.',
    tr: 'Bu seçim başka bir oyuncuya ait.',
    ru: "Этот выбор принадлежит другому игроку.",
    pt: 'Essa escolha pertence a outro jogador.',
    de: 'Diese Auswahl gehört einem anderen Spieler.',
    id: "Pilihan itu milik pemain lain.",
    ar: "هذا الخيار يخص لاعبًا آخر.",
    it: "Questa scelta appartiene a un altro giocatore.",
    fr: 'Ce choix appartient à un autre joueur.',
    el: 'Αυτή η επιλογή ανήκει σε άλλον παίκτη.',
  },
};

const AUCTION_ERROR_GENERIC = {
  en: 'Something went wrong. Please try again.',
  ka: 'რაღაც შეცდომა მოხდა. სცადეთ თავიდან.',
  es: 'Algo salió mal. Inténtalo de nuevo.',
  tr: 'Bir şeyler ters gitti. Lütfen tekrar dene.',
  ru: 'Что-то пошло не так. Попробуй ещё раз.',
  pt: 'Algo deu errado. Tente novamente.',
  de: 'Etwas ist schiefgelaufen. Versuch es erneut.',
  id: "Terjadi kesalahan. Coba lagi.",
  ar: "حدث خطأ ما. يُرجى المحاولة مجددًا.",
  it: "Si è verificato un errore. Riprova.",
  fr: 'Une erreur s’est produite. Réessaie.',
  el: 'Κάτι πήγε στραβά. Δοκίμασε ξανά.',
};

function friendlyAuctionError(payload: AuctionErrorPayload, locale: Locale): string {
  const mapped = AUCTION_ERROR_MESSAGES[payload.code]?.[locale];
  return mapped ?? AUCTION_ERROR_GENERIC[locale];
}

function computeAuctionServerTimeOffsetMs(serverNow: string | undefined, receivedAtMs = Date.now()): number | undefined {
  if (!serverNow) return undefined;
  const serverNowMs = Date.parse(serverNow);
  return Number.isFinite(serverNowMs) ? serverNowMs - receivedAtMs : undefined;
}

function getAuctionEventServerNow(event: Parameters<typeof applyAuctionRealtimeEvent>[1]): string | undefined {
  return 'serverNow' in event.payload ? event.payload.serverNow : undefined;
}

function shouldClearPendingAfterEvent(event: Parameters<typeof applyAuctionRealtimeEvent>[1]): boolean {
  return (
    event.type === 'bid_accepted' ||
    event.type === 'fold_accepted' ||
    event.type === 'turn_started' ||
    event.type === 'turn_timeout' ||
    event.type === 'round_revealed' ||
    event.type === 'state' ||
    event.type === 'match_finished'
  );
}

function shouldClearWaitingForReadyAfterEvent(event: Parameters<typeof applyAuctionRealtimeEvent>[1]): boolean {
  return (
    event.type === 'clue_revealed' ||
    event.type === 'bidding_started' ||
    event.type === 'turn_started' ||
    event.type === 'round_revealed' ||
    event.type === 'solo_pick_started' ||
    event.type === 'match_finished' ||
    event.type === 'state'
  );
}

function shouldClearSearchAfterEvent(event: Parameters<typeof applyAuctionRealtimeEvent>[1]): boolean {
  // Keep match_found through the full lineup/showdown/countdown sequence. The
  // backend intentionally emits live state immediately after match_found so it
  // can open its all-human UI-ready gate; clearing here let React skip the
  // entire pre-match sequence on fast connections.
  return event.type === 'match_finished';
}

function getUiReadyPhase(phase: NonNullable<AuctionRealtimeState['publicState']>['phase']): AuctionUiReadyPhase | null {
  if (phase === 'clue_reveal') return 'round';
  if (phase === 'bidding') return 'bidding';
  if (phase === 'reveal') return 'reveal';
  return null;
}

function getAuctionUiReadyKey(
  matchId: string,
  phase: AuctionUiReadyPhase,
  roundId: string,
  stateVersion: number,
): string {
  return `${matchId}:${phase}:${roundId}:${stateVersion}`;
}

function getStatus({
  enabled,
  error,
  isConnected,
  state,
}: {
  enabled: boolean;
  error: string | null;
  isConnected: boolean;
  state: AuctionGameState | null;
}): AuctionConnectionStatus {
  if (!enabled) return 'auth_required';
  if (error && !state) return 'error';
  if (!isConnected) return 'connecting';
  if (!state) return 'searching';
  if (state.phase === 'results') return 'finished';
  return 'playing';
}
