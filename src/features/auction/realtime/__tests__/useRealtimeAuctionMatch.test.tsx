import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  PublicAuctionFormation,
  PublicAuctionMatchState,
  PublicAuctionPlayer,
  PublicAuctionRoundState,
} from '@/lib/realtime/socket.types';
import { LAST_AUCTION_MATCH_KEY } from '@/stores/auctionActiveMatch.store';
const reload = vi.hoisted(() => ({ next: false }));
vi.mock('@/lib/realtime/pageReload', () => ({ takePageReload: () => { const was = reload.next; reload.next = false; return was; } }));
import { __forgetAuctionCancel, useRealtimeAuctionMatch } from '../useRealtimeAuctionMatch';

type Handler = (payload?: unknown) => void;

const socketMock = vi.hoisted(() => {
  const handlers = new Map<string, Set<Handler>>();
  const emit = vi.fn();
  const socket = {
    connected: true,
    id: 'socket-1',
    on: vi.fn((event: string, handler: Handler) => {
      const entries = handlers.get(event) ?? new Set<Handler>();
      entries.add(handler);
      handlers.set(event, entries);
      return socket;
    }),
    off: vi.fn((event: string, handler: Handler) => {
      handlers.get(event)?.delete(handler);
      return socket;
    }),
    emit,
  };

  return {
    socket,
    emit,
    reset: () => {
      handlers.clear();
      emit.mockReset();
      socket.on.mockClear();
      socket.off.mockClear();
      socket.connected = true;
    },
    trigger: (event: string, payload?: unknown) => {
      handlers.get(event)?.forEach((handler) => handler(payload));
    },
  };
});

const reconnectSocketMock = vi.hoisted(() => vi.fn());
const loggerWarnMock = vi.hoisted(() => vi.fn());

vi.mock('@/lib/realtime/useRealtimeConnection', () => ({
  useRealtimeConnection: () => socketMock.socket,
  useRealtimeMatchSocket: () => socketMock.socket,
}));

vi.mock('@/lib/realtime/socket-client', () => ({
  reconnectSocket: reconnectSocketMock,
}));

vi.mock('@/utils/logger', () => ({
  logger: {
    warn: loggerWarnMock,
    info: vi.fn(),
  },
}));

const formation: PublicAuctionFormation = {
  name: '2-2-2',
  required: { GK: 1, DEF: 2, MID: 2, FWD: 2 },
  rows: [
    { pos: 'FWD', count: 2 },
    { pos: 'MID', count: 2 },
    { pos: 'DEF', count: 2 },
    { pos: 'GK', count: 1 },
  ],
};

function player(seatId: string, displayName: string, userId: string | null): PublicAuctionPlayer {
  return {
    seatId,
    userId,
    displayName,
    isBot: userId === null,
    budget: 1_000_000_000,
    team: {
      formation,
      slots: { GK: [], DEF: [], MID: [], FWD: [] },
    },
    isEliminated: false,
  };
}

function round(overrides: Partial<PublicAuctionRoundState> = {}): PublicAuctionRoundState {
  return {
    roundId: 'round-1',
    roundIndex: 1,
    positionGroup: 'FWD',
    footballer: {
      positionGroup: 'FWD',
      startingPrice: 20_000_000,
      clues: [],
    },
    clueRevealIndex: 0,
    bids: [],
    highestBidderSeatId: null,
    highestBid: 0,
    startingPrice: 20_000_000,
    winnerSeatId: null,
    winningBid: 0,
    revealed: false,
    turnOrder: ['seat-human', 'seat-bot-1'],
    currentTurnSeatId: null,
    foldedSeatIds: [],
    turnEndsAt: null,
    biddingStartsAt: null,
    startedAt: '2026-06-20T10:00:00.000Z',
    updatedAt: '2026-06-20T10:00:00.000Z',
    revealedClues: [],
    ...overrides,
  };
}

function matchState(overrides: Partial<PublicAuctionMatchState> = {}): PublicAuctionMatchState {
  return {
    matchId: 'match-1',
    version: 1,
    locale: 'en',
    phase: 'clue_reveal',
    formation: '2-2-2',
    seats: [
      player('seat-human', 'You', 'user-1'),
      player('seat-bot-1', 'Bot 1', null),
      player('seat-bot-2', 'Bot 2', null),
    ],
    currentRound: round(),
    completedRounds: [],
    soloPick: null,
    usedClueCardIds: [],
    rankings: null,
    createdAt: '2026-06-20T10:00:00.000Z',
    updatedAt: '2026-06-20T10:00:00.000Z',
    ...overrides,
  };
}

