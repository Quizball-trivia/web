import { create } from 'zustand';
import { forgetLiveMatch, rememberLiveMatch } from './liveMatchHint';
import type {
  GridCheckingPayload,
  ErrorPayload,
  FootballGridAnswersPayload,
  FootballGridCommandResultPayload,
  FootballGridCompletedPayload,
  FootballGridMatchFoundPayload,
  FootballGridOption,
  FootballGridOptionsPayload,
  FootballGridRematchStatePayload,
  FootballGridReviewPayload,
  FootballGridSearchStatePayload,
  FootballGridSeriesInfo,
  FootballGridState,
  FootballGridStatePayload,
  FootballGridTurnResolvedPayload,
  OpponentInfo,
} from '@/lib/realtime/socket.types';

/** The game that just ended inside a still-running series, shown as a splash until the next board is live. */
export interface FootballGridLastGameResult {
  matchId: string;
  winnerUserId: string | null;
  completionReason: FootballGridState['completionReason'];
  series: FootballGridSeriesInfo;
}

/** A typed answer the server is live-checking, for the state version it was typed on; any newer state ends it. */
export type FootballGridChecking = GridCheckingPayload;

/** The check still holds for this state: same match, same version, still a turn, not run out. */
export function liveCheckingFor(checking: FootballGridChecking | null, state: FootballGridState | null, nowMs?: number): FootballGridChecking | null {
  if (!checking || !state || state.phase !== 'turn') return null;
  if (checking.matchId !== state.matchId || checking.stateVersion !== state.stateVersion) return null;
  // A little past the cutoff the server has decided; the state is on its way.
  return nowMs === undefined || Date.parse(checking.until) + 3_000 > nowMs ? checking : null;
}

/** A command is still being decided: one this tab sent, or a live check seen after a reload (the server holds the move). */
export function gridCommandBusy(current: Pick<FootballGridStoreState, 'pendingCommandId' | 'checking' | 'state'>): boolean {
  return Boolean(current.pendingCommandId || liveCheckingFor(current.checking, current.state));
}

