'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRealtimeMatchSocket } from '@/lib/realtime/useRealtimeConnection';
import { takePageReload } from '@/lib/realtime/pageReload';
import { gridCommandBusy as commandBusy, useFootballGridStore } from '@/stores/footballGrid.store';
import type { FootballGridState, SessionBlockedPayload } from '@/lib/realtime/socket.types';
import { createRealtimeCommandId } from '@/lib/realtime/command-id';
import { markGridMatchLeftBehind } from '@/lib/realtime/socket-handlers';

interface UseRealtimeFootballGridOptions {
  enabled: boolean;
  selfUserId: string | null;
  locale: 'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar';
  /** League pack to queue for; defaults to the full European mix. */
  theme?: string;
  autoStart?: boolean;
  /**
   * 'queue' (default) searches for a human with the bot fallback; 'practice_bot'
   * is the guest "Play now" path — the server pairs a bot immediately. Every
   * start, retry and reconnect re-emit goes through the same mode.
   */
  startMode?: 'queue' | 'practice_bot';
  /** Board artwork warmed — the client only reports ready once it can render the reveal. */
  assetsReady?: boolean;
  /** The result is not on screen yet (the winning line is being shown): its delivery is not confirmed until it is. */
  holdCompletionAck?: boolean;
}

const PENDING_COMMAND_TIMEOUT_MS = 5_000;
const BARRIER_RETRY_INITIAL_MS = 1_000;
const BARRIER_RETRY_MAX_MS = 4_000;
const SEARCH_END_REASON_MS = 1_000;
const MATCH_STARTING_RETRY_MS = 2_500;
const REFUSAL_ERROR_MS = 5_000;

/** A "Prove it" challenge is being decided: no answers, passes or draw offers until it is. */
export function challengeOpen(state: FootballGridState): boolean {
  return state.challenge?.status === 'window' || state.challenge?.status === 'quiz';
}

/** The challenged footballer's name: sent with the quiz and the result, read off the square before that. */
export function challengePlayerName(state: FootballGridState): string {
  const challenge = state.challenge;
  if (!challenge) return '';
  return challenge.playerName || state.claims.find((claim) => claim.cellIndex === challenge.cellIndex)?.displayName || '';
}

/**
 * Whether `selfUserId` may call "Prove it" right now: on the rival's answer that would win the board ('window'), or
 * at the start of their own turn on the square the rival claimed the turn before.
 */
export function challengeTarget(state: FootballGridState, selfUserId: string | null): { cellIndex: number; playerName: string } | null {
  if (!selfUserId || state.phase !== 'turn') return null;
  const me = state.players.find((player) => player.userId === selfUserId);
  if (!me?.challengeAvailable) return null;
  const open = state.challenge;
  if (open?.status === 'window') {
    return open.byUserId === selfUserId ? { cellIndex: open.cellIndex, playerName: challengePlayerName(state) } : null;
  }
  if (open?.status === 'quiz' || state.currentPlayerUserId !== selfUserId) return null;
  const last = state.claims.find((claim) => claim.challengeable !== false && claim.claimantUserId !== selfUserId && claim.turnNumber === state.turnNumber - 1);
  return last ? { cellIndex: last.cellIndex, playerName: last.displayName ?? '' } : null;
}

function versionedCommand(state: FootballGridState) {
  return {
    matchId: state.matchId,
    commandId: createRealtimeCommandId(),
    expectedStateVersion: state.stateVersion,
  };
}

/**
 * The server sends an error beside its refusal, which may come once the page has left for Play and would greet the
 * next visit. That one error is dropped, for a moment and until any page starts a search.
 */
let hearErrorsAgain = () => {};
function ignoreRefusalError(): void {
  hearErrorsAgain();
  const drop = () => {
    if (useFootballGridStore.getState().error?.code === 'GRID_QUEUE_UNAVAILABLE') useFootballGridStore.setState({ error: null });
  };
  drop();
  const unsubscribe = useFootballGridStore.subscribe(drop);
  const timer = window.setTimeout(() => hearErrorsAgain(), REFUSAL_ERROR_MS);
  hearErrorsAgain = () => { window.clearTimeout(timer); unsubscribe(); };
}