describe('useRealtimeAuctionMatch', () => {
  beforeEach(() => {
    socketMock.reset();
    __forgetAuctionCancel();
    reconnectSocketMock.mockClear();
    loggerWarnMock.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts an AI auction match after the post-connect hydration grace window', () => {
    vi.useFakeTimers();

    renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:start_ai_match', { locale: 'en', formation: '2-2-2' });

    act(() => {
      vi.advanceTimersByTime(499);
    });
    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:start_ai_match', { locale: 'en', formation: '2-2-2' });

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(socketMock.emit).toHaveBeenCalledWith('auction:start_ai_match', { locale: 'en', formation: '2-2-2' });
  });

  it('a screen opened onto a running match never starts a search, not even once that match is over', () => {
    vi.useFakeTimers();
    const { rerender } = renderHook(({ live }: { live: boolean }) => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', externalMatchActive: live,
      selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }), { initialProps: { live: false } });
    act(() => { vi.advanceTimersByTime(200); });
    rerender({ live: true });
    act(() => { vi.advanceTimersByTime(2_000); });
    rerender({ live: false });
    act(() => { vi.advanceTimersByTime(2_000); });
    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:search_start', expect.anything());
  });

  it.each([
    ['a match of another game', 'session:blocked', { operation: 'auction:search_start', reason: 'ACTIVE_MATCH', stateSnapshot: {} }, 'elsewhere'],
    ['a waiting friend room', 'session:blocked', { operation: 'auction:search_start', reason: 'ACTIVE_MATCH', stateSnapshot: { waitingLobbyId: 'l1', activeMatchId: null } }, 'lobby'],
    ['a friend room whose game is running', 'session:blocked', { operation: 'auction:search_start', reason: 'ACTIVE_MATCH', stateSnapshot: { waitingLobbyId: 'l1', primaryLobbyStatus: 'active', activeMatchId: null } }, 'elsewhere'],
    ['its own match being set up', 'session:blocked', { operation: 'auction:search_start', reason: 'ACTIVE_MATCH', matchStarting: true, stateSnapshot: {} }, 'match'],
    ['another search', 'session:blocked', { operation: 'grid:search_start', reason: 'ACTIVE_MATCH', stateSnapshot: {} }, null],
    ['a room match', 'auction:error', { code: 'auction_search_blocked', message: '', meta: { reason: 'match' } }, 'elsewhere'],
    ['a waiting room', 'auction:error', { code: 'auction_search_blocked', message: '', meta: { reason: 'lobby' } }, 'lobby'],
    ['this auction', 'auction:error', { code: 'auction_search_blocked', message: '' }, 'match'],
  ])('a search refused over %s says what holds the player', (_name, event, payload, blockedBy) => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(500); });
    act(() => { socketMock.trigger(event, payload); });
    expect(result.current.blockedBy).toBe(blockedBy);
    expect(result.current.search === null).toBe(blockedBy !== null);
  });

  it.each(['search', 'practice'] as const)('once the table is here nothing asks for another one: no reconnect on its podium starts a %s', (matchmakingMode) => {
    vi.useFakeTimers();
    const start = matchmakingMode === 'search' ? 'auction:search_start' : 'auction:practice_bot_start';
    const { result, rerender } = renderHook(({ live }: { live: boolean }) => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode, externalMatchActive: live, selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }), { initialProps: { live: false } });
    act(() => { vi.advanceTimersByTime(500); });
    act(() => { socketMock.trigger('session:blocked', { operation: start, reason: 'ACTIVE_MATCH', matchStarting: true, stateSnapshot: {} }); });
    // The retry goes out, and the table it was refused over arrives.
    act(() => { result.current.actions.resetSearchLatch?.(); result.current.actions.startGame(3); });
    rerender({ live: true });
    act(() => { vi.advanceTimersByTime(100); });
    expect([result.current.blockedBy, result.current.search]).toEqual([null, null]);
    socketMock.emit.mockClear();
    act(() => { socketMock.trigger('disconnect'); socketMock.trigger('connect'); vi.advanceTimersByTime(3_000); });
    expect(socketMock.emit).not.toHaveBeenCalledWith(start, expect.anything());
  });

  it('Play Again pressed while offline searches once the connection is back, not for the old table', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', attachMatchId: 'old', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(500); });
    socketMock.socket.connected = false;
    act(() => { socketMock.trigger('disconnect'); });
    socketMock.emit.mockClear();
    act(() => { result.current.actions.resetSearchLatch?.(); result.current.actions.startGame(3); });
    expect(socketMock.emit).not.toHaveBeenCalled();
    expect(result.current.search?.phase).toBe('starting');
    socketMock.socket.connected = true;
    act(() => { socketMock.trigger('connect'); });
    expect(socketMock.emit.mock.calls.filter(([event]) => event === 'auction:search_start')).toHaveLength(1);
    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:rejoin', expect.anything());
  });

  it.each(['QUEUE_UNAVAILABLE', 'TRANSITION_IN_PROGRESS'])('a search the server could not check (%s) is an error with a retry, not a match elsewhere', (reason) => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(500); });
    act(() => {
      socketMock.trigger('auction:error', { code: 'auction_queue_unavailable', message: 'x' });
      socketMock.trigger('session:blocked', { operation: 'auction:search_start', reason, stateSnapshot: { waitingLobbyId: 'l1' } });
    });
    expect([result.current.blockedBy, result.current.search]).toEqual([null, null]);
    expect(result.current.error).toBeTruthy();
  });

  it('a guest practice table refused over another match says so instead of searching on', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'practice', selfUserId: 'guest-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(500); });
    act(() => { socketMock.trigger('session:blocked', { operation: 'auction:practice_bot_start', reason: 'ACTIVE_MATCH', stateSnapshot: {} }); });
    expect(result.current.blockedBy).toBe('elsewhere');
  });

  it.each([
    ['over a friend room', 'auction:error', { code: 'auction_search_blocked', message: 'x', meta: { reason: 'lobby' } }],
    ['by the shared check', 'session:blocked', { operation: 'auction:practice_bot_start', reason: 'ACTIVE_MATCH', stateSnapshot: { waitingLobbyId: 'l1' } }],
    ['by the rate limit', 'auction:error', { code: 'RATE_LIMIT_EXCEEDED', message: 'x' }],
  ])('a practice start refused %s is not sent again by a reconnect, only by the player', (_name, event, payload) => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'practice', selfUserId: 'guest-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    const starts = () => socketMock.emit.mock.calls.filter(([name]) => name === 'auction:practice_bot_start').length;
    act(() => { vi.advanceTimersByTime(3_000); });
    expect(starts()).toBe(1);
    act(() => { socketMock.trigger(event, payload); });
    act(() => { socketMock.trigger('disconnect'); socketMock.trigger('connect'); vi.advanceTimersByTime(3_000); });
    expect(starts()).toBe(1);
    act(() => { result.current.actions.retry?.(); });
    expect(starts()).toBe(2);
    // Its connection lost before an answer: this one is.
    act(() => { socketMock.trigger('disconnect'); socketMock.trigger('connect'); });
    expect(starts()).toBe(3);
  });

  it.each(['search', 'practice'] as const)('a %s that a reloaded page starts by itself is no new press', (matchmakingMode) => {
    vi.useFakeTimers();
    reload.next = true;
    const event = matchmakingMode === 'search' ? 'auction:search_start' : 'auction:practice_bot_start';
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode, selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { result.current.actions.retry?.(); });
    expect(socketMock.emit.mock.calls.filter(([name]) => name === event).map(([, payload]) => (payload as { resume?: boolean }).resume)).toEqual([true, undefined]);
  });

  it('a search cancelled in another tab before this one sent its own stays cancelled', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    const starts = () => socketMock.emit.mock.calls.filter(([name]) => name === 'auction:search_start').length;
    act(() => { vi.advanceTimersByTime(200); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: 's1', cancelledAt: '2026-12-22T20:00:00.000Z' }); });
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('disconnect'); socketMock.trigger('connect'); vi.advanceTimersByTime(3_000); });
    expect(starts()).toBe(0);
    expect(result.current.search?.phase).toBe('cancelled');
    act(() => { result.current.actions.retry?.(); });
    expect(starts()).toBe(1);
  });

  it('Cancel pressed before the screen sent its own start sends none', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(475); });
    act(() => { result.current.actions.cancelSearch?.(); });
    act(() => { vi.advanceTimersByTime(3_000); });
    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:search_start', expect.anything());
  });

  it.each(['auction:search_start', 'auction:search_status'])('a search followed after a room refused this one (%s): the room is no reason any more', (event) => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { socketMock.trigger('auction:error', { code: 'auction_search_blocked', message: 'x', meta: { reason: 'lobby' } }); });
    expect(result.current.blockedBy).toBe('lobby');
    act(() => { socketMock.trigger(event, { searchId: 's1', locale: 'en', queuedUserCount: 1, seatsNeeded: 2, fallbackAt: null, queuedPlayers: [], botCount: 0, botPlayers: [] }); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: 's1', reason: 'cancelled' }); });
    expect([result.current.blockedBy, result.current.error, result.current.search?.phase]).toEqual([null, null, 'cancelled']);
  });

  const started = (searchId: string) => ({ searchId, locale: 'en', queuedUserCount: 1, seatsNeeded: 2, fallbackAt: null, queuedPlayers: [], botCount: 0, botPlayers: [] });
  it.each(['search', 'practice'] as const)('the end of the search before is no answer to this start (%s)', (matchmakingMode) => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode, selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: 's1', reason: 'cancelled' }); });
    expect(result.current.search?.phase).not.toBe('cancelled');
    act(() => { socketMock.trigger('auction:search_start', started('s2')); });
    expect(result.current.search).toMatchObject({ phase: 'queued', searchId: 's2' });
    unmount();
    if (matchmakingMode === 'search') expect(socketMock.emit).toHaveBeenLastCalledWith('auction:search_cancel', { searchId: 's2' });
  });

  const openSearch = () => renderHook(() => useRealtimeAuctionMatch({
    enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
  }));
  const sent = (event: string) => socketMock.emit.mock.calls.filter(([name]) => name === event);

  it('an end that names no search may be the page before\'s: the answer to this start still counts', () => {
    vi.useFakeTimers();
    const { result } = openSearch();
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: null, reason: 'cancelled' }); });
    act(() => { socketMock.trigger('auction:search_start', started('s2')); });
    expect(result.current.search).toMatchObject({ phase: 'queued', searchId: 's2' });
  });

  it.each(['known', 'unknown'])('opened again right after a cancel (id %s): the old search\'s last line-up is not taken over', (id) => {
    vi.useFakeTimers();
    const before = openSearch();
    act(() => { vi.advanceTimersByTime(3_000); });
    if (id === 'known') act(() => { socketMock.trigger('auction:search_start', started('s1')); });
    act(() => { before.result.current.actions.cancelSearch?.(); });
    before.unmount();
    socketMock.emit.mockClear();
    const { result } = openSearch();
    act(() => { vi.advanceTimersByTime(200); });
    act(() => { socketMock.trigger('auction:search_status', started('s1')); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: 's1', reason: 'cancelled' }); });
    act(() => { vi.advanceTimersByTime(3_000); });
    expect(sent('auction:search_start')).toHaveLength(1);
    act(() => { socketMock.trigger('auction:search_start', started('s2')); });
    expect(result.current.search).toMatchObject({ phase: 'queued', searchId: 's2' });
  });

  it('two ends that name no search (the stopped start, and its cancel): this start is still shown, or cancelled on leaving', () => {
    vi.useFakeTimers();
    const { result, unmount } = openSearch();
    act(() => { vi.advanceTimersByTime(3_000); });
    for (let i = 0; i < 2; i += 1) act(() => { socketMock.trigger('auction:search_cancelled', { searchId: null, reason: 'cancelled' }); });
    act(() => { socketMock.trigger('auction:search_start', started('s2')); });
    expect(result.current.search).toMatchObject({ phase: 'queued', searchId: 's2' });
    unmount();
    expect(sent('auction:search_cancel')).toEqual([['auction:search_cancel', { searchId: 's2' }]]);
  });

  it('the search cancelled before its id was known turns up as this page\'s: its end does not hide the real answer', () => {
    vi.useFakeTimers();
    const before = openSearch();
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { before.result.current.actions.cancelSearch?.(); });
    before.unmount();
    const { result, unmount } = openSearch();
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('auction:search_start', started('s1')); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: 's1', reason: 'cancelled' }); });
    socketMock.emit.mockClear();
    expect(result.current.search?.phase).toBe('cancelled');
    act(() => { socketMock.trigger('auction:search_start', started('s2')); });
    expect(result.current.search).toMatchObject({ phase: 'queued', searchId: 's2' });
    unmount();
    expect(sent('auction:search_cancel')).toHaveLength(1);
  });

  it('left with the old search ended and this start unanswered: the cancel names none, as the server would keep another', () => {
    vi.useFakeTimers();
    const before = openSearch();
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { before.result.current.actions.cancelSearch?.(); });
    before.unmount();
    const { unmount } = openSearch();
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('auction:search_start', started('s1')); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: 's1', reason: 'cancelled' }); });
    socketMock.emit.mockClear();
    unmount();
    expect(sent('auction:search_cancel')).toEqual([['auction:search_cancel']]);
  });

  it.each([['unanswered', [['auction:search_cancel']]], ['answered', [['auction:search_cancel', { searchId: 'g1' }]]], ['seated', []]] as const)('a guest who leaves the search (%s) is not seated afterwards', (when, expected) => {
    vi.useFakeTimers();
    const { unmount } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'practice', selfUserId: 'guest-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(3_000); });
    if (when !== 'unanswered') act(() => { socketMock.trigger('auction:search_start', started('g1')); });
    if (when === 'seated') act(() => { socketMock.trigger('auction:match_found', { matchId: 'm1', locale: 'en', humanUserIds: ['guest-1'], botCount: 2, botPlayers: [] }); });
    unmount();
    expect(sent('auction:search_cancel')).toEqual(expected);
  });

  it('a guest taken straight back to their table cancels nothing on leaving it', () => {
    vi.useFakeTimers();
    const { rerender, unmount } = renderHook(({ external }) => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'practice', externalMatchActive: external, selfUserId: 'guest-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }), { initialProps: { external: false } });
    act(() => { vi.advanceTimersByTime(3_000); });
    rerender({ external: true });
    unmount();
    expect(sent('auction:search_cancel')).toEqual([]);
  });

  it('an end that names no search is not that of one already on screen', () => {
    vi.useFakeTimers();
    const { result, unmount } = openSearch();
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('auction:search_start', started('s2')); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: null, reason: 'cancelled' }); });
    expect(result.current.search).toMatchObject({ phase: 'queued', searchId: 's2' });
    unmount();
    expect(sent('auction:search_cancel')).toEqual([['auction:search_cancel', { searchId: 's2' }]]);
  });

  it('left before that answer came: whatever it started is cancelled', () => {
    vi.useFakeTimers();
    const { unmount } = openSearch();
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: null, reason: 'cancelled' }); });
    unmount();
    expect(sent('auction:search_cancel')).toEqual([['auction:search_cancel']]);
  });

  it.each(['own-1', null])('opened again right after a cancel (%s): its late answer does not stop the new start', (searchId) => {
    vi.useFakeTimers();
    const before = openSearch();
    act(() => { vi.advanceTimersByTime(searchId ? 3_000 : 200); });
    if (searchId) act(() => { socketMock.trigger('auction:search_start', started(searchId)); });
    act(() => { before.result.current.actions.cancelSearch?.(); });
    before.unmount();
    socketMock.emit.mockClear();
    const { result } = openSearch();
    act(() => { vi.advanceTimersByTime(200); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId, reason: 'cancelled' }); });
    act(() => { vi.advanceTimersByTime(3_000); });
    expect(sent('auction:search_start')).toHaveLength(1);
    expect(result.current.search?.phase).toBe('starting');
  });

  it('its own search ended before its start was answered: the late answer does not bring it back', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: 's2', reason: 'cancelled' }); });
    act(() => { socketMock.trigger('auction:search_start', started('s2')); });
    expect(result.current.search?.phase).toBe('cancelled');
    act(() => { socketMock.trigger('auction:search_status', started('s2')); });
    expect(result.current.search?.phase).toBe('cancelled');
  });

  it('a start stopped by a cancel that names none ends', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: null, reason: 'cancelled' }); });
    expect(result.current.search?.phase).toBe('cancelled');
  });

  it('leaving after a match was found cancels nothing: another search may be running by now', () => {
    vi.useFakeTimers();
    const { unmount } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', externalMatchActive: true, selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(500); });
    act(() => { socketMock.trigger('auction:match_found', { matchId: 'm1', locale: 'en', humanUserIds: ['user-1'], botCount: 2, botPlayers: [] }); });
    unmount();
    expect(socketMock.emit.mock.calls.filter(([name]) => name === 'auction:search_cancel')).toEqual([]);
  });

  it.each(['auction:search_start', 'auction:search_status'])('another tab\'s search is not taken over under a table or its podium (%s): leaving it cancels nothing', (event) => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', externalMatchActive: true, selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(500); });
    act(() => { socketMock.trigger(event, { searchId: 's1', locale: 'en', queuedUserCount: 1, seatsNeeded: 2, fallbackAt: null, queuedPlayers: [], botCount: 0, botPlayers: [] }); });
    expect(result.current.search).toBeNull();
    unmount();
    expect(socketMock.emit.mock.calls.filter(([name]) => name === 'auction:search_cancel')).toEqual([]);
  });

  it('a search followed from another tab by its line-up alone is resumed, never pressed anew', () => {
    vi.useFakeTimers();
    renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(200); });
    act(() => { socketMock.trigger('auction:search_status', { searchId: 's1', locale: 'en', queuedUserCount: 2, seatsNeeded: 1, fallbackAt: null, queuedPlayers: [], botCount: 0, botPlayers: [] }); });
    act(() => { socketMock.trigger('disconnect'); socketMock.trigger('connect'); vi.advanceTimersByTime(3_000); });
    expect(socketMock.emit.mock.calls.filter(([name]) => name === 'auction:search_start').map(([, payload]) => payload)).toEqual([expect.objectContaining({ resume: true, searchId: 's1' })]);
  });

  it('a search followed from another tab is resumed, never pressed anew', () => {
    vi.useFakeTimers();
    renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(200); });
    act(() => { socketMock.trigger('auction:search_start', { searchId: 's1', locale: 'en', queuedUserCount: 1, seatsNeeded: 2, fallbackAt: null, queuedPlayers: [], botCount: 0, botPlayers: [] }); });
    act(() => { socketMock.trigger('disconnect'); socketMock.trigger('connect'); });
    expect(socketMock.emit.mock.calls.filter(([name]) => name === 'auction:search_start').map(([, payload]) => payload)).toEqual([expect.objectContaining({ resume: true, searchId: 's1' })]);
  });

  it('a guest who cancelled and retries is shown the new search', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'practice', selfUserId: 'guest-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('auction:search_cancelled', { searchId: null, reason: 'cancelled' }); });
    act(() => { result.current.actions.retry?.(); });
    act(() => { socketMock.trigger('auction:search_start', { searchId: 's2', locale: 'en', queuedUserCount: 1, seatsNeeded: 2, fallbackAt: null, queuedPlayers: [], botCount: 0, botPlayers: [] }); });
    expect(result.current.search?.searchId).toBe('s2');
  });

  it('a cancel names the search it means, also when the server has lost it', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('auction:search_start', { searchId: 's1', locale: 'en', queuedUserCount: 1, seatsNeeded: 2, fallbackAt: null, queuedPlayers: [], botCount: 0, botPlayers: [] }); });
    act(() => { socketMock.trigger('disconnect'); socketMock.trigger('connect'); });
    act(() => { result.current.actions.cancelSearch?.(); });
    expect(socketMock.emit).toHaveBeenLastCalledWith('auction:search_cancel', { searchId: 's1' });
  });

  it('a retry the screen makes by itself is no new press; the player\'s own is', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    act(() => { vi.advanceTimersByTime(3_000); });
    const last = () => (socketMock.emit.mock.calls.filter(([name]) => name === 'auction:search_start').at(-1)![1] as { resume?: boolean }).resume;
    act(() => { result.current.actions.retry?.({ automatic: true }); });
    expect(last()).toBe(true);
    act(() => { result.current.actions.retry?.(); });
    expect(last()).toBeUndefined();
  });

  it('a reload goes back to its match even when it took a while to know who the player is', async () => {
    const entries = vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type: 'reload' }] as never);
    window.sessionStorage.setItem(LAST_AUCTION_MATCH_KEY, 'match-9');
    try {
      const { result, rerender } = renderHook(({ known }: { known: boolean }) => useRealtimeAuctionMatch({
        enabled: known, autoStart: true, matchmakingMode: 'search', selfUserId: known ? 'user-1' : null, locale: 'en', humanAvatarSeed: 'avatar-1',
      }), { initialProps: { known: false } });
      await act(async () => { await Promise.resolve(); });
      socketMock.emit.mockClear();
      rerender({ known: true });
      await act(async () => { await Promise.resolve(); });
      expect(result.current.restoringFromReload).toBe(true);
      expect(socketMock.emit).toHaveBeenCalledWith('auction:rejoin', { matchId: 'match-9' });
    } finally {
      entries.mockRestore();
      window.sessionStorage.clear();
    }
  });

  it.each([['reload', null], ['banner', 'match-9']])('a way back that failed (%s) is tried again, never answered with a new search', async (_from, attachMatchId) => {
    const entries = vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type: attachMatchId ? 'navigate' : 'reload' }] as never);
    if (!attachMatchId) window.sessionStorage.setItem(LAST_AUCTION_MATCH_KEY, 'match-9');
    try {
      const { result } = renderHook(() => useRealtimeAuctionMatch({
        enabled: true, autoStart: true, matchmakingMode: 'search', attachMatchId, selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
      }));
      await act(async () => { await Promise.resolve(); });
      act(() => { socketMock.trigger('auction:error', { code: 'auction_action_failed', message: 'x' }); });
      expect(result.current.error).toBeTruthy();
      socketMock.emit.mockClear();
      act(() => { result.current.actions.retry?.(); });
      expect(socketMock.emit.mock.calls).toEqual([['auction:rejoin', { matchId: 'match-9' }]]);
      expect(result.current.error).toBeNull();
      // Gone after all: the same button searches from then on.
      act(() => { socketMock.trigger('auction:error', { code: 'auction_rejoin_unavailable', message: 'x' }); });
      socketMock.emit.mockClear();
      act(() => { result.current.actions.retry?.(); });
      expect(socketMock.emit.mock.calls.map(([event]) => event)).toEqual(['auction:search_start']);
    } finally {
      entries.mockRestore();
      window.sessionStorage.clear();
    }
  });

  it.each(['search', 'practice'] as const)('a %s start sent again on a reconnect says it is no new press', (matchmakingMode) => {
    vi.useFakeTimers();
    const event = matchmakingMode === 'search' ? 'auction:search_start' : 'auction:practice_bot_start';
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode, selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    const resumes = () => socketMock.emit.mock.calls.filter(([name]) => name === event).map(([, payload]) => (payload as { resume?: boolean }).resume);
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('disconnect'); socketMock.trigger('connect'); });
    expect(resumes()).toEqual([undefined, true]);
    act(() => { result.current.actions.resetSearchLatch?.(); result.current.actions.startGame(3); });
    expect(resumes().at(-1)).toBeUndefined();
  });

  it('a guest who came back to a table and presses Play Again while offline gets a new one once the connection is back', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ again }: { again: boolean }) => useRealtimeAuctionMatch({
      enabled: true, autoStart: again, matchmakingMode: 'practice', externalMatchActive: !again, selfUserId: 'guest-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }), { initialProps: { again: false } });
    act(() => { vi.advanceTimersByTime(500); });
    socketMock.socket.connected = false;
    act(() => { socketMock.trigger('disconnect'); });
    act(() => { result.current.actions.resetSearchLatch?.(); result.current.actions.startGame(3); });
    rerender({ again: true });
    socketMock.emit.mockClear();
    socketMock.socket.connected = true;
    act(() => { socketMock.trigger('connect'); vi.advanceTimersByTime(3_000); });
    expect(socketMock.emit.mock.calls.filter(([event]) => event === 'auction:practice_bot_start')).toHaveLength(1);
  });

  it('starts live matchmaking in search mode instead of starting an immediate AI match', () => {
    vi.useFakeTimers();

    renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      autoStart: true,
      matchmakingMode: 'search',
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(socketMock.emit).toHaveBeenCalledWith('auction:search_start', { locale: 'en', formation: '2-2-2' });
    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:start_ai_match', { locale: 'en', formation: '2-2-2' });
  });

  it('attaches to an existing match instead of queueing when entered from a lobby', () => {
    vi.useFakeTimers();

    renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      autoStart: true,
      matchmakingMode: 'search',
      attachMatchId: 'lobby-match-1',
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    expect(socketMock.emit).toHaveBeenCalledWith('auction:rejoin', { matchId: 'lobby-match-1' });

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    // The autoStart search timer must never fire for a lobby hand-off — the
    // player already has a match, a second search would be a duplicate queue.
    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:search_start', { locale: 'en', formation: '2-2-2' });
  });

  it('re-attaches to a found match on reconnect via auction:rejoin instead of re-queuing', () => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      autoStart: true,
      matchmakingMode: 'search',
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      result.current.actions.startGame();
      socketMock.trigger('auction:match_found', {
        matchId: 'match-1',
        humanUserIds: ['user-1', 'user-2', 'user-3'],
        botCount: 0,
        locale: 'en',
        formation: '2-2-2',
      });
    });

    expect(result.current.search).toMatchObject({ phase: 'match_found' });
    socketMock.emit.mockClear();

    // The routine socket swap at match entry: the old socket drops, a fresh one
    // connects. It must re-attach to the match room (auction:rejoin), NOT re-run
    // the search — otherwise the server sees no replacement, arms grace, and
    // pushes a spurious "you disconnected, return?" prompt.
    act(() => {
      socketMock.socket.connected = false;
      socketMock.trigger('disconnect');
      socketMock.socket.connected = true;
      socketMock.trigger('connect');
    });

    expect(socketMock.emit).toHaveBeenCalledWith('auction:rejoin', { matchId: 'match-1' });
    expect(socketMock.emit).not.toHaveBeenCalledWith(
      'auction:search_start',
      expect.anything(),
    );
    expect(result.current.search).toMatchObject({ phase: 'match_found' });
  });

  it('cancels live matchmaking and ignores stale match_found hydration after cancel', () => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      autoStart: false,
      matchmakingMode: 'search',
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      result.current.actions.startGame();
      socketMock.trigger('auction:search_start', {
        searchId: 'search-1',
        locale: 'en',
        queuedUserCount: 1,
        seatsNeeded: 2,
        fallbackAt: '2026-06-20T10:00:12.000Z',
      });
      result.current.actions.cancelSearch?.();
      socketMock.trigger('auction:match_found', {
        matchId: 'match-late',
        humanUserIds: ['user-1', 'user-2', 'user-3'],
        botCount: 0,
        locale: 'en',
        formation: '2-2-2',
      });
      socketMock.trigger('auction:match_started', {
        matchId: 'match-late',
        locale: 'en',
        state: matchState({ matchId: 'match-late', version: 1 }),
      });
    });

    expect(socketMock.emit).toHaveBeenCalledWith('auction:search_cancel', { searchId: 'search-1' });
    expect(result.current.search).toMatchObject({ phase: 'cancelled' });
    expect(result.current.matchId).toBeNull();
    expect(result.current.state).toBeNull();
  });

  it('blocks duplicate auction matchmaking queue requests', () => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      autoStart: false,
      matchmakingMode: 'search',
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      result.current.actions.startGame();
      result.current.actions.startGame();
    });

    expect(socketMock.emit.mock.calls.filter(([event]) => event === 'auction:search_start')).toEqual([
      ['auction:search_start', { locale: 'en', formation: '2-2-2' }],
    ]);
  });

  it('a ranked search the server refused to start is not sent again by a reconnect, only by the player', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true, autoStart: true, matchmakingMode: 'search', selfUserId: 'user-1', locale: 'en', humanAvatarSeed: 'avatar-1',
    }));
    const starts = () => socketMock.emit.mock.calls.filter(([name]) => name === 'auction:search_start').length;
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => { socketMock.trigger('auction:error', { code: 'AUCTION_SEARCH_BUSY', message: 'x' }); });
    act(() => { socketMock.trigger('disconnect'); socketMock.trigger('connect'); vi.advanceTimersByTime(3_000); });
    expect(starts()).toBe(1);
    act(() => { result.current.actions.retry?.(); });
    expect(starts()).toBe(2);
  });

  it('reasserts auction matchmaking search after a socket reconnect while queued', () => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      autoStart: true,
      matchmakingMode: 'search',
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      result.current.actions.startGame();
      socketMock.trigger('auction:search_start', {
        searchId: 'search-1',
        locale: 'en',
        queuedUserCount: 1,
        seatsNeeded: 2,
        fallbackAt: '2026-06-20T10:00:12.000Z',
      });
    });

    expect(socketMock.emit.mock.calls.filter(([event]) => event === 'auction:search_start')).toHaveLength(1);

    act(() => {
      socketMock.socket.connected = false;
      socketMock.trigger('disconnect');
      socketMock.socket.connected = true;
      socketMock.trigger('connect');
    });

    expect(socketMock.emit.mock.calls.filter(([event]) => event === 'auction:search_start')).toHaveLength(2);
    // It names the search it resumes: one cancelled meanwhile in another tab is not brought back.
    expect(socketMock.emit.mock.calls.filter(([event]) => event === 'auction:search_start').map(([, payload]) => payload.searchId)).toEqual([undefined, 'search-1']);
  });

  it('does not start a duplicate match when reconnect hydration arrives first', () => {
    vi.useFakeTimers();

    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      socketMock.trigger('auction:state', {
        matchId: 'match-1',
        state: matchState(),
        stateVersion: 1,
      });
    });
    expect(result.current.matchId).toBe('match-1');

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:start_ai_match', { locale: 'en', formation: '2-2-2' });
  });

  it('hydrates updated state after reconnect without starting a duplicate match', () => {
    vi.useFakeTimers();

    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      socketMock.trigger('auction:match_started', {
        matchId: 'match-1',
        locale: 'en',
        state: matchState(),
      });
    });
    expect(result.current.matchId).toBe('match-1');

    act(() => {
      socketMock.socket.connected = false;
      socketMock.trigger('disconnect');
    });
    expect(result.current.status).toBe('connecting');

    act(() => {
      socketMock.socket.connected = true;
      socketMock.trigger('connect');
      socketMock.trigger('auction:state', {
        matchId: 'match-1',
        state: matchState({
          version: 2,
          phase: 'bidding',
          currentRound: round({
            currentTurnSeatId: 'seat-bot-1',
            turnEndsAt: '2026-06-20T10:00:08.000Z',
          }),
        }),
        stateVersion: 2,
      });
      vi.advanceTimersByTime(500);
    });

    expect(result.current.status).toBe('playing');
    expect(result.current.state?.phase).toBe('bidding');
    expect(result.current.state?.currentRound?.currentTurnId).toBe('seat-bot-1');
    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:start_ai_match', { locale: 'en', formation: '2-2-2' });
  });

  it('applies auction pause state and clears it on resume hydration', () => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    const pausedState = matchState({
      version: 2,
      phase: 'bidding',
      currentRound: round({
        currentTurnSeatId: 'seat-human',
        turnEndsAt: '2026-06-20T10:00:30.000Z',
      }),
    });

    act(() => {
      socketMock.trigger('auction:paused', {
        matchId: 'match-1',
        seatId: 'seat-human',
        userId: 'user-1',
        pauseUntil: '2026-06-20T10:00:30.000Z',
        graceMs: 30_000,
        remainingReconnects: 2,
        reason: 'disconnect',
        state: pausedState,
        stateVersion: 2,
        serverNow: '2026-06-20T10:00:00.000Z',
      });
    });

    expect(result.current.state?.phase).toBe('bidding');
    expect(result.current.state?.currentRound?.currentTurnId).toBe('seat-human');
    expect(result.current.pause).toMatchObject({
      matchId: 'match-1',
      seatId: 'seat-human',
      userId: 'user-1',
      remainingReconnects: 2,
      reason: 'disconnect',
    });

    act(() => {
      socketMock.trigger('auction:resume', {
        matchId: 'match-1',
        seatId: 'seat-human',
        userId: 'user-1',
        reason: 'reconnected',
        state: {
          ...pausedState,
          version: 3,
        },
        stateVersion: 3,
        serverNow: '2026-06-20T10:00:05.000Z',
      });
    });

    expect(result.current.pause).toBeNull();
    expect(result.current.matchId).toBe('match-1');
  });

  it('hydrates match state and blocks duplicate bid/fold emits while a turn action is pending', async () => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      socketMock.trigger('auction:match_started', {
        matchId: 'match-1',
        locale: 'en',
        state: matchState({
          phase: 'bidding',
          currentRound: round({
            currentTurnSeatId: 'seat-human',
            turnEndsAt: new Date(Date.now() + 5_000).toISOString(),
          }),
        }),
      });
    });

    expect(result.current.matchId).toBe('match-1');
    expect(result.current.humanPlayerId).toBe('seat-human');
    expect(result.current.state?.phase).toBe('bidding');

    act(() => {
      result.current.actions.placeBid(25_000_000);
      result.current.actions.placeBid(30_000_000);
      result.current.actions.fold();
    });

    expect(socketMock.emit.mock.calls.filter(([event]) => event === 'auction:bid')).toEqual([
      ['auction:bid', { matchId: 'match-1', amount: 25_000_000 }],
    ]);
    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:fold', {
      matchId: 'match-1',
    });
    expect(result.current.actions.pendingTurnAction).toMatchObject({
      kind: 'bid',
      amount: 25_000_000,
      matchId: 'match-1',
      roundId: 'round-1',
    });

    act(() => {
      socketMock.trigger('auction:bid_accepted', {
        matchId: 'match-1',
        roundId: 'round-1',
        seatId: 'seat-human',
        amount: 25_000_000,
        round: round({
          bids: [{ seatId: 'seat-human', amount: 25_000_000, placedAt: '2026-06-20T10:00:01.000Z' }],
          highestBidderSeatId: 'seat-human',
          highestBid: 25_000_000,
        }),
        stateVersion: 2,
      });
    });

    expect(result.current.actions.pendingTurnAction).toBeNull();

    act(() => {
      result.current.actions.fold();
    });

    expect(socketMock.emit).toHaveBeenCalledWith('auction:fold', {
      matchId: 'match-1',
    });
    expect(result.current.actions.pendingTurnAction).toMatchObject({
      kind: 'fold',
      matchId: 'match-1',
      roundId: 'round-1',
    });

    act(() => {
      socketMock.trigger('auction:error', {
        code: 'auction_not_current_turn',
        message: 'Not your turn',
      });
    });

    expect(result.current.actions.pendingTurnAction).toBeNull();

    act(() => {
      socketMock.trigger('auction:solo_pick_started', {
        matchId: 'match-1',
        stateVersion: 3,
        soloPick: {
          playerSeatId: 'seat-human',
          positionGroup: 'FWD',
          optionA: { type: 'revealed', footballer: { positionGroup: 'FWD', startingPrice: 20_000_000, trueValue: 30_000_000, clues: [], snapshots: [] } },
          optionB: { type: 'mystery', footballer: { positionGroup: 'FWD', startingPrice: 20_000_000, trueValue: 90_000_000, clues: [], snapshots: [] } },
          selectedOption: null,
          startedAt: new Date().toISOString(),
        },
      });
    });

    act(() => {
      result.current.actions.pickSoloOption('B');
      // Rapid double-tap on the same pick must emit exactly once.
      result.current.actions.pickSoloOption('A');
    });

    expect(socketMock.emit).toHaveBeenCalledWith('auction:solo_pick_select', {
      matchId: 'match-1',
      option: 'B',
    });
    expect(socketMock.emit.mock.calls.filter(([event]) => event === 'auction:solo_pick_select')).toHaveLength(1);
  });

  it('converts turn deadlines onto the client clock using the serverNow offset', () => {
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-06-20T10:00:00.000Z'));
    try {
      const { result } = renderHook(() => useRealtimeAuctionMatch({
        enabled: true,
        selfUserId: 'user-1',
        locale: 'en',
        formation: '2-2-2',
        humanAvatarSeed: 'avatar-1',
      }));

      act(() => {
        socketMock.trigger('auction:match_started', {
          matchId: 'match-1',
          locale: 'en',
          // Server is 10s ahead of this client.
          serverNow: '2026-06-20T10:00:10.000Z',
          state: matchState({
            version: 1,
            phase: 'bidding',
            currentRound: round({
              currentTurnSeatId: 'seat-human',
              turnEndsAt: '2026-06-20T10:00:05.000Z',
            }),
          }),
        });
      });

      expect(result.current.state?.phase).toBe('bidding');
      // Server truth: the 10:00:05 deadline already passed on the server
      // clock (server now = 10:00:10). The client-clock conversion must land
      // at/below client-now so the countdown reads zero — not 10 fake seconds.
      expect(result.current.state?.currentRound?.turnEndsAt).toBe(Date.parse('2026-06-20T10:00:00.000Z'));
    } finally {
      nowSpy.mockRestore();
    }
  });

  it('holds the round ui-ready until the intro is confirmed, then acks bidding', async () => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      socketMock.trigger('auction:match_started', {
        matchId: 'match-1',
        locale: 'en',
        state: matchState({
          version: 1,
          phase: 'clue_reveal',
          currentRound: round({ roundId: 'round-1' }),
        }),
      });
    });

    // The round intro is still on screen — acking here would let the server
    // start revealing clues behind it.
    await waitFor(() => expect(result.current.state?.phase).toBe('clue-reveal'));
    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:ui_ready', expect.objectContaining({ phase: 'round' }));

    act(() => {
      result.current.actions.confirmRoundIntro?.();
    });

    await waitFor(() => {
      expect(socketMock.emit).toHaveBeenCalledWith('auction:ui_ready', {
        matchId: 'match-1',
        phase: 'round',
        roundId: 'round-1',
        stateVersion: 1,
      });
    });

    act(() => {
      socketMock.trigger('auction:bidding_started', {
        matchId: 'match-1',
        roundId: 'round-1',
        round: round({
          roundId: 'round-1',
          clueRevealIndex: 3,
          currentTurnSeatId: null,
          turnEndsAt: null,
        }),
        currentTurnSeatId: null,
        turnEndsAt: null,
        stateVersion: 2,
      });
    });

    await waitFor(() => {
      expect(socketMock.emit).toHaveBeenCalledWith('auction:ui_ready', {
        matchId: 'match-1',
        phase: 'bidding',
        roundId: 'round-1',
        stateVersion: 2,
      });
    });

    expect(result.current.state?.phase).toBe('bidding');
  });

  it('still acks the round ui-ready when the intro is fast-forwarded after clues start revealing', async () => {
    // FIX C: the server may reveal clues before this client finishes the round
    // intro. BiddingScreen fast-forwards (skips the intro) and calls
    // confirmRoundIntro on skip — that ack must still release the round gate for
    // the current version, even though clues already advanced the round.
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      socketMock.trigger('auction:match_started', {
        matchId: 'match-1',
        locale: 'en',
        state: matchState({
          version: 1,
          phase: 'clue_reveal',
          currentRound: round({ roundId: 'round-1' }),
        }),
      });
    });

    await waitFor(() => expect(result.current.state?.phase).toBe('clue-reveal'));
    expect(socketMock.emit).not.toHaveBeenCalledWith(
      'auction:ui_ready',
      expect.objectContaining({ phase: 'round' }),
    );

    // A clue is revealed while the intro is still on screen (round advances).
    act(() => {
      socketMock.trigger('auction:clue_revealed', {
        matchId: 'match-1',
        roundId: 'round-1',
        clueIndex: 0,
        clue: 'Scored in a Champions League final',
        round: round({
          roundId: 'round-1',
          clueRevealIndex: 1,
          revealedClues: ['Scored in a Champions League final'],
        }),
        stateVersion: 2,
      });
    });

    // The screen fast-forwards the intro and confirms — the ack must fire for
    // the current (advanced) version so the round gate releases.
    act(() => {
      result.current.actions.confirmRoundIntro?.();
    });

    await waitFor(() => {
      expect(socketMock.emit).toHaveBeenCalledWith('auction:ui_ready', {
        matchId: 'match-1',
        phase: 'round',
        roundId: 'round-1',
        stateVersion: 2,
      });
    });
  });

  it('emits reveal ui-ready only after reveal completion and re-emits after reconnect', async () => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      socketMock.trigger('auction:match_started', {
        matchId: 'match-1',
        locale: 'en',
        state: matchState({
          version: 3,
          phase: 'reveal',
          currentRound: round({
            roundId: 'round-1',
            revealed: true,
            clueRevealIndex: 3,
            winnerSeatId: 'seat-human',
            winningBid: 30_000_000,
            footballer: {
              id: 'card-1',
              name: 'Test Striker',
              positionGroup: 'FWD',
              trueValue: 80_000_000,
              startingPrice: 20_000_000,
              clues: ['clue 1', 'clue 2', 'clue 3'],
              nationality: 'Georgia',
            },
            revealedClues: ['clue 1', 'clue 2', 'clue 3'],
          }),
        }),
      });
    });

    await waitFor(() => {
      expect(result.current.state?.phase).toBe('reveal');
    });
    expect(socketMock.emit).not.toHaveBeenCalledWith('auction:ui_ready', {
      matchId: 'match-1',
      phase: 'reveal',
      roundId: 'round-1',
      stateVersion: 3,
    });

    act(() => {
      result.current.actions.confirmReveal();
    });

    expect(socketMock.emit).toHaveBeenCalledWith('auction:ui_ready', {
      matchId: 'match-1',
      phase: 'reveal',
      roundId: 'round-1',
      stateVersion: 3,
    });
    expect(socketMock.emit.mock.calls.filter(([event, payload]) => (
      event === 'auction:ui_ready' &&
      (payload as { phase?: string }).phase === 'reveal'
    ))).toHaveLength(1);

    act(() => {
      socketMock.socket.connected = false;
      socketMock.trigger('disconnect');
      socketMock.socket.connected = true;
      socketMock.trigger('connect');
    });

    await waitFor(() => {
      expect(socketMock.emit.mock.calls.filter(([event, payload]) => (
        event === 'auction:ui_ready' &&
        (payload as { phase?: string }).phase === 'reveal'
      ))).toHaveLength(2);
    });
  });

  it('applies a server event sequence through reveal and results', () => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      socketMock.trigger('auction:match_started', {
        matchId: 'match-1',
        locale: 'en',
        state: matchState(),
      });
    });

    act(() => {
      socketMock.trigger('auction:clue_revealed', {
        matchId: 'match-1',
        roundId: 'round-1',
        clueIndex: 0,
        clue: 'Scored in a Champions League final',
        round: round({
          clueRevealIndex: 1,
          revealedClues: ['Scored in a Champions League final'],
          footballer: {
            positionGroup: 'FWD',
            startingPrice: 20_000_000,
            clues: ['Scored in a Champions League final'],
          },
        }),
        stateVersion: 2,
      });
    });

    expect(result.current.state?.phase).toBe('clue-reveal');
    expect(result.current.state?.currentRound?.footballer.name).toBe('Mystery Player');
    expect(result.current.state?.currentRound?.clues).toEqual([
      'Scored in a Champions League final',
      '',
      '',
    ]);

    const turnDeadline = new Date(Date.now() + 5_000).toISOString();

    act(() => {
      socketMock.trigger('auction:turn_started', {
        matchId: 'match-1',
        roundId: 'round-1',
        currentTurnSeatId: 'seat-human',
        minBid: 20_000_000,
        maxBid: 1_000_000_000,
        turnEndsAt: turnDeadline,
        round: round({
          clueRevealIndex: 1,
          revealedClues: ['Scored in a Champions League final'],
          currentTurnSeatId: 'seat-human',
          turnEndsAt: turnDeadline,
        }),
        stateVersion: 3,
      });
    });

    expect(result.current.state?.phase).toBe('bidding');
    expect(result.current.state?.currentRound?.currentTurnId).toBe('seat-human');
    expect(result.current.state?.currentRound?.turnEndsAt).toBe(Date.parse(turnDeadline));

    const revealedRound = round({
      revealed: true,
      clueRevealIndex: 3,
      winnerSeatId: 'seat-human',
      winningBid: 70_000_000,
      highestBidderSeatId: 'seat-human',
      highestBid: 70_000_000,
      revealedClues: [
        'Scored in a Champions League final',
        'Won the league with a German club',
        'Moved to England before turning 23',
      ],
      footballer: {
        id: 'card-1',
        clueCardId: 'clue-card-1',
        name: 'Example Forward',
        positionGroup: 'FWD',
        trueValue: 120_000_000,
        startingPrice: 20_000_000,
        clues: [
          'Scored in a Champions League final',
          'Won the league with a German club',
          'Moved to England before turning 23',
        ],
        imageUrl: 'https://example.com/example-forward.png',
        currentClub: 'Example FC',
        nationality: 'Norway',
      },
    });

    act(() => {
      socketMock.trigger('auction:round_revealed', {
        matchId: 'match-1',
        roundId: 'round-1',
        winnerSeatId: 'seat-human',
        winningBid: 70_000_000,
        round: revealedRound,
        stateVersion: 4,
      });
    });

    expect(result.current.state?.phase).toBe('reveal');
    expect(result.current.state?.currentRound?.footballer).toMatchObject({
      id: 'card-1',
      name: 'Example Forward',
      value: 120_000_000,
      imageUrl: 'https://example.com/example-forward.png',
    });
    expect(result.current.state?.currentRound?.winnerId).toBe('seat-human');

    const finishedState = matchState({
      version: 5,
      phase: 'finished',
      currentRound: null,
      completedRounds: [revealedRound],
      rankings: [{
        seatId: 'seat-human',
        userId: 'user-1',
        displayName: 'You',
        rank: 1,
        isComplete: false,
        totalTrueValue: 120_000_000,
        budgetRemaining: 930_000_000,
        player: player('seat-human', 'You', 'user-1'),
      }],
    });

    act(() => {
      socketMock.trigger('auction:match_finished', {
        matchId: 'match-1',
        rankings: finishedState.rankings,
        winnerSeatId: 'seat-human',
        state: finishedState,
        stateVersion: 5,
      });
    });

    expect(result.current.status).toBe('finished');
    expect(result.current.state?.phase).toBe('results');
    expect(result.current.state?.completedRounds).toHaveLength(1);
  });

  it('soft-reconnects after a state-version gap so backend hydration can repair state', () => {
    vi.useFakeTimers();

    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      socketMock.trigger('auction:match_started', {
        matchId: 'match-1',
        locale: 'en',
        state: matchState({ version: 1 }),
      });
    });

    act(() => {
      socketMock.trigger('auction:bid_accepted', {
        matchId: 'match-1',
        roundId: 'round-1',
        seatId: 'seat-human',
        amount: 40_000_000,
        round: round({
          bids: [{ seatId: 'seat-human', amount: 40_000_000, placedAt: '2026-06-20T10:00:01.000Z' }],
          highestBidderSeatId: 'seat-human',
          highestBid: 40_000_000,
        }),
        stateVersion: 4,
      });
    });

    expect(result.current.versionGapDetected).toBe(true);
    expect(reconnectSocketMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(reconnectSocketMock).toHaveBeenCalledTimes(1);

    act(() => {
      socketMock.trigger('auction:state', {
        matchId: 'match-1',
        state: matchState({
          version: 5,
          phase: 'bidding',
          currentRound: round({
            bids: [{ seatId: 'seat-human', amount: 40_000_000, placedAt: '2026-06-20T10:00:01.000Z' }],
            highestBidderSeatId: 'seat-human',
            highestBid: 40_000_000,
          }),
        }),
        stateVersion: 5,
      });
    });

    expect(result.current.versionGapDetected).toBe(false);
  });

  it('only reconnects for authoritative hydration on tab focus when the socket is stale', () => {
    let visibilityState: DocumentVisibilityState = 'hidden';
    const visibilitySpy = vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibilityState);
    try {
      const { result } = renderHook(() => useRealtimeAuctionMatch({
        enabled: true,
        selfUserId: 'user-1',
        locale: 'en',
        formation: '2-2-2',
        humanAvatarSeed: 'avatar-1',
      }));

      act(() => {
        socketMock.trigger('auction:match_started', {
          matchId: 'match-1',
          locale: 'en',
          state: matchState({
            version: 1,
            phase: 'bidding',
            currentRound: round({ currentTurnSeatId: 'seat-human' }),
          }),
        });
      });

      expect(result.current.matchId).toBe('match-1');

      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(reconnectSocketMock).not.toHaveBeenCalled();

      act(() => {
        visibilityState = 'visible';
        document.dispatchEvent(new Event('visibilitychange'));
      });

      expect(reconnectSocketMock).not.toHaveBeenCalled();

      act(() => {
        socketMock.socket.connected = false;
        socketMock.trigger('disconnect');
        visibilityState = 'hidden';
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(reconnectSocketMock).not.toHaveBeenCalled();

      act(() => {
        visibilityState = 'visible';
        document.dispatchEvent(new Event('visibilitychange'));
      });

      expect(reconnectSocketMock).toHaveBeenCalledTimes(1);
    } finally {
      visibilitySpy.mockRestore();
    }
  });

  it('keeps the current state and reconnects when a malformed event would break adaptation', async () => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    act(() => {
      socketMock.trigger('auction:match_started', {
        matchId: 'match-1',
        locale: 'en',
        state: matchState({
          version: 1,
          phase: 'bidding',
          currentRound: round({
            currentTurnSeatId: 'seat-human',
            foldedSeatIds: [],
          }),
        }),
      });
    });

    expect(result.current.state?.phase).toBe('bidding');
    expect(result.current.state?.currentRound?.foldedIds).toEqual([]);

    act(() => {
      socketMock.trigger('auction:turn_started', {
        matchId: 'match-1',
        roundId: 'round-1',
        currentTurnSeatId: 'seat-human',
        minBid: 20_000_000,
        maxBid: 1_000_000_000,
        turnEndsAt: null,
        round: {
          ...round({
            currentTurnSeatId: 'seat-human',
          }),
          foldedSeatIds: undefined,
        } as unknown as PublicAuctionRoundState,
        stateVersion: 2,
      });
    });

    await waitFor(() => {
      expect(reconnectSocketMock).toHaveBeenCalled();
    });

    expect(result.current.state?.phase).toBe('bidding');
    expect(result.current.state?.currentRound?.foldedIds).toEqual([]);
    expect(result.current.error).toBe('Auction state changed unexpectedly. Reconnecting.');
    expect(loggerWarnMock).toHaveBeenCalledWith(
      'Auction realtime event application failed; reconnecting for state repair',
      expect.objectContaining({
        eventType: 'turn_started',
        message: expect.any(String),
      }),
    );
    expect(loggerWarnMock.mock.calls[0]?.[1]).not.toHaveProperty('payload');
  });

  it('does not ack ui_ready or reconnect once this player is forfeited', () => {
    const { result } = renderHook(() => useRealtimeAuctionMatch({
      enabled: true,
      selfUserId: 'user-1',
      locale: 'en',
      formation: '2-2-2',
      humanAvatarSeed: 'avatar-1',
    }));

    const forfeitedSeats = [
      { ...player('seat-human', 'You', 'user-1'), forfeited: true },
      player('seat-bot-1', 'Bot 1', null),
      player('seat-bot-2', 'Bot 2', null),
    ];

    act(() => {
      socketMock.trigger('auction:player_forfeited', {
        matchId: 'match-1',
        seatId: 'seat-human',
        userId: 'user-1',
        reason: 'reconnect_limit',
        state: matchState({
          version: 2,
          phase: 'bidding',
          seats: forfeitedSeats,
          currentRound: round({ currentTurnSeatId: 'seat-bot-1' }),
        }),
        stateVersion: 2,
        serverNow: '2026-06-20T10:00:05.000Z',
      });
    });

    expect(result.current.selfForfeited).toBe(true);
    socketMock.emit.mockClear();
    reconnectSocketMock.mockClear();

    // Further state (including a reveal that would normally be acked) must not
    // produce any ui_ready ack from the now-spectating forfeited client.
    act(() => {
      socketMock.trigger('auction:state', {
        matchId: 'match-1',
        state: matchState({
          version: 3,
          phase: 'reveal',
          seats: forfeitedSeats,
          currentRound: round({
            roundId: 'round-1',
            revealed: true,
            clueRevealIndex: 3,
            winnerSeatId: 'seat-bot-1',
            winningBid: 30_000_000,
            revealedClues: ['clue 1', 'clue 2', 'clue 3'],
          }),
        }),
        stateVersion: 3,
      });
      result.current.actions.confirmReveal();
    });

    expect(result.current.state?.phase).toBe('reveal');
    expect(socketMock.emit).not.toHaveBeenCalledWith(
      'auction:ui_ready',
      expect.anything(),
    );

    // A reconnect cycle must not re-trigger any ui_ready storm either.
    act(() => {
      socketMock.socket.connected = false;
      socketMock.trigger('disconnect');
      socketMock.socket.connected = true;
      socketMock.trigger('connect');
    });

    expect(socketMock.emit).not.toHaveBeenCalledWith(
      'auction:ui_ready',
      expect.anything(),
    );
  });
});