interface FootballGridStoreState {
  search: FootballGridSearchStatePayload;
  state: FootballGridState | null;
  /** When a search was asked for here (this device's clock), until the server answers or refuses it. */
  searchPressedAt: number | null;
  checking: FootballGridChecking | null;
  supersededMatchIds: string[];
  /** Given up by a cancelled search before it was opened. The server keeps it when another tab had opened it. */
  calledOffMatchId: string | null;
  /** Best-of-N progress for the current match's series; null for legacy single games. */
  series: FootballGridSeriesInfo | null;
  lastGameResult: FootballGridLastGameResult | null;
  opponent: OpponentInfo | null;
  /** What the player plays when he takes a square, the rival misses or he wins the board (none: null). */
  myMoments: FootballGridMatchFoundPayload['moments'] | null;
  capabilities: FootballGridMatchFoundPayload['capabilities'] | null;
  completed: FootballGridCompletedPayload | null;
  rematch: FootballGridRematchStatePayload | null;
  lastCommandResult: FootballGridCommandResultPayload | null;
  lastTurnResolved: FootballGridTurnResolvedPayload | null;
  /** The four footballers offered this turn, by cell (null = the cell has none to offer); stale once the turn moves on. */
  options: { matchId: string; turnNumber: number; byCell: Record<number, FootballGridOption[] | null> } | null;
  /** The result's review: accepted answers by `matchId:cell`, and the finished boards of the series. */
  answers: Record<string, FootballGridAnswersPayload>;
  review: FootballGridReviewPayload | null;
  pendingCommandId: string | null;
  reportedAttemptIds: string[];
  searchCancellationPending: boolean;
  /** The search that cancel is about; null while its page knew no id for it. */
  searchCancellationId: string | null;
  /** Without an id it is about a search of that moment: one that turns up later was started since, in another tab. */
  searchCancellationUntil: number;
  error: ErrorPayload | null;
  /** Until when that one error is waited for; 0 when none is. */
  refusalErrorUntil: number;
  /** The last name sent: where it was typed, and the error it came back with. */
  typed: { commandId: string; matchId: string; turnNumber: number; cellIndex: number; error: ErrorPayload | null } | null;
  serverTimeOffsetMs: number;
  setSearchState: (payload: FootballGridSearchStatePayload) => void;
  setMatchFound: (payload: FootballGridMatchFoundPayload) => void;
  setState: (payload: FootballGridStatePayload) => void;
  setChecking: (payload: GridCheckingPayload) => void;
  /** No check runs for this state version any more (decided, or its move was cancelled). */
  endChecking: (payload: { matchId: string; stateVersion: number }) => void;
  /** A check past its cutoff (plus grace) that nothing ended: drop it; the caller asks the server for the state. */
  expireChecking: (until: string) => void;
  setCompleted: (payload: FootballGridCompletedPayload) => void;
  setRematch: (payload: FootballGridRematchStatePayload) => void;
  setCommandResult: (payload: FootballGridCommandResultPayload) => void;
  setTurnResolved: (payload: FootballGridTurnResolvedPayload) => void;
  setOptions: (payload: FootballGridOptionsPayload) => void;
  setAnswers: (payload: FootballGridAnswersPayload) => void;
  setReview: (payload: FootballGridReviewPayload) => void;
  markCommandPending: (commandId: string | null, cellIndex?: number) => void;
  clearCommandFeedback: () => void;
  markAttemptReported: (attemptId: string) => void;
  setError: (payload: ErrorPayload | null) => void;
  /**
   * The page leaves for Play over a refused search. The error the server sends beside the refusal, already here or on its
   * way, is skipped once: it would greet the next visit.
   */
  skipRefusalError: () => void;
  /** Records an earlier series game's result that arrived after the next handoff. */
  recordPreviousGameResult: (payload: FootballGridCompletedPayload) => void;
  clearLastGameResult: () => void;
  /** `startSent`: this page's own start may still be on its way; otherwise only what a reload left behind can turn up. */
  requestSearchCancellation: (searchId?: string | null, startSent?: boolean) => void;
  forgetSearchCancellation: () => void;
  /** Pairing won the race against a cancel: the match is given up unseen, so nothing it still sends may open it. */
  dropCancelledMatch: (matchId: string) => void;
  /** It is being played after all (opened in another tab): it may be shown again. */
  reviveCalledOffMatch: (matchId: string) => void;
  beginFreshSearch: () => void;
  clear: () => void;
}

const IDLE_SEARCH: FootballGridSearchStatePayload = {
  state: 'idle',
  searchId: null,
};

/** The rival and both players' celebrations. A redelivery of the match that comes without them does not take them away. */
function withMoments(payload: FootballGridMatchFoundPayload, known: Pick<FootballGridStoreState, 'opponent' | 'myMoments'> | null) {
  const theirs = payload.opponent.items?.moments ?? (known?.opponent?.id === payload.opponent.id ? known.opponent.items?.moments : undefined);
  return {
    opponent: theirs ? { ...payload.opponent, items: { ...payload.opponent.items, moments: theirs } } : payload.opponent,
    myMoments: payload.moments ?? known?.myMoments ?? null,
  };
}

function resetGridState() {
  return {
    search: IDLE_SEARCH,
    state: null,
    searchPressedAt: null,
    checking: null,
    supersededMatchIds: [],
    calledOffMatchId: null,
    series: null,
    lastGameResult: null,
    opponent: null,
    myMoments: null,
    capabilities: null,
    completed: null,
    rematch: null,
    lastCommandResult: null,
    lastTurnResolved: null,
    options: null,
    answers: {},
    review: null,
    pendingCommandId: null,
    reportedAttemptIds: [],
    searchCancellationPending: false,
    searchCancellationId: null,
    searchCancellationUntil: 0,
    error: null,
    refusalErrorUntil: 0,
    typed: null,
    serverTimeOffsetMs: 0,
  };
}

function serverOffset(serverNow: string): number {
  const serverMs = Date.parse(serverNow);
  return Number.isFinite(serverMs) ? serverMs - Date.now() : 0;
}

function isOlderState(current: FootballGridState | null, incoming: FootballGridState): boolean {
  return Boolean(current?.matchId === incoming.matchId && incoming.stateVersion < current.stateVersion);
}

