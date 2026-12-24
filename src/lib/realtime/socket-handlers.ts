import { getSocket, getSocketDebugSnapshot, isTokenSourceRealtime, logSocketDebug } from './socket-client';
import { noteServerTime } from './serverClock';
import { useRealtimeMatchStore } from '@/stores/realtimeMatch.store';
import { useRankedMatchmakingStore } from '@/stores/rankedMatchmaking.store';
import { useAuctionActiveMatchStore } from '@/stores/auctionActiveMatch.store';
import { useFootballGridStore } from '@/stores/footballGrid.store';
import { useFriendDuelHandoffStore } from '@/stores/friendDuelHandoff.store';
import { useFriendRoomHandoffStore } from '@/stores/friendRoomHandoff.store';
import { useActiveDuelStore } from '@/stores/activeDuel.store';
import { QueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queries/queryKeys';
import { logger } from '@/utils/logger';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { getI18nText } from '@/lib/utils/i18n';
import { normalizeLocale } from '@/lib/i18n/locale-config';
import { translateRuntimeCopy as translate } from '@/lib/i18n/runtime-messages';
import { toast } from 'sonner';
import { awaitedResult, clearAwaitedResult } from '@/features/auction2/pace';
import { getMe } from '@/lib/api/endpoints';
import { useAuthStore } from '@/stores/auth.store';
import { createRealtimeCommandId } from '@/lib/realtime/command-id';
import type {
  AuctionStatePayload,
  AuctionRejoinAvailablePayload,
  AuctionMatchFinishedPayload,
  AuctionPlayerForfeitedPayload,
  DraftState,
  DuelFoundPayload,
  RoomFoundPayload,
  RoomPointerMeta,
  RoomSittingOutPayload,
  RoomStatePayload,
  ErrorPayload,
  ForceLogoutPayload,
  MatchCluesGuessAckPayload,
  MatchCountdownGuessAckPayload,
  MatchOpponentCountdownProgressPayload,
  LobbyState,
  MatchAnswerAckPayload,
  MatchFinalResultsPayload,
  MatchForfeitPendingPayload,
  MatchPartyDropoutPayload,
  MatchPartyStatePayload,
  MatchStatePayload,
  DraftOpponentDisconnectedPayload,
  DraftResumePayload,
  MatchOpponentAnsweredPayload,
  MatchOpponentDisconnectedPayload,
  RankedMatchFoundPayload,
  RankedSearchStartedPayload,
  MatchQuestionPayload,
  MatchRoundResultPayload,
  MatchCountdownPayload,
  MatchWaitingForReadyPayload,
  MatchRejoinAvailablePayload,
  MatchResumePayload,
  MatchStartPayload,
  PresenceOnlineCountPayload,
  SessionStatePayload,
  SessionBlockedPayload,
  LobbyChallengeInvitePayload,
  LobbyChallengeStatusPayload,
  NotificationPayload,
  NotificationUnreadCountPayload,
  FootballGridCommandResultPayload,
  FootballGridCompletedPayload,
  FootballGridMatchFoundPayload,
  FootballGridRematchStatePayload,
  FootballGridSearchStatePayload,
  FootballGridStatePayload,
  FootballGridTurnResolvedPayload,
  DuelStatePayload,
} from './socket.types';

// Module-level ref so handlers always read the latest queryClient
// without needing to tear down and re-register all listeners.
let _queryClient: QueryClient | null = null;
/** The socket instance the handlers are on: a rebuilt socket (a new principal's) needs them again. */
let _registeredSocket: ReturnType<typeof getSocket> | null = null;
const GRID_RESYNC_THROTTLE_MS = 1_000;
const GRID_CANCEL_BUSY_MAX_RETRIES = 3;
const GRID_CANCEL_BUSY_RETRY_MS = 800;
// Per search: a new search gets a fresh retry budget, and a pending timer for
// a search that has since resolved is dropped.
let _gridCancelBusy: { searchId: string; retries: number; timer: ReturnType<typeof setTimeout> | null } | null = null;

function clearGridCancelBusy(): void {
  if (_gridCancelBusy?.timer) clearTimeout(_gridCancelBusy.timer);
  _gridCancelBusy = null;
}
function forgetStaleGridCancellation(): void {
  const { searchCancellationId, searchCancellationUntil, forgetSearchCancellation } = useFootballGridStore.getState();
  if (!searchCancellationId && Date.now() > searchCancellationUntil) forgetSearchCancellation();
}
const _lastGridResyncAtByMatchId = new Map<string, number>();
/** Accepted lobby:state updates (a counter): did the server speak about the lobby since we asked? */
let lobbyStateReceipts = 0;
/** Newest broadcast applied per room (server ms), to drop one that arrives late. */
const lobbySnapshotAt = new Map<string, number>();
/** A room match end seen while its room still shows active: reopen it only on the server's confirming answer. */
let pendingRoomReopen: { lobbyId: string; endedAt: number; lobbyMark: number } | null = null;
/** The room:active of the read whose room:sitting_out comes next (same `asOf`), and whether it was taken. */
let lastActiveRead: { asOf: number; live: boolean; accepted: boolean } | null = null;
/**
 * Grid matches this client had loaded before the current search started. Only
 * these may have a late redelivered result suppressed in favour of the PLAY
 * intent; a match produced BY the current search must always surface.
 *
 * Marked by the caller at PLAY time — the store is cleared by beginFreshSearch()
 * before any server search_state arrives, so it cannot be read back later.
 */
const _gridMatchesSeenBeforeSearch = new Set<string>();

/** Call with the outgoing match id immediately BEFORE beginFreshSearch(). */
export function markGridMatchLeftBehind(matchId: string | null | undefined): void {
  if (!matchId) return;
  _gridMatchesSeenBeforeSearch.add(matchId);
  // Bound the set: only recent departures matter for suppression.
  if (_gridMatchesSeenBeforeSearch.size > 8) {
    const oldest = _gridMatchesSeenBeforeSearch.values().next().value;
    if (oldest) _gridMatchesSeenBeforeSearch.delete(oldest);
  }
}

function emitGridResyncThrottled(socket: ReturnType<typeof getSocket>, matchId: string): void {
  const now = Date.now();
  const lastEmittedAt = _lastGridResyncAtByMatchId.get(matchId) ?? 0;
  if (now - lastEmittedAt < GRID_RESYNC_THROTTLE_MS) return;
  _lastGridResyncAtByMatchId.set(matchId, now);
  socket.emit('grid:resync', { matchId });
}

function getQueryClient(): QueryClient | null {
  return _queryClient;
}

function computeServerTimeOffsetMs(serverNow: string | undefined, receivedAtMs = Date.now()): number | undefined {
  if (!serverNow) return undefined;
  const serverNowMs = new Date(serverNow).getTime();
  return Number.isFinite(serverNowMs) ? serverNowMs - receivedAtMs : undefined;
}

function shouldAutoRejoinActiveMatch(data: MatchRejoinAvailablePayload): boolean {
  const state = useRealtimeMatchStore.getState();
  const match = state.match;
  return Boolean(
    match?.matchId === data.matchId &&
      !match.finalResults &&
      state.autoRejoinSuppressedMatchId !== data.matchId
  );
}

export function registerSocketHandlers(queryClient?: QueryClient): void {
  // Update the module-level ref so existing handlers pick up the new client
  if (queryClient) {
    _queryClient = queryClient;
  }

  const socket = getSocket();
  // If handlers are already registered on this socket, skip re-registration
  if (_registeredSocket === socket) return;
  _registeredSocket = socket;

  const store = useRealtimeMatchStore.getState();

  socket.on('session:state', (data: SessionStatePayload) => {
    logger.info('Socket event session:state', data);
    store.setSessionState(data);
  });

  socket.on('session:blocked', (data: SessionBlockedPayload) => {
    logger.warn('Socket event session:blocked', data);
    if (data.operation?.startsWith('grid:') && !data.matchStarting) useFootballGridStore.getState().forgetSearchCancellation();
    store.setSessionState(data.stateSnapshot);
    store.setError({
      code: data.reason,
      message: data.message,
      meta: {
        source: 'session:blocked',
        reason: data.reason,
        operation: data.operation ?? null,
        stateSnapshot: data.stateSnapshot,
      },
    });
  });

  socket.on('auth:force_logout', async (data: ForceLogoutPayload) => {
    logger.warn('Socket event auth:force_logout', data);
    // Pull locale from storage; this module isn't a React component so we can't use useLocale().
    const locale = normalizeLocale(storage.get<string>(STORAGE_KEYS.LOCALE, 'en'));
    toast.error(translate(locale, 'auth.sessionEnded'));
    try {
      await useAuthStore.getState().logout();
    } catch (err) {
      logger.warn('Failed to call logout() after force_logout', err);
    }
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  });

  socket.on('notification:new', (data: NotificationPayload) => {
    logger.info('Socket event notification:new', { notificationId: data.id, type: data.type });
    const queryClient = getQueryClient();
    queryClient?.invalidateQueries({ queryKey: queryKeys.notifications.all });
    if (data.type === 'friend_request') {
      void queryClient?.invalidateQueries({ queryKey: queryKeys.social.requests() });
    }
    const locale = normalizeLocale(storage.get<string>(STORAGE_KEYS.LOCALE, 'en'));
    const title = getI18nText(data.title, locale);
    if (title) toast.info(title);
  });

  socket.on('notification:unread_count', (data: NotificationUnreadCountPayload) => {
    logger.info('Socket event notification:unread_count', data);
    const queryClient = getQueryClient();
    queryClient?.invalidateQueries({ queryKey: queryKeys.notifications.unreadCount() });
    queryClient?.invalidateQueries({ queryKey: queryKeys.notifications.list() });
  });

  socket.on('lobby:state', (data: LobbyState) => {
    const selfUserId = useRealtimeMatchStore.getState().selfUserId;
    logger.info('Socket event lobby:state', {
      lobbyId: data.lobbyId,
      status: data.status,
      memberCount: data.members.length,
      memberIds: data.members.map((member) => member.userId),
      selfUserId,
    });
    if (selfUserId && !data.members.some((member) => member.userId === selfUserId)) {
      logger.warn('Ignoring lobby state that does not include current user', {
        lobbyId: data.lobbyId,
        selfUserId,
        memberIds: data.members.map((member) => member.userId),
      });
      return;
    }
    const rankedState = useRankedMatchmakingStore.getState();
    if (data.mode === 'ranked' && rankedState.rankedCancelRequestedAt !== null && data.status !== 'closed') {
      logger.warn('Ignoring ranked lobby state after local cancel request', {
        lobbyId: data.lobbyId,
        status: data.status,
        cancelledAt: rankedState.rankedCancelRequestedAt,
      });
      return;
    }
    // A broadcast that stalled behind a newer one (e.g. a Ready push overtaken by a host change) would restore the
    // room as it was before.
    if (typeof data.snapshotAtMs === 'number') {
      const newest = lobbySnapshotAt.get(data.lobbyId);
      if (newest !== undefined && data.snapshotAtMs < newest) {
        logger.warn('Ignoring lobby state older than one already applied', { lobbyId: data.lobbyId, snapshotAtMs: data.snapshotAtMs, newest });
        return;
      }
      lobbySnapshotAt.set(data.lobbyId, data.snapshotAtMs);
      noteServerTime(data.snapshotAtMs);
    }
    lobbyStateReceipts += 1;
    store.setLobby(data);
    // Joining a room ends any search: a cancel still waiting for its answer must not call off the room's match.
    if (data.mode === 'friendly' && data.status === 'waiting') useFootballGridStore.getState().forgetSearchCancellation();
  });

  // A friend room's duel started (or a reconnect points back at a live one): the room screen
  // hands off to /duelo/<matchId>. The duel screen keeps its own listeners for the match itself.
  socket.on('duel:found', (data: DuelFoundPayload) => {
    logger.info('Socket event duel:found', data);
    useActiveDuelStore.getState().set(data, useRealtimeMatchStore.getState().selfUserId);
    if (data.lobbyId) useFriendDuelHandoffStore.getState().setFound(data);
  });
  // Sent on every connect: the authoritative answer to "do I still have a live duel?".
  socket.on('duel:active', (data: DuelFoundPayload | null) => {
    if (data) useActiveDuelStore.getState().set(data, useRealtimeMatchStore.getState().selfUserId);
    else useActiveDuelStore.getState().clear();
  });
  // A friend room's room game started (or a reconnect points back at a live one): the room screen hands off to /sala.
  socket.on('room:found', (data: RoomFoundPayload) => {
    logger.info('Socket event room:found', data);
    const handoff = useFriendRoomHandoffStore.getState();
    if (data.lobbyId) handoff.setFound(data);
    else handoff.setLive(data);
    // A new match in that room: an earlier match's end says nothing about it any more.
    if (pendingRoomReopen && data.lobbyId === pendingRoomReopen.lobbyId) pendingRoomReopen = null;
  });
  // The server's answer to "where do I stand" (every connect, and the room screen's room:pointer): the live match
  // to go to, or none (no older pointer may route the room screen anywhere).
  socket.on('room:active', (data: RoomFoundPayload | null, meta?: RoomPointerMeta) => {
    const handoff = useFriendRoomHandoffStore.getState();
    lastActiveRead = meta?.asOf != null ? { asOf: meta.asOf, live: Boolean(data), accepted: false } : null;
    // Answers only move forward: one read earlier than an answer already taken (a slower replica) says nothing new,
    // and one read before the start this tab knows of cannot speak about that room any more (live or not).
    if (meta?.asOf != null && handoff.lastAnswerAsOf != null && meta.asOf < handoff.lastAnswerAsOf) return;
    const asOf = meta?.asOf;
    if (asOf != null && [handoff.found, handoff.live].some((fence) => fence?.startedAt != null && asOf < fence.startedAt && data?.matchId !== fence.matchId)) return;
    if (data?.lobbyId) {
      handoff.setFound(data);
      if (pendingRoomReopen && data.lobbyId === pendingRoomReopen.lobbyId) pendingRoomReopen = null;
    } else if (data) {
      handoff.setLive(data);
    } else {
      handoff.ended();
    }
    if (lastActiveRead) lastActiveRead.accepted = true;
    useFriendRoomHandoffStore.getState().answered(Boolean(data), meta?.asOf ?? null, data?.matchId ?? null);
  });
  // Sent on every connect: the server's word on whether this player sits out their room's running match.
  socket.on('room:sitting_out', (data: RoomSittingOutPayload | null, meta?: RoomPointerMeta) => {
    // The second half of one read: applied only when its room:active (same asOf) was taken; a stale read changes nothing.
    const read = lastActiveRead;
    if (meta?.asOf != null && !(read && read.asOf === meta.asOf && read.accepted)) return;
    useFriendRoomHandoffStore.getState().setSittingOut(data ? { matchId: data.matchId, lobbyId: data.lobbyId } : null);
    // Every answer is room:active then room:sitting_out from one read: settle a pending "reopen the room?" here, with
    // an answer read at or after the end only (an older one neither confirms nor uses it up).
    const pending = pendingRoomReopen;
    if (!pending || meta?.asOf == null || meta.asOf < pending.endedAt) return;
    pendingRoomReopen = null;
    const lobby = useRealtimeMatchStore.getState().lobby;
    const confirmed = !data && read !== null && !read.live;
    if (confirmed && lobbyStateReceipts === pending.lobbyMark && lobby && lobby.lobbyId === pending.lobbyId
      && lobby.status === 'active' && lobby.settings.gameMode === 'room_game') {
      useRealtimeMatchStore.getState().setLobby({ ...lobby, status: 'waiting', members: lobby.members.map((m) => ({ ...m, isReady: false })) });
    }
  });
  socket.on('room:state', (data: RoomStatePayload) => {
    const handoff = useFriendRoomHandoffStore.getState();
    if (data.status !== 'completed' && data.status !== 'cancelled') {
      // Left on another device while the others play on: this tab may be on a page without the match screen.
      if (data.me?.active === false) {
        if (!data.lobbyId) handoff.leftLive(data.matchId);
        else if (handoff.live?.matchId === data.matchId) handoff.setSittingOut({ matchId: data.matchId, lobbyId: data.lobbyId });
      }
      return;
    }
    const firstEnd = !handoff.endedIds.includes(data.matchId);
    // A newer match of the same room is known (started after this one): this end says nothing about the room now.
    const newer = [handoff.found, handoff.sittingOut].some((p) => p && p.lobbyId === data.lobbyId && p.matchId !== data.matchId);
    handoff.ended(data.matchId);
    // The server ends a room match and reopens its room in one transaction. A room still shown as active may have
    // missed that update (a rematch must not be blocked), or this end may be an older match's, seen late while a newer
    // one runs. So never guess: ask where this player stands, and reopen only if the server, reading at or after this
    // end, says no live match, and no room update arrived meanwhile (that one is the server's own, fresher, word).
    const lobby = useRealtimeMatchStore.getState().lobby;
    if (firstEnd && !newer && lobby && data.lobbyId === lobby.lobbyId && lobby.status === 'active' && lobby.settings.gameMode === 'room_game') {
      pendingRoomReopen = { lobbyId: lobby.lobbyId, endedAt: Date.parse(data.serverNow), lobbyMark: lobbyStateReceipts };
      socket.emit('room:pointer');
    }
  });
  // Only the end of a duel matters here (the duel screen keeps its own listeners for everything else).
  socket.on('duel:state', (data: DuelStatePayload) => {
    if (data.status === 'completed' || data.status === 'cancelled') useActiveDuelStore.getState().clear(data.matchId);
  });

  socket.on('lobby:challenge_received', (data: LobbyChallengeInvitePayload) => {
    logger.info('Socket event lobby:challenge_received', {
      invitationId: data.invitationId,
      lobbyId: data.lobbyId,
      fromUserId: data.fromUser.id,
    });
    useRealtimeMatchStore.getState().addChallengeInvite(data);
    const locale = normalizeLocale(storage.get<string>(STORAGE_KEYS.LOCALE, 'en'));
    toast.info(translate(locale, 'notifications.challengeReceivedToast', { name: data.fromUser.username }));
  });

  socket.on('lobby:challenge_status', (data: LobbyChallengeStatusPayload) => {
    logger.info('Socket event lobby:challenge_status', data);
    useRealtimeMatchStore.getState().removeChallengeInvite(data.invitationId);
    const locale = normalizeLocale(storage.get<string>(STORAGE_KEYS.LOCALE, 'en'));
    if (data.status === 'accepted') {
      toast.success(translate(locale, 'notifications.challengeAccepted'));
    } else if (data.status === 'declined') {
      toast.info(translate(locale, 'notifications.challengeDeclined'));
    } else if (data.status === 'expired') {
      toast.info(translate(locale, 'notifications.challengeExpired'));
    }
  });

  socket.on('error', (data: ErrorPayload) => {
    logger.warn('Socket event error', { code: data.code, message: data.message, meta: data.meta });
    if (data.code === 'MATCH_ABANDONED') {
      const current = useRealtimeMatchStore.getState();
      const matchId = current.match?.matchId ?? current.sessionState?.activeMatchId;
      if (matchId) {
        const rejoin = current.rejoinMatch?.matchId === matchId ? current.rejoinMatch : null;
        const mode = current.match?.mode ?? rejoin?.mode;
        current.setMatchCancelled(mode ? { matchId, mode } : { matchId });
        const qc = getQueryClient();
        if (qc) {
          void qc.invalidateQueries({ queryKey: queryKeys.store.wallet() });
          void qc.invalidateQueries({ queryKey: queryKeys.ranked.profile() });
        }
        return;
      }
    }
    if (
      data.code === 'RANKED_QUEUE_BLOCKED' ||
      data.code === 'RANKED_QUEUE_UNAVAILABLE' ||
      data.code === 'RANKED_QUEUE_BUSY' ||
      // Only a backend rolled back to the ticket era still refuses this way; leave the search instead of spinning.
      data.code === 'INSUFFICIENT_TICKETS'
    ) {
      logSocketDebug('ranked socket error', {
        code: data.code,
        message: data.message,
        meta: data.meta ?? null,
        ...getSocketDebugSnapshot(socket),
      });
      useRankedMatchmakingStore.getState().setRankedQueueLeft('socket_error');
    }
    // Rollback optimistic draft ban on server rejection
    if (
      data.code === 'NOT_YOUR_TURN' ||
      data.code === 'INVALID_CATEGORY' ||
      data.code === 'BAN_FAILED'
    ) {
      const { selfUserId, revertDraftBan } = useRealtimeMatchStore.getState();
      if (selfUserId) {
        revertDraftBan(selfUserId);
      }
    }

    store.setError(data);
  });



  socket.on('draft:start', (data: DraftState) => {
    logger.info('Socket event draft:start', {
      lobbyId: data.lobbyId,
      categoryCount: data.categories.length,
      turnUserId: data.turnUserId,
    });
    store.clearError();
    store.setDraftStart(data);
  });

  socket.on('draft:banned', (data: { actorId: string; categoryId: string }) => {
    logger.info('Socket event draft:banned', data);
    store.setDraftBan(data.actorId, data.categoryId);
  });

  socket.on('draft:complete', (data: { halfOneCategoryId: string }) => {
    logger.info('Socket event draft:complete', {
      halfOneCategoryId: data.halfOneCategoryId,
    });
    store.setDraftComplete(data.halfOneCategoryId);
  });

  socket.on('draft:opponent_disconnected', (data: DraftOpponentDisconnectedPayload) => {
    logger.info('Socket event draft:opponent_disconnected', {
      lobbyId: data.lobbyId,
      opponentId: data.opponentId,
      graceMs: data.graceMs,
    });
    store.setDraftPaused(data);
  });

  socket.on('draft:resume', (data: DraftResumePayload) => {
    logger.info('Socket event draft:resume', { lobbyId: data.lobbyId });
    store.clearDraftPaused();
  });

  socket.on('match:start', (data: MatchStartPayload) => {
    logger.info('Socket event match:start', { matchId: data.matchId, opponentId: data.opponent.id });
    store.setMatchStart(data);
    const qc = getQueryClient();
    if (qc) {
      void qc.invalidateQueries({ queryKey: queryKeys.store.wallet() });
    }
  });

  socket.on('match:countdown', (data: MatchCountdownPayload) => {
    const serverTimeOffsetMs = computeServerTimeOffsetMs(data.serverNow);
    logger.info('Socket event match:countdown', {
      matchId: data.matchId,
      seconds: data.seconds,
      startsAt: data.startsAt,
      reason: data.reason,
      serverTimeOffsetMs,
    });
    store.setMatchCountdown({ ...data, serverTimeOffsetMs });
  });

  socket.on('match:waiting_for_ready', (data: MatchWaitingForReadyPayload) => {
    const serverTimeOffsetMs = computeServerTimeOffsetMs(data.serverNow);
    logger.info('Socket event match:waiting_for_ready', {
      matchId: data.matchId,
      phase: data.phase,
      readyCount: data.readyCount,
      totalCount: data.totalCount,
      readyUserIds: data.readyUserIds,
      waitingUserIds: data.waitingUserIds,
      forceStartsAt: data.forceStartsAt,
      serverTimeOffsetMs,
    });
    store.setMatchWaitingForReady({ ...data, serverTimeOffsetMs });
  });

  socket.on('match:state', (data: MatchStatePayload) => {
    logger.info('Socket event match:state', {
      matchId: data.matchId,
      phase: data.phase,
      half: data.half,
      possessionDiff: data.possessionDiff,
      phaseKind: data.phaseKind,
      phaseRound: data.phaseRound,
    });
    store.setMatchState(data);
  });

  socket.on('match:party_state', (data: MatchPartyStatePayload) => {
    logger.info('Socket event match:party_state', {
      matchId: data.matchId,
      currentQuestionIndex: data.currentQuestionIndex,
      leaderUserId: data.leaderUserId,
      playerCount: data.players.length,
      stateVersion: data.stateVersion,
    });
    store.setPartyState(data);
  });

  socket.on('match:question', (data: MatchQuestionPayload) => {
    try {
    const serverTimeOffsetMs = computeServerTimeOffsetMs(data.serverNow);
    logger.info('Socket event match:question', {
      matchId: data.matchId,
      qIndex: data.qIndex,
      total: data.total,
      deadlineAt: data.deadlineAt,
      questionKind: data.question.kind,
      serverTimeOffsetMs,
    });

    // Resolve i18n fields to the user's preferred locale.
    // Use the question prompt's available locale to keep category name consistent —
    // if the question isn't translated, show the category name in English too.
    const preferredLocale = storage.get(STORAGE_KEYS.LOCALE, 'en');
    const questionHasLocale = data.question.prompt && data.question.prompt[preferredLocale];
    const locale = questionHasLocale ? preferredLocale : 'en';
    const categoryName = data.question.categoryName
      ? getI18nText(data.question.categoryName, locale)
      : undefined;
    const resolvedData = {
      ...data,
      serverTimeOffsetMs,
      question:
        data.question.kind === 'multipleChoice'
          ? {
              ...data.question,
              resolvedLocale: locale,
              prompt: getI18nText(data.question.prompt, locale),
              options: data.question.options.map((opt) => getI18nText(opt, locale)),
              categoryName,
            }
          : data.question.kind === 'countdown'
            ? {
                ...data.question,
                resolvedLocale: locale,
                prompt: getI18nText(data.question.prompt, locale),
                categoryName,
              }
            : data.question.kind === 'putInOrder'
              ? {
                  ...data.question,
                  resolvedLocale: locale,
                  prompt: getI18nText(data.question.prompt, locale),
                  instruction: getI18nText(data.question.instruction, locale),
                  items: data.question.items.map((item) => ({
                    ...item,
                    label: getI18nText(item.label, locale),
                    details: item.details ? getI18nText(item.details, locale) : null,
                  })),
                  categoryName,
                }
              : {
                  ...data.question,
                  resolvedLocale: locale,
                  prompt: getI18nText(data.question.prompt, locale),
                  // Defensive: a malformed payload without a clues array used
                  // to throw inside this socket callback, silently swallowing
                  // the question — the client then waited on the previous
                  // screen forever (no error boundary catches socket handlers).
                  clues: (Array.isArray(data.question.clues) ? data.question.clues : []).map((clue) => ({
                    ...clue,
                    content: getI18nText(clue.content, locale),
                  })),
                  categoryName,
                },
    };
    store.setMatchQuestion(resolvedData);
    } catch (error) {
      // A throw here used to vanish the question entirely (the store never
      // received it and the match froze on the previous screen with no UI
      // error). Log loudly instead — the server-side round timeout will still
      // resolve the round even if this client cannot render the question.
      logger.error('Failed to process match:question payload', {
        matchId: data?.matchId,
        qIndex: data?.qIndex,
        questionKind: data?.question?.kind,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  socket.on('match:opponent_answered', (data: MatchOpponentAnsweredPayload) => {
    logger.info('Socket event match:opponent_answered', {
      opponentTotalPoints: data.opponentTotalPoints,
      pointsEarned: data.pointsEarned,
      isCorrect: data.isCorrect,
    });
    store.setOpponentAnswered({
      matchId: data.matchId,
      qIndex: data.qIndex,
      opponentTotalPoints: data.opponentTotalPoints,
      pointsEarned: data.pointsEarned,
      isCorrect: data.isCorrect,
      selectedIndex: data.selectedIndex,
    });
  });

  socket.on('match:answer_ack', (data: MatchAnswerAckPayload) => {
    logger.info('Socket event match:answer_ack', {
      matchId: data.matchId,
      qIndex: data.qIndex,
      isCorrect: data.isCorrect,
    });
    store.setAnswerAck(data);
  });

  socket.on('match:countdown_guess_ack', (data: MatchCountdownGuessAckPayload) => {
    logger.info('Socket event match:countdown_guess_ack', {
      matchId: data.matchId,
      qIndex: data.qIndex,
      accepted: data.accepted,
      foundCount: data.foundCount,
    });
    store.setCountdownGuessAck(data);
  });

  socket.on('match:opponent_countdown_progress', (data: MatchOpponentCountdownProgressPayload) => {
    logger.info('Socket event match:opponent_countdown_progress', {
      matchId: data.matchId,
      qIndex: data.qIndex,
      foundCount: data.foundCount,
    });
    store.setOpponentCountdownProgress(data);
  });

  socket.on('match:clues_guess_ack', (data: MatchCluesGuessAckPayload) => {
    logger.info('Socket event match:clues_guess_ack', {
      matchId: data.matchId,
      qIndex: data.qIndex,
      clueIndex: data.clueIndex,
      revealCount: data.revealCount,
    });
    store.setCluesGuessAck(data);
  });

  socket.on('match:round_result', (data: MatchRoundResultPayload) => {
    logger.info('Socket event match:round_result', { matchId: data.matchId, qIndex: data.qIndex });
    store.setRoundResult(data);
  });

  socket.on('match:final_results', (data: MatchFinalResultsPayload) => {
    const selfUserId = useRealtimeMatchStore.getState().selfUserId;
    const myRankedOutcome = selfUserId ? data.rankedOutcome?.byUserId[selfUserId] : null;
    logger.info('Socket event match:final_results', {
      matchId: data.matchId,
      winnerId: data.winnerId,
      resultVersion: data.resultVersion,
      selfUserId,
      hasRankedOutcome: data.rankedOutcome != null,
      rankedOutcomeUserIds: data.rankedOutcome ? Object.keys(data.rankedOutcome.byUserId) : [],
      myRankedOutcome: myRankedOutcome
        ? {
          oldRp: myRankedOutcome.oldRp,
          newRp: myRankedOutcome.newRp,
          deltaRp: myRankedOutcome.deltaRp,
          placementStatus: myRankedOutcome.placementStatus,
          placementPlayed: myRankedOutcome.placementPlayed,
          placementRequired: myRankedOutcome.placementRequired,
          isPlacement: myRankedOutcome.isPlacement,
        }
        : null,
    });
    store.setFinalResults(data);
    socket.emit('match:final_results_ack', {
      matchId: data.matchId,
      resultVersion: data.resultVersion,
    });
    const qc = getQueryClient();
    if (qc) {
      if (myRankedOutcome) {
        qc.setQueryData(queryKeys.ranked.profile(), (current: unknown) => {
          if (!current || typeof current !== 'object') return current;
          const currentProfile = current as {
            rp?: number;
            tier?: string;
            placementStatus?: string;
            placementPlayed?: number;
            placementRequired?: number;
          };
          logger.info('Patching ranked profile cache from match:final_results', {
            matchId: data.matchId,
            currentRp: currentProfile.rp ?? null,
            nextRp: myRankedOutcome.newRp,
            currentTier: currentProfile.tier ?? null,
            nextTier: myRankedOutcome.newTier,
            currentPlacementStatus: currentProfile.placementStatus ?? null,
            nextPlacementStatus: myRankedOutcome.placementStatus,
          });
          return {
            ...current,
            rp: myRankedOutcome.newRp,
            tier: myRankedOutcome.newTier,
            placementStatus: myRankedOutcome.placementStatus,
            placementPlayed: myRankedOutcome.placementPlayed,
            placementRequired: myRankedOutcome.placementRequired,
          };
        });
      } else {
        logger.warn('match:final_results arrived without rankedOutcome for current user', {
          matchId: data.matchId,
          selfUserId,
          rankedOutcomeUserIds: data.rankedOutcome ? Object.keys(data.rankedOutcome.byUserId) : [],
        });
      }
      if (typeof myRankedOutcome?.qpWeekTotal === 'number') {
        // The settlement carries the authoritative running QP balance — patch
        // the cached Weekend League snapshot so the league card is correct
        // even before the invalidation refetch lands.
        const qpTotal = myRankedOutcome.qpWeekTotal;
        qc.setQueryData(queryKeys.weekendLeague.current(), (current: unknown) => {
          if (!current || typeof current !== 'object') return current;
          const snapshot = current as {
            you?: { qp?: { points: number; target: number; qualified: boolean } } | null;
          };
          if (!snapshot.you?.qp) return current;
          const qp = snapshot.you.qp;
          return {
            ...snapshot,
            you: {
              ...snapshot.you,
              qp: {
                ...qp,
                points: qpTotal,
                qualified: qp.qualified || qpTotal >= qp.target,
              },
            },
          };
        });
      }
      void qc.invalidateQueries({ queryKey: queryKeys.ranked.all });
      void qc.invalidateQueries({ queryKey: queryKeys.stats.all });
      void qc.invalidateQueries({ queryKey: queryKeys.store.wallet() });
      void qc.invalidateQueries({ queryKey: queryKeys.store.inventory() });
      void qc.invalidateQueries({ queryKey: queryKeys.users.all });
      void qc.invalidateQueries({ queryKey: queryKeys.weekendLeague.all });
      logger.info('Invalidated post-match queries after match:final_results', {
        matchId: data.matchId,
        invalidated: ['ranked.all', 'stats.all', 'store.wallet', 'store.inventory', 'users.all', 'weekendLeague.all'],
      });
    }
    // A partner view has no Quizball account to refresh.
    if (!isTokenSourceRealtime()) void getMe()
      .then((user) => {
        const current = useAuthStore.getState().user;
        if (current?.id === user.id) {
          useAuthStore.getState().setAuthenticated(user);
          logger.info('Refreshed auth user after match:final_results', {
            matchId: data.matchId,
            userId: user.id,
          });
        }
      })
      .catch((error) => {
        logger.warn('Failed to refresh auth user after match:final_results', { error });
      });
  });

  socket.on('match:forfeit_pending', (data: MatchForfeitPendingPayload) => {
    logger.warn('Socket event match:forfeit_pending', {
      matchId: data.matchId,
      reason: data.reason,
    });
    store.setForfeitPending(data);
  });

  socket.on('match:opponent_disconnected', (data: MatchOpponentDisconnectedPayload) => {
    logger.info('Socket event match:opponent_disconnected', {
      matchId: data.matchId,
      opponentId: data.opponentId,
      graceMs: data.graceMs,
      remainingReconnects: data.remainingReconnects,
    });
    store.setMatchPaused({
      graceMs: data.graceMs,
      remainingReconnects: data.remainingReconnects,
    });
  });

  socket.on('match:party_dropout', (data: MatchPartyDropoutPayload) => {
    logger.warn('Socket event match:party_dropout', {
      matchId: data.matchId,
      reason: data.reason,
    });
    store.setPartyDropout(data);
  });

  socket.on('match:resume', (data: MatchResumePayload) => {
    logger.info('Socket event match:resume', { matchId: data.matchId, nextQIndex: data.nextQIndex });
    store.clearMatchPaused();
  });

  socket.on('match:rejoin_available', (data: MatchRejoinAvailablePayload) => {
    logger.info('Socket event match:rejoin_available', {
      matchId: data.matchId,
      mode: data.mode,
      opponentId: data.opponent.id,
      graceMs: data.graceMs,
      remainingReconnects: data.remainingReconnects,
    });
    store.setRejoinAvailable(data);
    // A live game can receive more than one reconnect offer for the same match
    // during socket handoff/flapping. Accept every offer while the same match is
    // still active locally; routing/banner recovery is only needed for a cold
    // page whose match store was lost.
    if (shouldAutoRejoinActiveMatch(data)) {
      socket.emit('match:rejoin', { matchId: data.matchId });
      store.clearRejoinAvailable();
      logger.info('Socket emit match:rejoin for active match recovery', { matchId: data.matchId });
    }
  });

  socket.on('ranked:search_started', (data: RankedSearchStartedPayload) => {
    logger.info('Socket event ranked:search_started', { durationMs: data.durationMs });
    logSocketDebug('ranked search_started ack', {
      durationMs: data.durationMs,
      ...getSocketDebugSnapshot(socket),
    });
    store.clearError();
    useRankedMatchmakingStore.getState().setRankedSearchStarted({ durationMs: data.durationMs });
  });

  socket.on('ranked:match_found', (data: RankedMatchFoundPayload) => {
    logger.info('Socket event ranked:match_found', { lobbyId: data.lobbyId, opponentId: data.opponent.id });
    logSocketDebug('ranked match_found ack', {
      lobbyId: data.lobbyId,
      opponentId: data.opponent.id,
      isAiOpponent: (data.opponent as { isAiOpponent?: boolean }).isAiOpponent ?? null,
      ...getSocketDebugSnapshot(socket),
    });
    store.clearError();
    useRankedMatchmakingStore.getState().setRankedMatchFound({
      opponent: data.opponent,
      myRecentForm: data.myRecentForm,
    });
  });

  socket.on('ranked:queue_left', () => {
    logger.info('Socket event ranked:queue_left');
    logSocketDebug('ranked queue_left event', getSocketDebugSnapshot(socket));
    useRankedMatchmakingStore.getState().setRankedQueueLeft('server_event');
  });

  socket.on('presence:online_count', (data: PresenceOnlineCountPayload) => {
    logger.info('Socket event presence:online_count', { onlineUsers: data.onlineUsers });
    store.setOnlineUsers(data);
  });

  // Auction out-of-match affordance. The auction realtime layer only mounts on
  // `/auction`; these app-wide handlers capture the server's connect-time
  // handshake (rejoinActiveAuctionMatchOnConnect) while the user is elsewhere,
  // feeding the AppShell "still in an auction — rejoin" banner. On `/auction`
  // the local `useRealtimeAuctionMatch` owns the flow — the banner is route-
  // gated off there, so these writes are harmless (they only feed the banner).
  const auctionStore = useAuctionActiveMatchStore.getState();
  socket.on('auction:state', (data: AuctionStatePayload) => {
    const selfUserId = useRealtimeMatchStore.getState().selfUserId;
    auctionStore.setFromState(data, selfUserId);
  });
  socket.on('auction2:state', (data) => {
    auctionStore.setFromAuction2State(data, useRealtimeMatchStore.getState().selfUserId);
  });
  // The result always goes to its own player; a match that ended while this tab was offline is asked about on reconnect.
  // One saved late can be about an earlier match than the one still being played.
  socket.on('auction2:finished', (data) => {
    const active = useAuctionActiveMatchStore.getState().activeAuctionMatch;
    if (!active || active.matchId === data.matchId) auctionStore.clear();
    // He left this league for its result: here it is. The app shell says where he came and links to the podium.
    if (awaitedResult() === data.matchId) {
      clearAwaitedResult();
      auctionStore.setFinished(data.matchId, data.rank);
    }
  });
  socket.on('auction2:error', (data) => {
    if (data.code !== 'auction2_match_not_found' && data.code !== 'auction2_not_in_match') return;
    const active = useAuctionActiveMatchStore.getState().activeAuctionMatch;
    const about = data.meta?.matchId;
    if (typeof about === 'string' && active && active.matchId !== about) return;
    auctionStore.clear();
  });
  socket.on('connect', () => {
    const active = useAuctionActiveMatchStore.getState().activeAuctionMatch;
    if (active?.v2) socket.emit('auction2:sync', { matchId: active.matchId });
    // A league left for its result may have ended while this tab was offline: asked for by id, the server answers with it.
    const awaited = awaitedResult();
    // Its result alone: the match's state would take over whatever auction screen is open (another match, perhaps).
    if (awaited && awaited !== active?.matchId) socket.emit('auction2:sync', { matchId: awaited, resultOnly: true });
    // Its answer may have been lost with the connection; until one comes the next search waits for it.
    const grid = useFootballGridStore.getState();
    if (grid.searchCancellationPending && grid.searchCancellationId && !grid.state) {
      socket.emit('grid:search_cancel', { searchId: grid.searchCancellationId });
    }
  });
  socket.on('auction:rejoin_available', (data: AuctionRejoinAvailablePayload) => {
    logger.info('Socket event auction:rejoin_available', { matchId: data.matchId });
    auctionStore.setFromRejoinAvailable(data);
  });
  const refreshRankedWallet = () => {
    void getQueryClient()?.invalidateQueries({ queryKey: queryKeys.store.wallet() });
  };
  socket.on('auction:match_found', refreshRankedWallet);

  socket.on('auction:match_finished', (data: AuctionMatchFinishedPayload) => {
    const selfUserId = useRealtimeMatchStore.getState().selfUserId;
    if (!selfUserId || data.state.seats.some((seat) => seat.userId === selfUserId)) {
      auctionStore.clear();
    }
  });
  socket.on('auction:player_forfeited', (data: AuctionPlayerForfeitedPayload) => {
    const selfUserId = useRealtimeMatchStore.getState().selfUserId;
    if (data.userId === selfUserId) {
      auctionStore.clear();
    }
  });

  // Football Grid is route-independent in the same way as Auction: match
  // handoff and reconnect snapshots can arrive while the player is still in a
  // friend lobby or elsewhere in the app. Keep the authoritative payloads in
  // one global store, then let `/football-grid` render and acknowledge them.
  socket.on('grid:search_state', (data: FootballGridSearchStatePayload) => {
    logger.info('Socket event grid:search_state', {
      state: data.state,
      searchId: data.searchId,
    });
    forgetStaleGridCancellation();
    const gridStore = useFootballGridStore.getState();
    if (data.state === 'idle' || data.state === 'matched') clearGridCancelBusy();
    if (gridStore.searchCancellationPending && data.searchId && (data.state === 'searching' || data.state === 'pairing')) {
      if (gridStore.searchCancellationId && gridStore.searchCancellationId !== data.searchId) {
        // Started since, in another tab.
        gridStore.forgetSearchCancellation();
      } else {
        gridStore.requestSearchCancellation(data.searchId);
        if (data.state === 'searching') socket.emit('grid:search_cancel', { searchId: data.searchId });
      }
    }
    // Over, even where the screen has moved on to another search and ignores this one.
    if (data.state === 'idle' && data.searchId && data.searchId === gridStore.searchCancellationId) gridStore.forgetSearchCancellation();
    gridStore.setSearchState(data);
  });
  socket.on('grid:match_found', (data: FootballGridMatchFoundPayload) => {
    refreshRankedWallet();
    forgetStaleGridCancellation();
    const gridStore = useFootballGridStore.getState();
    logger.info('Socket event grid:match_found', {
      matchId: data.matchId,
      opponentId: data.opponent.id,
      stateVersion: data.state.stateVersion,
    });
    // If matching won the race against a cancellation, end the just-created
    // handoff immediately. The route that initiated the search may already be
    // unmounted, so this cleanup must remain global to avoid stranding the
    // opponent in the handoff timeout.
    // One this player is already playing (in another tab, or before a reload) is not what they cancelled: it shows.
    const self = data.state.players.find((player) => player.userId !== data.opponent.id);
    const opened = data.state.phase !== 'handoff' || Boolean(self?.handoffAcknowledged) || (data.series?.gameIndex ?? 1) > 1;
    if (opened) gridStore.reviveCalledOffMatch(data.matchId);
    if (gridStore.searchCancellationPending && !opened && !gridStore.supersededMatchIds.includes(data.matchId)) {
      socket.emit('grid:forfeit', {
        matchId: data.matchId,
        commandId: createRealtimeCommandId(),
        expectedStateVersion: data.state.stateVersion,
        onlyIfUnopened: true,
        ...(gridStore.searchCancellationId ? { searchId: gridStore.searchCancellationId } : {}),
      });
      gridStore.dropCancelledMatch(data.matchId);
      return;
    }
    gridStore.setMatchFound(data);
  });
  const applyGridState = (eventName: string, data: FootballGridStatePayload) => {
    logger.info(`Socket event ${eventName}`, {
      matchId: data.matchId,
      phase: data.state.phase,
      stateVersion: data.state.stateVersion,
    });
    // Its player did open it, in another tab: the call-off came too late.
    const { selfUserId } = useRealtimeMatchStore.getState();
    const opened = data.state.phase === 'handoff'
      ? data.state.players.some((player) => player.userId === selfUserId && player.handoffAcknowledged)
      : data.state.phase !== 'terminal';
    if (opened) useFootballGridStore.getState().reviveCalledOffMatch(data.matchId);
    useFootballGridStore.getState().setState(data);
  };
  socket.on('grid:loading_state', (data) => applyGridState('grid:loading_state', data));
  socket.on('grid:countdown', (data) => applyGridState('grid:countdown', data));
  socket.on('grid:state', (data) => applyGridState('grid:state', data));
  socket.on('grid:checking', (data) => useFootballGridStore.getState().setChecking(data));
  socket.on('grid:checking_ended', (data) => useFootballGridStore.getState().endChecking(data));
  socket.on('grid:paused', (data) => applyGridState('grid:paused', data));
  socket.on('grid:resumed', (data) => applyGridState('grid:resumed', data));
  socket.on('grid:turn_resolved', (data: FootballGridTurnResolvedPayload) => {
    logger.info('Socket event grid:turn_resolved', {
      matchId: data.matchId,
      stateVersion: data.state.stateVersion,
      outcome: data.outcome,
    });
    useFootballGridStore.getState().setTurnResolved(data);
  });
  socket.on('grid:command_result', (data: FootballGridCommandResultPayload) => {
    logger.info('Socket event grid:command_result', {
      matchId: data.matchId,
      commandId: data.commandId,
      outcome: data.outcome,
    });
    useFootballGridStore.getState().setCommandResult(data);
  });
  socket.on('grid:completed', (data: FootballGridCompletedPayload) => {
    refreshRankedWallet();
    logger.info('Socket event grid:completed', {
      matchId: data.matchId,
      stateVersion: data.terminalStateVersion,
      completionReason: data.state.completionReason,
    });
    _lastGridResyncAtByMatchId.delete(data.matchId);
    const gridStore = useFootballGridStore.getState();
    // Outbox redelivery of a match that ended while the user was away can race
    // a fresh PLAY press. Suppress ONLY a completion for a match this client
    // provably left behind — one it had loaded before the current search began.
    // Inferring staleness from "searching and no local state" would also eat
    // the result of the match this search just produced, whenever grid:match_found
    // is delayed or dropped (the client sits at search_state 'matched' with no
    // state yet, and its real result would vanish along with its rewards and
    // rematch offer).
    // Membership in the left-behind set is the whole proof: it is written at
    // PLAY time, so the search state no longer matters — it is 'idle' for a
    // moment after beginFreshSearch() and 'pairing'/'matched' before
    // grid:match_found, and the old result can land in any of those windows.
    // The result of the previous game in a series that lands after the next
    // game's handoff: keep the live board, record the score, ACK it here.
    const previousSeriesGame = gridStore.state?.matchId !== data.matchId
      && data.series && !data.series.finished
      && gridStore.series?.seriesId === data.series.seriesId
      && data.series.gameIndex < gridStore.series.gameIndex;
    if (previousSeriesGame) {
      gridStore.recordPreviousGameResult(data);
      socket.emit('grid:completed_ack', {
        matchId: data.matchId,
        terminalStateVersion: data.terminalStateVersion,
        ackToken: data.ackToken,
      });
      return;
    }
    const staleWhileSearching = gridStore.state?.matchId !== data.matchId
      && _gridMatchesSeenBeforeSearch.has(data.matchId);
    if (staleWhileSearching) {
      socket.emit('grid:completed_ack', {
        matchId: data.matchId,
        terminalStateVersion: data.terminalStateVersion,
        ackToken: data.ackToken,
      });
      return;
    }
    // Played to its end in another tab after all: a result, unlike that of a match called off.
    const { completionReason } = data.state;
    if (completionReason && completionReason !== 'loading_no_show') gridStore.reviveCalledOffMatch(data.matchId);
    gridStore.setCompleted(data);
    // Ignored old-game deliveries still need their outbox ACK; they must not
    // recur forever merely because the player is already on a newer board.
    if (useFootballGridStore.getState().completed?.ackToken !== data.ackToken) {
      socket.emit('grid:completed_ack', {
        matchId: data.matchId,
        terminalStateVersion: data.terminalStateVersion,
        ackToken: data.ackToken,
      });
    }
  });
  socket.on('grid:rematch_state', (data: FootballGridRematchStatePayload) => {
    logger.info('Socket event grid:rematch_state', {
      seriesId: data.seriesId,
      seriesVersion: data.seriesVersion,
      status: data.status,
      acceptedPlayers: data.acceptedUserIds.length,
    });
    useFootballGridStore.getState().setRematch(data);
  });
  socket.on('grid:options', (data) => {
    useFootballGridStore.getState().setOptions(data);
  });
  socket.on('grid:answers', (data) => {
    useFootballGridStore.getState().setAnswers(data);
  });
  socket.on('grid:review', (data) => {
    useFootballGridStore.getState().setReview(data);
  });
  socket.on('grid:report_received', ({ attemptId }) => {
    logger.info('Socket event grid:report_received', { attemptId });
    useFootballGridStore.getState().markAttemptReported(attemptId);
  });
  socket.on('grid:error', (data: ErrorPayload) => {
    logger.warn('Socket event grid:error', {
      code: data.code,
      gridCode: data.meta?.gridCode ?? null,
      message: data.message,
    });
    // `session:blocked` says the same and is what this app acts on.
    if (data.code === 'GRID_SEARCH_REFUSED') return;
    const current = useFootballGridStore.getState();
    // A cancel sent within ~1s of grid:search_state can find the search-start
    // path still holding the user session lock. The server never re-emits a
    // search state after that, so without a retry the player stays queued
    // while the UI believes the cancel went through.
    // Refused outright: there is no search for a waiting cancel to end.
    if (current.searchCancellationPending && current.search.state === 'idle' && !current.state) current.forgetSearchCancellation();
    if (data.code === 'GRID_SEARCH_BUSY' && current.searchCancellationPending && current.search.state !== 'idle' && current.search.searchId) {
      const searchId = current.search.searchId;
      if (_gridCancelBusy?.searchId !== searchId) {
        clearGridCancelBusy();
        _gridCancelBusy = { searchId, retries: 0, timer: null };
      }
      if (_gridCancelBusy.retries < GRID_CANCEL_BUSY_MAX_RETRIES) {
        _gridCancelBusy.retries += 1;
        _gridCancelBusy.timer = setTimeout(() => {
          if (_gridCancelBusy?.searchId === searchId) _gridCancelBusy.timer = null;
          const latest = useFootballGridStore.getState();
          if (latest.searchCancellationPending && latest.search.searchId === searchId) {
            socket.emit('grid:search_cancel', { searchId });
          }
        }, GRID_CANCEL_BUSY_RETRY_MS);
        return;
      }
      // Budget spent: surface the error, but let a later busy response on the
      // same search (server recovered, user pressed cancel again) retry afresh.
      clearGridCancelBusy();
    }
    current.setError(data);
    const gridCode = typeof data.meta?.gridCode === 'string' ? data.meta.gridCode : data.code;
    if (
      current.state?.matchId &&
      (gridCode === 'STALE_STATE' || gridCode === 'LATE_COMMAND' || gridCode === 'COMMAND_IN_PROGRESS')
    ) {
      emitGridResyncThrottled(socket, current.state.matchId);
    }
  });
}

/** Reset registration state (for testing or socket reconnect). */
export function resetSocketHandlers(): void {
  _registeredSocket = null;
  pendingRoomReopen = null;
  lastActiveRead = null;
  clearGridCancelBusy();
  _gridMatchesSeenBeforeSearch.clear();
  _queryClient = null;
  _lastGridResyncAtByMatchId.clear();
}