export function useRealtimeFootballGrid({
  enabled,
  selfUserId,
  locale,
  theme = 'european',
  autoStart = true,
  startMode = 'queue',
  assetsReady = true,
  holdCompletionAck = false,
}: UseRealtimeFootballGridOptions) {
  const socket = useRealtimeMatchSocket({ enabled, selfUserId });
  // A start whose server reply has not arrived yet: a disconnect in that window
  // would otherwise lose it (the store is still idle, so reconnect would not retry).
  const startPendingRef = useRef(false);
  const searchSuppressedRef = useRef(false);
  // The pressed start went out: whatever is sent after it is this page resuming, not the player asking.
  const startSentRef = useRef(false);
  /** The last start was the page asking again by itself, not a press. */
  const resumedRef = useRef(false);
  const reloadedRef = useRef(false);
  // The search the last start asked for: null = none by name.
  const askedIdRef = useRef<string | null>(null);
  // A search was on this screen, or asked for by it.
  const searchedRef = useRef(false);
  // The server may hold a search nothing here shows yet: a start with no reply, or the one from before a reload.
  const unseenSearchRef = useRef<'start' | 'reload' | null>(null);
  useEffect(() => { if (takePageReload()) { reloadedRef.current = true; unseenSearchRef.current = 'reload'; } }, []);
  const emitStart = useCallback(() => {
    hearErrorsAgain();
    startPendingRef.current = true;
    // Sent offline it would wait in the socket's buffer and go out next to the one the reconnect sends.
    if (!socket.connected) return;
    // One that has ended is not what this start is about.
    const { state: searchState, searchId: shownId } = useFootballGridStore.getState().search;
    const searchId = searchState === 'idle' ? null : shownId;
    const start = { locale, theme, ...(startSentRef.current ? { resume: true, ...(searchId ? { searchId } : {}) } : {}) };
    resumedRef.current = startSentRef.current;
    startSentRef.current = true;
    unseenSearchRef.current = 'start';
    askedIdRef.current = start.searchId ?? null;
    searchedRef.current = true;
    if (startMode === 'practice_bot') socket.emit('grid:practice_bot_start', start);
    else socket.emit('grid:search_start', start);
  }, [locale, socket, startMode, theme]);
  const search = useFootballGridStore((current) => current.search);
  const state = useFootballGridStore((current) => current.state);
  const opponent = useFootballGridStore((current) => current.opponent);
  const capabilities = useFootballGridStore((current) => current.capabilities);
  const completed = useFootballGridStore((current) => current.completed);
  const series = useFootballGridStore((current) => current.series);
  const lastGameResult = useFootballGridStore((current) => current.lastGameResult);
  const rematch = useFootballGridStore((current) => current.rematch);
  const commandResult = useFootballGridStore((current) => current.lastCommandResult);
  const turnResolved = useFootballGridStore((current) => current.lastTurnResolved);
  const options = useFootballGridStore((current) => current.options);
  const answers = useFootballGridStore((current) => current.answers);
  const review = useFootballGridStore((current) => current.review);
  const pendingCommandId = useFootballGridStore((current) => current.pendingCommandId);
  const reportedAttemptIds = useFootballGridStore((current) => current.reportedAttemptIds);
  const error = useFootballGridStore((current) => current.error);
  useEffect(() => {
    // The search on screen was asked for again and refused: it is over, and the screen shows why.
    const latest = useFootballGridStore.getState();
    if (error && startPendingRef.current && latest.search.state === 'searching' && !latest.searchCancellationPending) {
      latest.setSearchState({ state: 'idle', searchId: latest.search.searchId });
    }
  }, [error]);
  useEffect(() => {
    // Another tab's search too: what this page sends after it is that search going on.
    if (search.state === 'searching' && !useFootballGridStore.getState().searchCancellationPending) {
      startSentRef.current = true;
      searchSuppressedRef.current = false;
    }
    // The server answered (search state, also the same one again, a match or a refusal): nothing is pending any more.
    // An idle one takes back the moment play was pressed, which a start of this page's own sets.
    // (One that names another search is that one's end, not an answer.)
    const ended = search.state === 'idle' && useFootballGridStore.getState().searchPressedAt === null
      && (!search.searchId || search.searchId === askedIdRef.current);
    // (A page just opened is idle too: that answers nothing.)
    if (search.state !== 'idle' || (ended && startPendingRef.current) || state || error) unseenSearchRef.current = null;
    if (search.state !== 'idle' || ended || state || error) startPendingRef.current = false;
  }, [error, search, state]);
  const typed = useFootballGridStore((current) => current.typed);
  const serverTimeOffsetMs = useFootballGridStore((current) => current.serverTimeOffsetMs);
  const autoStartAttemptedRef = useRef(false);
  const autoStartTimerRef = useRef<number | null>(null);
  /** This screen has no search (refused over a match of another game, or ended elsewhere): Play shows where the player is. */
  const [refused, setRefused] = useState(false);
  const barrierCommandRef = useRef<{ key: string; commandId: string } | null>(null);
  const acknowledgedCompletionTokenRef = useRef<string | null>(null);

  // A pending stale-result start; true when one was cancelled before it ran.
  const cancelAutoStartTimer = useCallback(() => {
    if (autoStartTimerRef.current === null) return false;
    window.clearTimeout(autoStartTimerRef.current);
    autoStartTimerRef.current = null;
    return true;
  }, []);

  const startSearch = useCallback(() => {
    if (!enabled) return;
    cancelAutoStartTimer();
    searchSuppressedRef.current = false;
    setRefused(false);
    autoStartAttemptedRef.current = true;
    // Mark BEFORE the reset: beginFreshSearch() nulls the match, so this is the
    // last moment the outgoing match id is observable.
    markGridMatchLeftBehind(useFootballGridStore.getState().state?.matchId);
    useFootballGridStore.getState().beginFreshSearch();
    startSentRef.current = false;
    emitStart();
  }, [cancelAutoStartTimer, emitStart, enabled]);

  useEffect(() => {
    if (!enabled || !autoStart || searchSuppressedRef.current) {
      // A start that never ran may run once the screen asks again.
      if (cancelAutoStartTimer()) autoStartAttemptedRef.current = false;
      return;
    }
    if (autoStartAttemptedRef.current) return;
    // Opening onto a live match resumes it. That is not a request for a new
    // search, not even after that match ends.
    if (state && state.phase !== 'terminal') {
      autoStartAttemptedRef.current = true;
      return;
    }
    // A terminal state does NOT block auto-start: setCompleted writes both
    // `completed` and a terminal `state`. A `matched` search left over from a
    // finished match is not a live search either; searching/pairing are.
    if (search.state === 'searching' || search.state === 'pairing') {
      // Another tab's search, followed here: what ends or resumes it is no press of this page. (One this page is
      // cancelling is on its way out, and the search asked for follows it.)
      if (!useFootballGridStore.getState().searchCancellationPending) autoStartAttemptedRef.current = startSentRef.current = true;
      return;
    }
    autoStartAttemptedRef.current = true;
    if (completed) {
      // A redelivered result from a match that terminated while the user was
      // away (e.g. a disconnect forfeit) landed just as they pressed PLAY.
      // Let the ack effect commit it first (rAF), then clear it and start the
      // fresh search — ranked/auction parity: the PLAY intent always wins
      // over a stale result screen. The timer lives in a ref so a redelivery
      // inside the window cannot cancel it; it re-checks the store when it fires.
      autoStartTimerRef.current = window.setTimeout(() => {
        autoStartTimerRef.current = null;
        const latest = useFootballGridStore.getState();
        if (latest.state && latest.state.phase !== 'terminal') return;
        if (latest.search.state === 'searching' || latest.search.state === 'pairing') return;
        markGridMatchLeftBehind(latest.state?.matchId);
        latest.beginFreshSearch();
        startSentRef.current = reloadedRef.current;
        emitStart();
      }, 250);
      return;
    }
    // Also what an earlier visit left: a finished match's search, or a cancel nobody answered, which would call off
    // this search the moment it starts.
    markGridMatchLeftBehind(useFootballGridStore.getState().state?.matchId);
    useFootballGridStore.getState().beginFreshSearch();
    startSentRef.current = reloadedRef.current;
    emitStart();
  }, [autoStart, cancelAutoStartTimer, completed, emitStart, enabled, search.state, state]);
  // The search on screen ended without a match or a reason (cancelled in another tab, a friend room joined): the screen
  // would show it running for ever.
  useEffect(() => {
    if (search.state !== 'idle') { searchedRef.current = true; return; }
    if (!searchedRef.current || startPendingRef.current) return;
    if (state || searchSuppressedRef.current) { searchedRef.current = false; return; }
    // The reason, when there is one, follows at once. (The end may be told twice: the wait then starts over.)
    const timer = window.setTimeout(() => {
      searchedRef.current = false;
      const latest = useFootballGridStore.getState();
      if (latest.search.state === 'idle' && !latest.state && !latest.error && !startPendingRef.current) setRefused(true);
    }, SEARCH_END_REASON_MS);
    return () => window.clearTimeout(timer);
  }, [search, state]);

  useEffect(() => () => {
    if (cancelAutoStartTimer()) autoStartAttemptedRef.current = false;
  }, [cancelAutoStartTimer]);

  useEffect(() => {
    if (!enabled) return;
    const handleConnect = () => {
      // Reconcile before retrying. The barrier retry keeps its command ID
      // across reconnects until the authoritative version changes.
      const latest = useFootballGridStore.getState();
      if (latest.state?.matchId) {
        socket.emit('grid:resync', { matchId: latest.state.matchId });
      } else if (((latest.search.state === 'searching' && !latest.searchCancellationPending) || startPendingRef.current) && !searchSuppressedRef.current) {
        emitStart();
      }
    };
    socket.on('connect', handleConnect);
    return () => {
      socket.off('connect', handleConnect);
    };
  }, [emitStart, enabled, socket]);

  useEffect(() => {
    if (!enabled) return;
    let retry: number | undefined;
    const onBlocked = ({ operation, reason, message, matchStarting, stateSnapshot }: SessionBlockedPayload) => {
      if (operation !== 'grid:search_start' && operation !== 'grid:practice_bot_start') return;
      window.clearTimeout(retry);
      if (matchStarting) {
        retry = window.setTimeout(() => {
          const latest = useFootballGridStore.getState();
          if (startPendingRef.current && !searchSuppressedRef.current && !latest.state && !latest.error) emitStart();
        }, MATCH_STARTING_RETRY_MS);
        return;
      }
      startPendingRef.current = false;
      unseenSearchRef.current = null;
      searchSuppressedRef.current = true;
      // In a friend's room since: Play leads back there, and a retry from here would take the player out of it.
      const inRoom = resumedRef.current && reason === 'QUEUE_UNAVAILABLE' && stateSnapshot?.waitingLobbyId && !stateSnapshot.activeMatchId;
      if (inRoom) ignoreRefusalError();
      if (reason === 'ACTIVE_MATCH' || inRoom) setRefused(true);
      else useFootballGridStore.getState().setError({ code: 'GRID_QUEUE_UNAVAILABLE', message });
    };
    socket.on('session:blocked', onBlocked);
    return () => {
      window.clearTimeout(retry);
      socket.off('session:blocked', onBlocked);
    };
  }, [emitStart, enabled, socket]);

  const selfParticipant = state?.players.find((player) => player.userId === selfUserId);
  const barrierEvent = state?.phase === 'handoff' && selfParticipant && !selfParticipant.handoffAcknowledged
    ? 'grid:match_found_ack'
    : state?.phase === 'loading' && selfParticipant && !selfParticipant.ready && assetsReady
      ? 'grid:client_ready'
      : null;
  const barrierMatchId = state?.matchId;
  const barrierVersion = state?.stateVersion;

  useEffect(() => {
    if (!enabled || !selfUserId || !barrierEvent || !barrierMatchId || barrierVersion === undefined) return;
    const key = `${selfUserId}:${barrierEvent}:${barrierMatchId}:${barrierVersion}`;
    if (barrierCommandRef.current?.key !== key) {
      barrierCommandRef.current = { key, commandId: createRealtimeCommandId() };
    }
    const command = {
      matchId: barrierMatchId,
      commandId: barrierCommandRef.current.commandId,
      expectedStateVersion: barrierVersion,
    };
    let retryDelayMs = BARRIER_RETRY_INITIAL_MS;
    let timerId: number;
    const send = (retry: boolean) => {
      const latest = useFootballGridStore.getState().state;
      const me = latest?.players.find((player) => player.userId === selfUserId);
      if (latest?.matchId !== barrierMatchId || latest.stateVersion !== barrierVersion || !me) return;
      const waiting = barrierEvent === 'grid:client_ready'
        ? latest.phase === 'loading' && !me.ready
        : latest.phase === 'handoff' && !me.handoffAcknowledged;
      if (!waiting) return;
      // Do not accumulate buffered commands while the transport is offline.
      if (socket.connected) {
        socket.emit(barrierEvent, command);
        if (retry) socket.emit('grid:resync', { matchId: barrierMatchId });
      }
      timerId = window.setTimeout(() => send(true), retryDelayMs);
      retryDelayMs = Math.min(retryDelayMs * 2, BARRIER_RETRY_MAX_MS);
    };
    send(false);
    return () => window.clearTimeout(timerId);
  }, [barrierEvent, barrierMatchId, barrierVersion, enabled, selfUserId, socket]);

  const activeMatchId = state?.matchId ?? null;
  const activeMatchIsTerminal = state?.phase === 'terminal';
  const handoffAcknowledged = Boolean(
    selfUserId && state?.players.find((player) => player.userId === selfUserId)?.handoffAcknowledged,
  );

  useEffect(() => {
    if (!enabled || !activeMatchId || activeMatchIsTerminal || !handoffAcknowledged) return;
    const heartbeat = () => socket.emit('grid:presence_heartbeat', { matchId: activeMatchId });
    heartbeat();
    const intervalId = window.setInterval(heartbeat, 5_000);
    return () => window.clearInterval(intervalId);
  }, [activeMatchId, activeMatchIsTerminal, enabled, handoffAcknowledged, socket]);

  // A live answer check holds the command until its cutoff: the watchdog waits that long, plus the usual grace.
  const checkingUntil = useFootballGridStore((current) => current.checking?.until ?? null);
  // A check nothing ended by its cutoff (a lost event, a tab restored mid-check) is dropped and the state fetched again.
  useEffect(() => {
    if (!enabled || !checkingUntil) return;
    const timerId = window.setTimeout(() => {
      const latest = useFootballGridStore.getState();
      if (latest.checking?.until !== checkingUntil) return;
      latest.expireChecking(checkingUntil);
      if (latest.state?.matchId) socket.emit('grid:resync', { matchId: latest.state.matchId });
    }, Math.max(0, Date.parse(checkingUntil) + 3_000 - (Date.now() + serverTimeOffsetMs)));
    return () => window.clearTimeout(timerId);
  }, [checkingUntil, enabled, serverTimeOffsetMs, socket]);
  useEffect(() => {
    if (!enabled || !pendingCommandId) return;
    const checkingLeftMs = checkingUntil
      ? Date.parse(checkingUntil) - (Date.now() + serverTimeOffsetMs)
      : 0;
    const timerId = window.setTimeout(() => {
      const latest = useFootballGridStore.getState();
      if (latest.pendingCommandId !== pendingCommandId) return;
      latest.markCommandPending(null);
      if (latest.state?.matchId) {
        socket.emit('grid:resync', { matchId: latest.state.matchId });
      }
    }, Math.max(PENDING_COMMAND_TIMEOUT_MS, checkingLeftMs + PENDING_COMMAND_TIMEOUT_MS));
    return () => window.clearTimeout(timerId);
  }, [checkingUntil, enabled, pendingCommandId, serverTimeOffsetMs, socket]);

  // The terminal outbox is acknowledged only after React has committed the
  // full results payload. A reload before this effect simply causes the server
  // to redeliver it with a fresh token, so results are never lost in transit.
  useEffect(() => {
    if (!completed || holdCompletionAck || acknowledgedCompletionTokenRef.current === completed.ackToken) return;
    const frameId = window.requestAnimationFrame(() => {
      acknowledgedCompletionTokenRef.current = completed.ackToken;
      socket.emit('grid:completed_ack', {
        matchId: completed.matchId,
        terminalStateVersion: completed.terminalStateVersion,
        ackToken: completed.ackToken,
      });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [completed, holdCompletionAck, socket]);

  const cancelSearch = useCallback(() => {
    searchSuppressedRef.current = true;
    startPendingRef.current = false;
    cancelAutoStartTimer();
    const current = useFootballGridStore.getState();
    // With no search anywhere the server has nothing to answer, and the wait for it would call off the next match.
    if (unseenSearchRef.current || current.search.state !== 'idle') {
      current.requestSearchCancellation(current.search.state === 'idle' ? null : current.search.searchId, unseenSearchRef.current !== 'reload');
    }
    if (current.search.searchId) socket.emit('grid:search_cancel', { searchId: current.search.searchId });
  }, [cancelAutoStartTimer, socket]);

  const submitAnswer = useCallback((cellIndex: number, text: string) => {
    const current = useFootballGridStore.getState();
    const snapshot = current.state;
    if (
      !snapshot ||
      !selfUserId ||
      snapshot.phase !== 'turn' ||
      challengeOpen(snapshot) ||
      snapshot.currentPlayerUserId !== selfUserId ||
      commandBusy(current) ||
      snapshot.claims.some((claim) => claim.cellIndex === cellIndex) ||
      !text.trim()
    ) return false;
    const command = versionedCommand(snapshot);
    current.markCommandPending(command.commandId, cellIndex);
    socket.emit('grid:submit_answer', {
      ...command,
      cellIndex,
      text: text.trim(),
      locale,
    });
    return true;
  }, [locale, selfUserId, socket]);

  const pass = useCallback(() => {
    const current = useFootballGridStore.getState();
    const snapshot = current.state;
    if (
      !snapshot ||
      !selfUserId ||
      snapshot.phase !== 'turn' ||
      challengeOpen(snapshot) ||
      snapshot.currentPlayerUserId !== selfUserId ||
      commandBusy(current)
    ) return false;
    const command = versionedCommand(snapshot);
    current.markCommandPending(command.commandId);
    socket.emit('grid:pass', command);
    return true;
  }, [selfUserId, socket]);

  const forfeit = useCallback(() => {
    const current = useFootballGridStore.getState();
    // A confirmed quit goes out even while another command waits: the player has already closed the game.
    if (!current.state || current.state.phase === 'terminal') return false;
    const command = versionedCommand(current.state);
    current.markCommandPending(command.commandId);
    socket.emit('grid:forfeit', command);
    return true;
  }, [socket]);

  /** Offers a draw during a live turn (either player's). Lapses when the turn ends. */
  const offerDraw = useCallback(() => {
    const current = useFootballGridStore.getState();
    const snapshot = current.state;
    if (!snapshot || !selfUserId || snapshot.phase !== 'turn' || challengeOpen(snapshot) || snapshot.drawOffer || commandBusy(current)) return false;
    const me = snapshot.players.find((player) => player.userId === selfUserId);
    if (me && (me.drawOfferLockedUntilTurn ?? 0) > snapshot.turnNumber) return false;
    const command = versionedCommand(snapshot);
    current.markCommandPending(command.commandId);
    socket.emit('grid:draw_offer', command);
    return true;
  }, [selfUserId, socket]);

  const respondToDraw = useCallback((accept: boolean) => {
    const current = useFootballGridStore.getState();
    const snapshot = current.state;
    if (!snapshot || !selfUserId || !snapshot.drawOffer || snapshot.drawOffer.byUserId === selfUserId || commandBusy(current)) return false;
    const command = versionedCommand(snapshot);
    current.markCommandPending(command.commandId);
    socket.emit('grid:draw_respond', { ...command, accept });
    return true;
  }, [selfUserId, socket]);

  /** "Prove it": doubts the rival's last answer. They get a quick quiz on that footballer. */
  const callChallenge = useCallback(() => {
    const current = useFootballGridStore.getState();
    const snapshot = current.state;
    if (!snapshot || commandBusy(current) || !challengeTarget(snapshot, selfUserId)) return false;
    const command = versionedCommand(snapshot);
    current.markCommandPending(command.commandId);
    socket.emit('grid:challenge_call', command);
    return true;
  }, [selfUserId, socket]);

  /** The challenged player's answer to the next quiz question; the server judges it at once. */
  const pickChallenge = useCallback((question: number, pick: number) => {
    const current = useFootballGridStore.getState();
    const snapshot = current.state;
    if (!snapshot || !selfUserId || commandBusy(current)) return false;
    if (snapshot.challenge?.status !== 'quiz' || snapshot.challenge.targetUserId !== selfUserId) return false;
    if ((snapshot.challenge.picks?.length ?? 0) !== question) return false;
    const command = versionedCommand(snapshot);
    current.markCommandPending(command.commandId);
    socket.emit('grid:challenge_pick', { ...command, question, pick });
    return true;
  }, [selfUserId, socket]);

  /** Lets a board-winning answer stand without challenging it. */
  const waiveChallenge = useCallback(() => {
    const current = useFootballGridStore.getState();
    const snapshot = current.state;
    if (!snapshot || !selfUserId || commandBusy(current)) return false;
    if (snapshot.challenge?.status !== 'window' || snapshot.challenge.byUserId !== selfUserId) return false;
    const command = versionedCommand(snapshot);
    current.markCommandPending(command.commandId);
    socket.emit('grid:challenge_waive', command);
    return true;
  }, [selfUserId, socket]);

  const reportMissingAnswer = useCallback((attemptId: string) => {
    const current = useFootballGridStore.getState();
    if (!attemptId || current.reportedAttemptIds.includes(attemptId)) return false;
    socket.emit('grid:report_missing_answer', { attemptId });
    return true;
  }, [socket]);

  /** The result's review: both replies land in the store. */
  const requestReview = useCallback((matchId: string) => { socket.emit('grid:review_request', { matchId }); }, [socket]);
  const requestAnswers = useCallback((matchId: string, cellIndex: number) => { socket.emit('grid:answers_request', { matchId, cellIndex }); }, [socket]);

  const acceptRematch = useCallback(() => {
    const current = useFootballGridStore.getState();
    if (!current.completed || !current.rematch || current.rematch.status !== 'pending') return false;
    socket.emit('grid:rematch_accept', {
      matchId: current.completed.matchId,
      commandId: createRealtimeCommandId(),
      expectedSeriesVersion: current.rematch.seriesVersion,
    });
    return true;
  }, [socket]);

  const declineRematch = useCallback(() => {
    const current = useFootballGridStore.getState();
    if (!current.completed || !current.rematch || current.rematch.status !== 'pending') return false;
    socket.emit('grid:rematch_decline', {
      matchId: current.completed.matchId,
      expectedSeriesVersion: current.rematch.seriesVersion,
    });
    return true;
  }, [socket]);

  const clear = useCallback(() => {
    searchSuppressedRef.current = true;
    cancelAutoStartTimer();
    useFootballGridStore.getState().clear();
  }, [cancelAutoStartTimer]);

  const clearCommandFeedback = useCallback(() => {
    useFootballGridStore.getState().clearCommandFeedback();
  }, []);

  const me = useMemo(
    () => state?.players.find((player) => player.userId === selfUserId) ?? null,
    [selfUserId, state],
  );

  return {
    search,
    refused,
    state,
    series,
    lastGameResult,
    me,
    opponent,
    capabilities,
    completed,
    rematch,
    commandResult,
    turnResolved,
    options,
    answers,
    review,
    pendingCommandId,
    reportedAttemptIds,
    error,
    typed,
    serverTimeOffsetMs,
    actions: {
      startSearch,
      cancelSearch,
      submitAnswer,
      pass,
      forfeit,
      offerDraw,
      respondToDraw,
      callChallenge,
      pickChallenge,
      waiveChallenge,
      reportMissingAnswer,
      requestReview,
      requestAnswers,
      acceptRematch,
      declineRematch,
      clearCommandFeedback,
      clear,
    },
  };
}