function isPreviousSeriesGame(current: FootballGridStoreState, payload: FootballGridStatePayload): boolean {
  return Boolean(current.state?.matchId !== payload.matchId && current.series && payload.series
    && current.series.seriesId === payload.series.seriesId
    && payload.series.gameIndex <= current.series.gameIndex);
}

function shouldIgnoreSnapshot(current: FootballGridStoreState, payload: FootballGridStatePayload): boolean {
  if (current.supersededMatchIds.includes(payload.matchId) || isOlderState(current.state, payload.state)) return true;
  if (!current.state || current.state.matchId === payload.matchId) return false;
  // Ordinary events cannot change matches, except a forward step within the
  // authoritative series (the next handoff may still be in transit).
  return !current.series || !payload.series || current.series.seriesId !== payload.series.seriesId
    || payload.series.gameIndex <= current.series.gameIndex;
}

/** Search and match times come from two server clocks; a match its own search made must never look older than it. */
const SEARCH_CLOCK_SLACK_MS = 1_000;
const START_REPLY_MS = 15_000;
const RELOAD_LEFTOVER_MS = 5_000;
const REFUSAL_ERROR = 'GRID_QUEUE_UNAVAILABLE';
const REFUSAL_ERROR_MS = 5_000;

/** The missed result of an earlier match: it comes when the player is next online, and may land on the next board or search. */
function isEarlierMatch(current: FootballGridStoreState, payload: FootballGridCompletedPayload): boolean {
  const createdAt = Date.parse(payload.state.createdAt ?? '');
  if (!Number.isFinite(createdAt)) return false;
  if (current.state) return current.state.matchId !== payload.matchId && createdAt < Date.parse(current.state.createdAt ?? '');
  const searchedAt = current.search.state !== 'idle' && current.search.queuedAt
    ? Date.parse(current.search.queuedAt)
    : current.searchPressedAt === null ? Number.NaN : current.searchPressedAt + serverOffset(payload.serverNow);
  return createdAt < searchedAt - SEARCH_CLOCK_SLACK_MS;
}

function retireCurrentMatch(current: FootballGridStoreState, nextMatchId?: string): string[] {
  const matchId = current.state?.matchId;
  return matchId && matchId !== nextMatchId && !current.supersededMatchIds.includes(matchId)
    ? [...current.supersededMatchIds, matchId]
    : current.supersededMatchIds;
}

function lastGameResultFrom(payload: FootballGridCompletedPayload): FootballGridLastGameResult | null {
  if (!payload.series || payload.series.finished) return null;
  return {
    matchId: payload.matchId,
    winnerUserId: payload.state.winnerUserId,
    completionReason: payload.state.completionReason,
    series: payload.series,
  };
}

export const useFootballGridStore = create<FootballGridStoreState>((set) => ({
  search: IDLE_SEARCH,
  state: null,
  searchPressedAt: null,
  checking: null,
  supersededMatchIds: [],
  calledOffMatchId: null,
  series: null,
  lastGameResult: null,
  opponent: null,
  myMoments: null,
  capabilities: null,
  completed: null,
  rematch: null,
  lastCommandResult: null,
  lastTurnResolved: null,
  options: null,
  answers: {},
  review: null,
  pendingCommandId: null,
  reportedAttemptIds: [],
  searchCancellationPending: false,
  searchCancellationId: null,
  searchCancellationUntil: 0,
  error: null,
  refusalErrorUntil: 0,
  typed: null,
  serverTimeOffsetMs: 0,

  setSearchState: (payload) => set((current) => {
    if (
      payload.state === 'idle' &&
      current.search.searchId &&
      payload.searchId &&
      payload.searchId !== current.search.searchId
    ) {
      return current;
    }
    // The end of a search can be told twice; the telling that carries no reason must not take the reason away.
    if (payload.state === 'idle' && !payload.reason && current.search.state === 'idle' && current.search.reason
      && (!payload.searchId || payload.searchId === current.search.searchId)) return current;
    return {
      // Only 'searching' carries the time; the later steps of the same search keep it.
      search: payload.queuedAt || !payload.searchId || payload.searchId !== current.search.searchId || payload.state === 'idle'
        ? payload : { ...payload, queuedAt: current.search.queuedAt },
      searchPressedAt: payload.state === 'idle' ? null : current.searchPressedAt,
      searchCancellationPending: payload.state === 'idle' ? false : current.searchCancellationPending,
      error: payload.state === 'searching' ? null : current.error,
    };
  }),

  setMatchFound: (payload) => set((current) => {
    if (current.supersededMatchIds.includes(payload.matchId) || isPreviousSeriesGame(current, payload)) return current;
    if (current.state?.matchId === payload.matchId && isOlderState(current.state, payload.state)) {
      // A resync handoff that lost the race with a newer snapshot still carries the
      // opponent and capabilities this tab may never have seen: keep the newer
      // state, take the bootstrap metadata.
      return {
        search: { state: 'matched' as const, searchId: null },
        series: current.series ?? payload.series ?? null,
        ...withMoments(payload, current),
        capabilities: payload.capabilities,
      };
    }
    if (isOlderState(current.state, payload.state)) return current;
    if (current.state?.matchId === payload.matchId) {
      // Rejoin/redelivery enriches the same match without clearing its result,
      // pending command, or feedback. A stale handoff cannot rewind the board.
      return {
        search: { state: 'matched' as const, searchId: null },
        state: payload.state,
        series: payload.series ?? current.series,
        ...withMoments(payload, current),
        capabilities: payload.capabilities,
        lastGameResult: payload.state.phase === 'turn' ? null : current.lastGameResult,
        pendingCommandId: payload.state.stateVersion > current.state.stateVersion ? null : current.pendingCommandId,
        checking: liveCheckingFor(current.checking, payload.state, Date.now() + serverOffset(payload.serverNow)),
        serverTimeOffsetMs: serverOffset(payload.serverNow),
      };
    }
    return {
      supersededMatchIds: retireCurrentMatch(current, payload.matchId),
      search: { state: 'matched', searchId: null },
      state: payload.state,
      series: payload.series ?? null,
      // Carried into the next game of the same series so the splash can show
      // the score while the new board loads; anything else is stale.
      lastGameResult: current.lastGameResult && current.lastGameResult.series.seriesId === payload.series?.seriesId
        ? current.lastGameResult
        : null,
      ...withMoments(payload, null),
      capabilities: payload.capabilities,
      completed: null,
      rematch: null,
      lastCommandResult: null,
      lastTurnResolved: null,
      options: null,
      pendingCommandId: null,
      checking: null,
      reportedAttemptIds: [],
      searchCancellationPending: false,
      error: null,
      serverTimeOffsetMs: serverOffset(payload.serverNow),
    };
  }),

  setChecking: (payload) => set((current) => (
    liveCheckingFor(payload, current.state, Date.now() + current.serverTimeOffsetMs) ? { checking: payload } : current
  )),

  expireChecking: (until) => set((current) => (current.checking?.until === until ? { checking: null } : current)),

  endChecking: (payload) => set((current) => (
    current.checking?.matchId === payload.matchId && current.checking.stateVersion <= payload.stateVersion
      ? { checking: null }
      : current
  )),

  setState: (payload) => set((current) => {
    if (shouldIgnoreSnapshot(current, payload)) return current;
    const serverTimeOffsetMs = serverOffset(payload.serverNow);
    return {
      state: payload.state,
      checking: liveCheckingFor(current.checking, payload.state, Date.now() + serverTimeOffsetMs),
      supersededMatchIds: retireCurrentMatch(current, payload.matchId),
      series: payload.series ?? current.series,
      // The splash has done its job once the new game is actually being played.
      lastGameResult: payload.state.phase === 'turn' ? null : current.lastGameResult,
      error: null,
      completed: current.state?.matchId === payload.matchId ? current.completed : null,
      rematch: current.state?.matchId === payload.matchId ? current.rematch : null,
      pendingCommandId: current.state?.matchId === payload.matchId
        && payload.state.stateVersion <= current.state.stateVersion ? current.pendingCommandId : null,
      serverTimeOffsetMs,
    };
  }),

  setCompleted: (payload) => set((current) => {
    // A completion is result delivery: only a provably stale one is ignored (superseded
    // match, older snapshot of the same match, earlier game of the current series).
    // An unseen match — played in another tab while this one held an old board —
    // replaces the old board so its result and rematch offer are not lost.
    if (current.supersededMatchIds.includes(payload.matchId)
      || isOlderState(current.state, payload.state) || isPreviousSeriesGame(current, payload)
      || isEarlierMatch(current, payload)) return current;
    const sameOpponent = payload.state.players.some((player) => player.userId === current.opponent?.id);
    return {
      state: payload.state,
      opponent: sameOpponent ? current.opponent : null,
      myMoments: sameOpponent ? current.myMoments : null,
      capabilities: sameOpponent ? current.capabilities : null,
      checking: null,
      supersededMatchIds: retireCurrentMatch(current, payload.matchId),
      completed: payload,
      series: payload.series ?? current.series,
      lastGameResult: lastGameResultFrom(payload),
      // Only human-vs-human non-random series may offer a rematch; the
      // backend's `eligible` flag is the authority (bot and random-queue
      // matches would be rejected server-side). A redelivered completion
      // must not regress a newer rematch broadcast to its older snapshot.
      rematch: (() => {
        if (!payload.rematch?.eligible) return current.rematch && current.completed?.matchId === payload.matchId ? current.rematch : null;
        const offered = {
          seriesId: payload.rematch.seriesId,
          seriesVersion: payload.rematch.seriesVersion,
          status: 'pending' as const,
          acceptedUserIds: payload.rematch.acceptedUserIds,
          expiresAt: payload.rematch.expiresAt,
        };
        if (current.rematch && current.rematch.seriesId === offered.seriesId && current.rematch.seriesVersion > offered.seriesVersion) {
          return current.rematch;
        }
        return offered;
      })(),
      pendingCommandId: null,
      error: null,
      serverTimeOffsetMs: serverOffset(payload.serverNow),
    };
  }),
  setRematch: (payload) => set((current) => {
    // Versions are scoped to a series. A delayed offer/expiry from the
    // finished series must not replace the fresh rematch's state.
    if (current.series && payload.seriesId !== current.series.seriesId) return current;
    // Rematch broadcasts can arrive out of order across reconnects; never let
    // an older series version regress a terminal state back to pending.
    if (current.rematch?.seriesId === payload.seriesId && payload.seriesVersion < current.rematch.seriesVersion) return current;
    return { rematch: payload };
  }),
  setCommandResult: (payload) => set((current) => {
    if (current.supersededMatchIds.includes(payload.matchId)
      || (current.state && current.state.matchId !== payload.matchId)) return current;
    return {
      lastCommandResult: payload,
      pendingCommandId: current.pendingCommandId === payload.commandId ? null : current.pendingCommandId,
    };
  }),
  setTurnResolved: (payload) => set((current) => {
    if (shouldIgnoreSnapshot(current, payload)) return current;
    return {
      state: payload.state,
      checking: null,
      supersededMatchIds: retireCurrentMatch(current, payload.matchId),
      lastTurnResolved: payload,
      pendingCommandId: null,
      serverTimeOffsetMs: serverOffset(payload.serverNow),
    };
  }),
  markCommandPending: (commandId, cellIndex) => set((current) => ({
    pendingCommandId: commandId,
    lastCommandResult: null,
    error: null,
    // Giving up the wait (null) keeps the name: its answer may still arrive this turn.
    typed: !commandId ? current.typed : current.state && cellIndex !== undefined
      ? { commandId, matchId: current.state.matchId, turnNumber: current.state.turnNumber, cellIndex, error: null }
      : null,
  })),
  setOptions: (payload) => set((current) => {
    if (current.state?.matchId !== payload.matchId || current.state.turnNumber !== payload.turnNumber) return {};
    // Answers for several cells of one turn can arrive in any order: each keeps its own slot.
    const sameTurn = current.options?.matchId === payload.matchId && current.options.turnNumber === payload.turnNumber;
    return {
      options: {
        matchId: payload.matchId,
        turnNumber: payload.turnNumber,
        byCell: { ...(sameTurn ? current.options!.byCell : {}), [payload.cellIndex]: payload.options },
      },
    };
  }),
  setAnswers: (payload) => set((current) => {
    const key = `${payload.matchId}:${payload.cellIndex}`;
    // A late failure must not wipe a list already on screen.
    if (!payload.players && current.answers[key]?.players) return current;
    return { answers: { ...current.answers, [key]: payload } };
  }),
  setReview: (payload) => set((current) => (current.completed?.matchId === payload.matchId ? { review: payload } : current)),
  clearCommandFeedback: () => set({ lastCommandResult: null }),
  markAttemptReported: (attemptId) => set((current) => ({
    reportedAttemptIds: current.reportedAttemptIds.includes(attemptId)
      ? current.reportedAttemptIds
      : [...current.reportedAttemptIds, attemptId],
  })),
  // A check outlives errors: only a newer state, the server's "check ended" or its own expiry end it.
  setError: (payload) => set((current) => {
    if (payload?.code === REFUSAL_ERROR && Date.now() < current.refusalErrorUntil) return { refusalErrorUntil: 0 };
    // An error that names its answer says nothing about a move made since.
    const about = payload?.meta?.commandId;
    const named = typeof about === 'string';
    const { typed, pendingCommandId } = current;
    if (named && (typed || pendingCommandId) && about !== typed?.commandId && about !== pendingCommandId) return current;
    return {
      error: payload,
      searchPressedAt: payload ? null : current.searchPressedAt,
      // One that names none (a connection error) never replaces what an answer came back with.
      typed: typed && (named ? about === typed.commandId : !typed.error || !payload) ? { ...typed, error: payload } : typed,
      pendingCommandId: named && about !== pendingCommandId ? pendingCommandId : null,
    };
  }),
  skipRefusalError: () => set((current) => (current.error?.code === REFUSAL_ERROR
    ? { error: null, refusalErrorUntil: 0 }
    : { refusalErrorUntil: Date.now() + REFUSAL_ERROR_MS })),
  recordPreviousGameResult: (payload) => set((current) => {
    const result = lastGameResultFrom(payload);
    if (!result) return current;
    // Only the immediately preceding game, and only while the next one has not
    // started playing: a redelivered old result must not bring the splash back.
    const currentGameIndex = current.series?.gameIndex ?? 0;
    if (result.series.gameIndex !== currentGameIndex - 1) return current;
    if (current.state && current.state.matchId !== payload.matchId && current.state.phase === 'turn') return current;
    return { lastGameResult: result, series: current.series ?? payload.series ?? null };
  }),
  clearLastGameResult: () => set({ lastGameResult: null }),
  requestSearchCancellation: (searchId = null, startSent = true) => set({
    searchCancellationPending: true,
    searchCancellationId: searchId,
    searchCancellationUntil: Date.now() + (startSent ? START_REPLY_MS : RELOAD_LEFTOVER_MS),
  }),
  forgetSearchCancellation: () => set({ searchCancellationPending: false }),
  beginFreshSearch: () => set((current) => ({
    ...resetGridState(),
    searchPressedAt: Date.now(),
    // The server may redirect PLAY back into a still-resumable active match.
    // A finished match is safe to retire before the new search gets a handoff.
    supersededMatchIds: current.state?.phase === 'terminal' ? retireCurrentMatch(current) : current.supersededMatchIds,
    calledOffMatchId: current.calledOffMatchId,
  })),
  dropCancelledMatch: (matchId) => set((current) => ({
    ...resetGridState(),
    supersededMatchIds: [...current.supersededMatchIds, matchId],
    calledOffMatchId: matchId,
  })),
  reviveCalledOffMatch: (matchId) => set((current) => (current.calledOffMatchId === matchId ? {
    supersededMatchIds: current.supersededMatchIds.filter((id) => id !== matchId),
    calledOffMatchId: null,
  } : current)),
  clear: () => set(resetGridState()),
}));

useFootballGridStore.subscribe(({ state, series }, { state: previous, series: previousSeries }) => {
  if (state === previous && series === previousSeries) return;
  // Between two boards of a series the match is still on.
  if (state && (state.phase !== 'terminal' || (series && !series.finished))) rememberLiveMatch('grid', state.matchId);
  else for (const gone of [previous, state]) if (gone) forgetLiveMatch('grid', gone.matchId);
});
