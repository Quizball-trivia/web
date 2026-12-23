import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FootballGridState } from '@/lib/realtime/socket.types';
import { useFootballGridStore } from '@/stores/footballGrid.store';

const socket = vi.hoisted(() => ({
  connected: true,
  emit: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
}));

vi.mock('@/lib/realtime/useRealtimeConnection', () => ({
  useRealtimeConnection: () => socket,
  useRealtimeMatchSocket: () => socket,
}));

const reload = vi.hoisted(() => ({ next: false }));
vi.mock('@/lib/realtime/pageReload', () => ({ takePageReload: () => { const was = reload.next; reload.next = false; return was; } }));

import { useRealtimeFootballGrid } from '../useRealtimeFootballGrid';

function state(overrides: Partial<FootballGridState> = {}): FootballGridState {
  const criterion = (id: string) => ({ id, key: id, family: 'club' as const, labelEn: id, labelKa: id, assetKey: null, difficulty: 'normal' as const });
  return {
    matchId: 'match-1',
    status: 'handoff',
    phase: 'handoff',
    board: { boardId: 'board-1', boardVersion: 1, checksum: 'checksum', rows: [criterion('r1'), criterion('r2'), criterion('r3')], columns: [criterion('c1'), criterion('c2'), criterion('c3')] },
    players: [
      { userId: 'self', seat: 1, isBot: false, handoffAcknowledged: false, ready: false, noActionTimeouts: 0, pauseBudgetRemainingMs: 30_000 },
      { userId: 'rival', seat: 2, isBot: false, handoffAcknowledged: false, ready: false, noActionTimeouts: 0, pauseBudgetRemainingMs: 30_000 },
    ],
    openerUserId: 'self',
    currentPlayerUserId: null,
    winnerUserId: null,
    turnNumber: 0,
    stateVersion: 1,
    claims: [],
    phaseDeadlineAt: new Date(Date.now() + 10_000).toISOString(),
    turnDeadlineAt: null,
    turnRemainingMs: null,
    pausedAt: null,
    pausedFromPhase: null,
    reconnectDeadlineAt: null,
    completionReason: null,
    ...overrides,
  };
}

describe('useRealtimeFootballGrid', () => {
  beforeEach(() => {
    socket.connected = true;
    socket.emit.mockClear();
    socket.on.mockClear();
    socket.off.mockClear();
    useFootballGridStore.getState().clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(['queue', 'practice_bot'] as const)('a %s search refused over another match is reported once and never sent again', async (startMode) => {
    const { result } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en', startMode }));
    const sent = startMode === 'queue' ? 'grid:search_start' : 'grid:practice_bot_start';
    await waitFor(() => expect(socket.emit).toHaveBeenCalledWith(sent, expect.anything()));
    const handler = (name: string) => socket.on.mock.calls.filter(([event]) => event === name).at(-1)![1] as (payload?: unknown) => void;
    act(() => handler('session:blocked')({ operation: 'auction:search_start', reason: 'ACTIVE_MATCH' }));
    expect(result.current.refused).toBe(false);
    act(() => handler('session:blocked')({ operation: sent, reason: 'ACTIVE_MATCH' }));
    expect(result.current.refused).toBe(true);
    socket.emit.mockClear();
    act(() => handler('connect')());
    expect(socket.emit).not.toHaveBeenCalledWith(sent, expect.anything());
    act(() => result.current.actions.startSearch());
    expect(result.current.refused).toBe(false);
  });

  describe('a search refused while the player waits in a friend room', () => {
    const inRoom = { operation: 'grid:search_start', reason: 'QUEUE_UNAVAILABLE', message: 'Try again', stateSnapshot: { waitingLobbyId: 'room-1', primaryLobbyStatus: 'waiting', activeMatchId: null } };
    const handler = (name: string) => socket.on.mock.calls.filter(([event]) => event === name).at(-1)![1] as (payload?: unknown) => void;
    // The server sends its error beside the refusal; the app's own socket handler puts it in the store.
    const serverError = () => useFootballGridStore.getState().setError({ code: 'GRID_QUEUE_UNAVAILABLE', message: 'You are already in a lobby' });
    const open = async (resume: boolean) => {
      reload.next = resume;
      const view = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
      await waitFor(() => expect(socket.emit).toHaveBeenLastCalledWith('grid:search_start', resume ? expect.objectContaining({ resume: true }) : expect.not.objectContaining({ resume: true })));
      return view.result;
    };

    it.each(['before', 'after'])('after a reload it leads to Play and leaves no error behind (the error comes %s the refusal)', async (order) => {
      const result = await open(true);
      act(() => {
        if (order === 'before') serverError();
        handler('session:blocked')(inRoom);
        if (order === 'after') serverError();
      });
      expect([result.current.refused, useFootballGridStore.getState().error]).toEqual([true, null]);
    });

    it('leaves no error behind when the page is gone before the error comes', async () => {
      reload.next = true;
      const { unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
      await waitFor(() => expect(socket.emit).toHaveBeenCalledWith('grid:search_start', expect.anything()));
      act(() => handler('session:blocked')(inRoom));
      unmount();
      act(serverError);
      expect(useFootballGridStore.getState().error).toBeNull();
    });

    it.each(['before', 'after'])('skips that error once, not a second one (it came %s the refusal)', async (order) => {
      const result = await open(true);
      if (order === 'before') act(serverError);
      act(() => handler('session:blocked')(inRoom));
      if (order === 'after') act(serverError);
      expect(result.current.error).toBeNull();
      act(serverError);
      expect(result.current.error?.code).toBe('GRID_QUEUE_UNAVAILABLE');
    });

    it('waits for it five seconds, no longer', async () => {
      const result = await open(true);
      act(() => handler('session:blocked')(inRoom));
      const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 5_001);
      act(serverError);
      now.mockRestore();
      expect(result.current.error?.code).toBe('GRID_QUEUE_UNAVAILABLE');
    });

    it('a search opened right after shows its own error', async () => {
      const first = await open(true);
      act(() => handler('session:blocked')(inRoom));
      expect(first.current.refused).toBe(true);
      cleanup();
      const second = await open(false);
      act(serverError);
      expect(second.current.error?.code).toBe('GRID_QUEUE_UNAVAILABLE');
    });

    it('hides no other error, and none of a search pressed afterwards', async () => {
      const result = await open(true);
      act(() => handler('session:blocked')(inRoom));
      act(() => useFootballGridStore.getState().setError({ code: 'GRID_RATE_LIMITED', message: 'Slow down' }));
      expect(result.current.error?.code).toBe('GRID_RATE_LIMITED');
      act(() => result.current.actions.startSearch());
      act(serverError);
      expect(result.current.error?.code).toBe('GRID_QUEUE_UNAVAILABLE');
    });

    it('a room whose game is running leads to Play too', async () => {
      const result = await open(true);
      act(() => handler('session:blocked')({ ...inRoom, stateSnapshot: { ...inRoom.stateSnapshot, primaryLobbyStatus: 'active' } }));
      expect([result.current.refused, result.current.error]).toEqual([true, null]);
    });

    it('after a reconnect it leads to Play', async () => {
      const result = await open(false);
      act(() => handler('connect')());
      act(() => handler('session:blocked')(inRoom));
      expect([result.current.refused, result.current.error]).toEqual([true, null]);
    });

    it.each([
      ['a pressed search', false, {}],
      ['no room at all', true, { waitingLobbyId: null, primaryLobbyStatus: null }],
    ])('%s shows why instead', async (_name, resume, snapshot) => {
      const result = await open(resume);
      act(() => handler('session:blocked')({ ...inRoom, stateSnapshot: { ...inRoom.stateSnapshot, ...snapshot } }));
      expect([result.current.refused, result.current.error?.code]).toEqual([false, 'GRID_QUEUE_UNAVAILABLE']);
    });
  });

  it('a search the server could not check is an error with a retry, not a match elsewhere', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    act(() => { vi.advanceTimersByTime(500); });
    const starts = () => socket.emit.mock.calls.filter(([event]) => event === 'grid:search_start').length;
    const handler = (name: string) => socket.on.mock.calls.filter(([event]) => event === name).at(-1)![1] as (payload?: unknown) => void;
    act(() => handler('session:blocked')({ operation: 'grid:search_start', reason: 'QUEUE_UNAVAILABLE', message: 'Try again' }));
    expect([result.current.refused, result.current.error?.code]).toEqual([false, 'GRID_QUEUE_UNAVAILABLE']);
    act(() => { handler('connect')(); vi.advanceTimersByTime(5_000); });
    expect(starts()).toBe(1);
    act(() => result.current.actions.startSearch());
    expect([starts(), result.current.error]).toEqual([2, null]);
  });

  it('a start the server answered with an error is not sent again by a reconnect', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    act(() => { vi.advanceTimersByTime(500); });
    const starts = () => socket.emit.mock.calls.filter(([event]) => event === 'grid:search_start').length;
    act(() => useFootballGridStore.getState().setError({ code: 'GRID_RATE_LIMITED', message: 'Later' }));
    act(() => { (socket.on.mock.calls.filter(([event]) => event === 'connect').at(-1)![1] as () => void)(); });
    expect(starts()).toBe(1);
    act(() => result.current.actions.startSearch());
    expect(starts()).toBe(2);
  });

  describe('a search this page did not press', () => {
    const starts = () => socket.emit.mock.calls.filter(([event]) => event === 'grid:search_start').map(([, payload]) => (payload as { resume?: boolean }).resume);
    const say = (payload: object) => act(() => useFootballGridStore.getState().setSearchState(payload as never));
    const open = () => renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));

    it('followed from another tab: a reconnect only resumes it', () => {
      vi.useFakeTimers();
      say({ state: 'searching', searchId: 's1', queuedAt: new Date().toISOString() });
      open();
      act(() => { vi.advanceTimersByTime(500); });
      expect(starts()).toEqual([]);
      act(() => { (socket.on.mock.calls.filter(([event]) => event === 'connect').at(-1)![1] as () => void)(); });
      expect(starts()).toEqual([true]);
    });

    it('followed, then ended there (a friend room was joined): not started again, and the screen lets go', () => {
      vi.useFakeTimers();
      say({ state: 'searching', searchId: 's1', queuedAt: new Date().toISOString() });
      const { result } = open();
      say({ state: 'idle', searchId: 's1' });
      act(() => { vi.advanceTimersByTime(500); });
      expect([starts(), result.current.refused]).toEqual([[], false]);
      act(() => { vi.advanceTimersByTime(1_500); });
      expect([starts(), result.current.refused]).toEqual([[], true]);
    });

    it('resumed after a reconnect, then cancelled in the other tab: the screen lets go and nothing starts again', () => {
      vi.useFakeTimers();
      const connect = () => act(() => { (socket.on.mock.calls.filter(([event]) => event === 'connect').at(-1)![1] as () => void)(); });
      const { result } = open();
      act(() => { vi.advanceTimersByTime(500); });
      say({ state: 'searching', searchId: 's1', queuedAt: new Date().toISOString() });
      connect();
      say({ state: 'searching', searchId: 's1', queuedAt: new Date().toISOString() });
      say({ state: 'idle', searchId: 's1' });
      act(() => { vi.advanceTimersByTime(1_500); });
      expect(result.current.refused).toBe(true);
      const sent = starts().length;
      connect();
      expect(starts()).toHaveLength(sent);
    });

    it('cancelled in the other tab while this one was offline: it names its search, and the answer lets the screen go', () => {
      vi.useFakeTimers();
      const connect = () => act(() => { (socket.on.mock.calls.filter(([event]) => event === 'connect').at(-1)![1] as () => void)(); });
      const { result } = open();
      act(() => { vi.advanceTimersByTime(500); });
      expect(socket.emit.mock.calls.filter(([event]) => event === 'grid:search_start').at(-1)![1]).not.toHaveProperty('searchId');
      say({ state: 'searching', searchId: 's1', queuedAt: new Date().toISOString() });
      connect();
      expect(socket.emit.mock.calls.filter(([event]) => event === 'grid:search_start').at(-1)![1]).toMatchObject({ resume: true, searchId: 's1' });
      say({ state: 'idle', searchId: 's1' });
      act(() => { vi.advanceTimersByTime(1_500); });
      expect(result.current.refused).toBe(true);
    });

    it('followed after its own was refused, then cancelled there: the screen lets go', () => {
      vi.useFakeTimers();
      const { result } = open();
      act(() => { vi.advanceTimersByTime(500); });
      act(() => (socket.on.mock.calls.filter(([event]) => event === 'session:blocked').at(-1)![1] as (payload: unknown) => void)({ operation: 'grid:search_start', reason: 'QUEUE_UNAVAILABLE', message: 'x' }));
      say({ state: 'searching', searchId: 's2', queuedAt: new Date().toISOString() });
      expect([result.current.refused, result.current.error]).toEqual([false, null]);
      say({ state: 'idle', searchId: 's2' });
      act(() => { vi.advanceTimersByTime(3_000); });
      expect([starts(), result.current.refused]).toEqual([[undefined], true]);
    });

    it('gone before the reloaded page asked for it: the screen lets go', () => {
      vi.useFakeTimers();
      reload.next = true;
      const { result } = open();
      act(() => { vi.advanceTimersByTime(500); });
      expect(starts()).toEqual([true]);
      say({ state: 'idle', searchId: 's1' });
      say({ state: 'idle', searchId: null });
      act(() => { vi.advanceTimersByTime(3_000); });
      expect(result.current.refused).toBe(true);
    });

    it('the end of an older search is no answer to a new press', () => {
      vi.useFakeTimers();
      const { result } = open();
      act(() => { vi.advanceTimersByTime(500); });
      say({ state: 'idle', searchId: 's-old' });
      act(() => { vi.advanceTimersByTime(3_000); });
      expect(result.current.refused).toBe(false);
      act(() => { (socket.on.mock.calls.filter(([event]) => event === 'connect').at(-1)![1] as () => void)(); });
      expect(starts()).toHaveLength(2);
    });

    it('ended with a reason: the reason stays on screen', () => {
      vi.useFakeTimers();
      const { result } = open();
      say({ state: 'searching', searchId: 's1', queuedAt: new Date().toISOString() });
      say({ state: 'idle', searchId: 's1' });
      act(() => useFootballGridStore.getState().setError({ code: 'GRID_QUEUE_UNAVAILABLE', message: 'x' }));
      act(() => { vi.advanceTimersByTime(3_000); });
      expect(result.current.refused).toBe(false);
    });

    it('the connection drops before a new press is answered: it does not ask for the search before', () => {
      vi.useFakeTimers();
      open();
      act(() => { vi.advanceTimersByTime(500); });
      say({ state: 'idle', searchId: 'old' });
      act(() => { (socket.on.mock.calls.filter(([event]) => event === 'connect').at(-1)![1] as () => void)(); });
      const last = socket.emit.mock.calls.filter(([event]) => event === 'grid:search_start').at(-1)![1];
      expect(last).toMatchObject({ resume: true });
      expect(last).not.toHaveProperty('searchId');
    });

    it('told twice that it ended (the cancel, and the answer to its resume): the screen still lets go', () => {
      vi.useFakeTimers();
      const { result } = open();
      say({ state: 'searching', searchId: 's1', queuedAt: new Date().toISOString() });
      say({ state: 'idle', searchId: 's1' });
      act(() => { vi.advanceTimersByTime(300); });
      say({ state: 'idle', searchId: 's1' });
      act(() => { vi.advanceTimersByTime(3_000); });
      expect(result.current.refused).toBe(true);
    });

    it('a reconnect while its cancelled search is on the way out asks for nothing back', () => {
      vi.useFakeTimers();
      say({ state: 'searching', searchId: 's1', queuedAt: new Date().toISOString() });
      act(() => useFootballGridStore.getState().requestSearchCancellation('s1'));
      open();
      act(() => { (socket.on.mock.calls.filter(([event]) => event === 'connect').at(-1)![1] as () => void)(); });
      expect(starts()).toEqual([]);
      say({ state: 'idle', searchId: 's1' });
      act(() => { vi.advanceTimersByTime(3_000); });
      expect(starts()).toEqual([undefined]);
    });

    it('its own cancelled search still on the way out: opening the page again searches', () => {
      vi.useFakeTimers();
      say({ state: 'searching', searchId: 's1', queuedAt: new Date().toISOString() });
      act(() => useFootballGridStore.getState().requestSearchCancellation());
      const { result } = open();
      say({ state: 'idle', searchId: 's1' });
      act(() => { vi.advanceTimersByTime(3_000); });
      expect([starts(), result.current.refused]).toEqual([[undefined], false]);
    });

    it('after a reload the page resumes; the next start is a press again', () => {
      vi.useFakeTimers();
      reload.next = true;
      const { result } = open();
      act(() => { vi.advanceTimersByTime(500); });
      act(() => result.current.actions.startSearch());
      expect(starts()).toEqual([true, undefined]);
    });
  });

  it('a match being set up is waited for: the search stays and asks again', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    act(() => { vi.advanceTimersByTime(500); });
    const starts = () => socket.emit.mock.calls.filter(([event]) => event === 'grid:search_start').length;
    expect(starts()).toBe(1);
    const blocked = socket.on.mock.calls.filter(([event]) => event === 'session:blocked').at(-1)![1] as (payload?: unknown) => void;
    act(() => blocked({ operation: 'grid:search_start', reason: 'ACTIVE_MATCH', matchStarting: true }));
    expect(result.current.refused).toBe(false);
    act(() => { vi.advanceTimersByTime(3_000); });
    expect([result.current.refused, starts()]).toEqual([false, 2]);
  });

  it('a start refused while its retry was waiting is not sent again', () => {
    vi.useFakeTimers();
    renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    act(() => { vi.advanceTimersByTime(3_000); });
    const starts = () => socket.emit.mock.calls.filter(([event]) => event === 'grid:search_start').length;
    const handler = (name: string) => socket.on.mock.calls.filter(([event]) => event === name).at(-1)![1] as (payload?: unknown) => void;
    act(() => handler('session:blocked')({ operation: 'grid:search_start', reason: 'ACTIVE_MATCH', matchStarting: true }));
    act(() => handler('connect')());
    expect(starts()).toBe(2);
    act(() => useFootballGridStore.getState().setError({ code: 'GRID_UNAVAILABLE', message: 'x' }));
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(starts()).toBe(2);
  });

  it('a search the server cannot take back after a reconnect ends with its reason', () => {
    vi.useFakeTimers();
    renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    act(() => { vi.advanceTimersByTime(3_000); });
    act(() => useFootballGridStore.getState().setSearchState({ state: 'searching', searchId: 's1' }));
    const connect = () => act(() => (socket.on.mock.calls.filter(([event]) => event === 'connect').at(-1)![1] as () => void)());
    const starts = () => socket.emit.mock.calls.filter(([event]) => event === 'grid:search_start').length;
    // An error that answers no start leaves the search alone.
    act(() => useFootballGridStore.getState().setError({ code: 'RATE_LIMITED', message: 'x' }));
    expect(useFootballGridStore.getState().search.state).toBe('searching');
    connect();
    act(() => useFootballGridStore.getState().setSearchState({ state: 'searching', searchId: 's1' }));
    expect(useFootballGridStore.getState().search.state).toBe('searching');
    connect();
    act(() => useFootballGridStore.getState().setError({ code: 'GRID_QUEUE_UNAVAILABLE', message: 'x' }));
    expect([useFootballGridStore.getState().search.state, useFootballGridStore.getState().error?.code]).toEqual(['idle', 'GRID_QUEUE_UNAVAILABLE']);
    const sent = starts();
    connect();
    expect(starts()).toBe(sent);
  });

  it('a search followed on the Rejoin screen is resumed, never pressed anew', () => {
    renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en', autoStart: false }));
    act(() => useFootballGridStore.getState().setSearchState({ state: 'searching', searchId: 's1' }));
    act(() => (socket.on.mock.calls.filter(([event]) => event === 'connect').at(-1)![1] as () => void)());
    expect(socket.emit).toHaveBeenLastCalledWith('grid:search_start', expect.objectContaining({ resume: true, searchId: 's1' }));
  });

  it('a cancel nobody answered does not call off the next search', async () => {
    useFootballGridStore.getState().requestSearchCancellation();
    renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    await waitFor(() => expect(socket.emit).toHaveBeenCalledWith('grid:search_start', expect.anything()));
    expect(useFootballGridStore.getState().searchCancellationPending).toBe(false);
  });

  it('asks for an immediate bot match in practice mode and re-emits the same command on reconnect', async () => {
    const { unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'guest', locale: 'en', startMode: 'practice_bot' }));

    await waitFor(() => expect(socket.emit).toHaveBeenCalledWith('grid:practice_bot_start', { locale: 'en', theme: 'european' }));
    expect(socket.emit).not.toHaveBeenCalledWith('grid:search_start', expect.anything());

    // Reconnect while still searching: the practice command is retried, never the queue one.
    act(() => useFootballGridStore.setState((current) => ({ search: { ...current.search, state: 'searching', searchId: 'practice-1' } })));
    socket.emit.mockClear();
    const connectHandler = socket.on.mock.calls.filter(([event]) => event === 'connect').at(-1)?.[1] as (() => void) | undefined;
    act(() => connectHandler?.());
    // Not a new press: a room joined in another tab meanwhile must survive it.
    expect(socket.emit).toHaveBeenCalledWith('grid:practice_bot_start', { locale: 'en', theme: 'european', resume: true, searchId: 'practice-1' });
    expect(socket.emit).not.toHaveBeenCalledWith('grid:search_start', expect.anything());
    unmount();
  });

  it('starts a fresh search when a matched search is left over from a finished match', async () => {
    useFootballGridStore.setState({ search: { state: 'matched', searchId: null }, state: null });
    const { unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    await waitFor(() => expect(socket.emit).toHaveBeenCalledWith('grid:search_start', { locale: 'en', theme: 'european' }));
    unmount();
  });

  it('keeps the delayed start when a result is redelivered during the stale-result window', () => {
    vi.useFakeTimers();
    const terminal = state({ phase: 'terminal', status: 'completed' as never, stateVersion: 5 });
    useFootballGridStore.setState({ state: terminal, completed: { matchId: 'match-1', state: terminal } as never });
    const { unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    act(() => { vi.advanceTimersByTime(100); });
    act(() => useFootballGridStore.setState({ completed: { matchId: 'match-1', state: { ...terminal, stateVersion: 6 } } as never }));
    act(() => { vi.advanceTimersByTime(300); });
    expect(socket.emit).toHaveBeenCalledWith('grid:search_start', { locale: 'en', theme: 'european' });
    unmount();
  });

  const searchStarts = () => socket.emit.mock.calls.filter(([event]) => event === 'grid:search_start').length;

  it('does not queue a new match by itself when a resumed match ends', () => {
    vi.useFakeTimers();
    useFootballGridStore.setState({ search: { state: 'matched', searchId: null }, state: state({ phase: 'turn' as never, status: 'active' as never }) });
    const { unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    const terminal = state({ phase: 'terminal', status: 'completed' as never, stateVersion: 9 });
    act(() => useFootballGridStore.setState({ state: terminal, completed: { matchId: 'match-1', state: terminal } as never }));
    act(() => { vi.advanceTimersByTime(1_000); });
    expect(searchStarts()).toBe(0);
    unmount();
  });

  it('does not start another search when a running search moves to pairing', () => {
    useFootballGridStore.setState({ search: { state: 'searching', searchId: 's-1' } });
    const { unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    act(() => useFootballGridStore.setState({ search: { state: 'pairing', searchId: 's-1' } }));
    expect(searchStarts()).toBe(0);
    unmount();
  });

  it('keeps a match found during the stale-result window', () => {
    vi.useFakeTimers();
    const terminal = state({ phase: 'terminal', status: 'completed' as never, stateVersion: 5 });
    useFootballGridStore.setState({ state: terminal, completed: { matchId: 'match-1', state: terminal } as never });
    const { unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    const handoff = state({ matchId: 'match-2' });
    act(() => useFootballGridStore.setState({ state: handoff, completed: null, search: { state: 'matched', searchId: null } }));
    act(() => { vi.advanceTimersByTime(300); });
    expect(useFootballGridStore.getState().state?.matchId).toBe('match-2');
    expect(searchStarts()).toBe(0);
    unmount();
  });

  it('sends one search when the player presses Play again during the stale-result window', () => {
    vi.useFakeTimers();
    const terminal = state({ phase: 'terminal', status: 'completed' as never, stateVersion: 5 });
    useFootballGridStore.setState({ state: terminal, completed: { matchId: 'match-1', state: terminal } as never });
    const { result, unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    act(() => result.current.actions.startSearch());
    act(() => { vi.advanceTimersByTime(300); });
    expect(searchStarts()).toBe(1);
    unmount();
  });

  it('does not search after the player cancels during the stale-result window', () => {
    vi.useFakeTimers();
    const terminal = state({ phase: 'terminal', status: 'completed' as never, stateVersion: 5 });
    useFootballGridStore.setState({ state: terminal, completed: { matchId: 'match-1', state: terminal } as never });
    const { result, unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    act(() => result.current.actions.cancelSearch());
    act(() => { vi.advanceTimersByTime(300); });
    expect(searchStarts()).toBe(0);
    unmount();
  });

  it('still starts when disabled and enabled again during the stale-result window', () => {
    vi.useFakeTimers();
    const terminal = state({ phase: 'terminal', status: 'completed' as never, stateVersion: 5 });
    useFootballGridStore.setState({ state: terminal, completed: { matchId: 'match-1', state: terminal } as never });
    const hook = renderHook(({ on }: { on: boolean }) => useRealtimeFootballGrid({ enabled: on, selfUserId: 'self', locale: 'en' }), { initialProps: { on: true } });
    hook.rerender({ on: false });
    hook.rerender({ on: true });
    act(() => { vi.advanceTimersByTime(300); });
    expect(searchStarts()).toBe(1);
    hook.unmount();
  });

  it('starts after a stale result under React Strict Mode', () => {
    vi.useFakeTimers();
    const terminal = state({ phase: 'terminal', status: 'completed' as never, stateVersion: 5 });
    useFootballGridStore.setState({ state: terminal, completed: { matchId: 'match-1', state: terminal } as never });
    const { unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }), { wrapper: StrictMode });
    act(() => { vi.advanceTimersByTime(300); });
    expect(searchStarts()).toBe(1);
    unmount();
  });

  it('persists cancellation intent when the player leaves before a searchId arrives', async () => {
    const { result, unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    await waitFor(() => expect(socket.emit).toHaveBeenCalledWith('grid:search_start', { locale: 'en', theme: 'european' }));

    act(() => result.current.actions.cancelSearch());
    expect(useFootballGridStore.getState().searchCancellationPending).toBe(true);
    unmount();
  });

  it('a search cancelled before anything was sent leaves no cancellation behind; one of before a reload does', () => {
    socket.connected = false;
    const open = () => renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    const first = open();
    act(() => first.result.current.actions.cancelSearch());
    expect(socket.emit).not.toHaveBeenCalled();
    expect(useFootballGridStore.getState().searchCancellationPending).toBe(false);
    first.unmount();
    // What a reload leaves: nothing but the mark.
    useFootballGridStore.getState().clear();
    reload.next = true;
    const second = open();
    act(() => second.result.current.actions.cancelSearch());
    expect(useFootballGridStore.getState().searchCancellationPending).toBe(true);
    expect(useFootballGridStore.getState().searchCancellationUntil).toBeLessThan(Date.now() + 6_000);
  });

  it('a cancel is about the search on screen, also while a reconnect is taking it back', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en' }));
    act(() => { vi.advanceTimersByTime(500); });
    act(() => useFootballGridStore.getState().setSearchState({ state: 'searching', searchId: 's1' }));
    act(() => result.current.actions.cancelSearch());
    expect(useFootballGridStore.getState()).toMatchObject({ searchCancellationPending: true, searchCancellationId: 's1' });
    act(() => useFootballGridStore.getState().setSearchState({ state: 'idle', searchId: 's1' }));
    act(() => result.current.actions.startSearch());
    act(() => useFootballGridStore.getState().setSearchState({ state: 'searching', searchId: 's2' }));
    act(() => (socket.on.mock.calls.filter(([event]) => event === 'connect').at(-1)![1] as () => void)());
    act(() => result.current.actions.cancelSearch());
    expect(useFootballGridStore.getState()).toMatchObject({ searchCancellationPending: true, searchCancellationId: 's2' });
  });

  it('acknowledges handoff and loading snapshots with their exact state version', async () => {
    const { unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'ka', autoStart: false }));
    act(() => {
      useFootballGridStore.getState().setMatchFound({
        matchId: 'match-1',
        state: state(),
        opponent: { id: 'rival', username: 'Rival', avatarUrl: null },
        capabilities: { canAddFriend: false, canChallenge: false },
        serverNow: new Date().toISOString(),
      });
    });

    await waitFor(() => expect(socket.emit).toHaveBeenCalledWith('grid:match_found_ack', expect.objectContaining({ matchId: 'match-1', expectedStateVersion: 1 })));

    act(() => {
      useFootballGridStore.getState().setState({
        matchId: 'match-1',
        state: state({
          phase: 'loading',
          status: 'loading',
          stateVersion: 2,
          players: [
            { userId: 'self', seat: 1, isBot: false, handoffAcknowledged: true, ready: false, noActionTimeouts: 0, pauseBudgetRemainingMs: 30_000 },
            { userId: 'rival', seat: 2, isBot: false, handoffAcknowledged: true, ready: false, noActionTimeouts: 0, pauseBudgetRemainingMs: 30_000 },
          ],
        }),
        serverNow: new Date().toISOString(),
      });
    });

    await waitFor(() => expect(socket.emit).toHaveBeenCalledWith('grid:client_ready', expect.objectContaining({ matchId: 'match-1', expectedStateVersion: 2 })));
    unmount();
  });

  it.each(['en'] as const)('submits in %s and pins the authoritative state version', (locale) => {
    const { result, unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale, autoStart: false }));
    act(() => {
      useFootballGridStore.getState().setState({
        matchId: 'match-1',
        state: state({ phase: 'turn', status: 'active', currentPlayerUserId: 'self', stateVersion: 7 }),
        serverNow: new Date().toISOString(),
      });
    });

    let accepted = false;
    act(() => {
      accepted = result.current.actions.submitAnswer(4, '  Thierry Henry  ');
    });

    expect(accepted).toBe(true);
    expect(socket.emit).toHaveBeenCalledWith('grid:submit_answer', expect.objectContaining({
      matchId: 'match-1',
      expectedStateVersion: 7,
      cellIndex: 4,
      text: 'Thierry Henry',
      locale,
    }));
    expect(useFootballGridStore.getState().pendingCommandId).toEqual(expect.any(String));
    unmount();
  });

  it('clears a dropped pending command and resyncs the authoritative match', () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en', autoStart: false }));
    act(() => {
      useFootballGridStore.getState().setState({
        matchId: 'match-1',
        state: state({ phase: 'turn', status: 'active', currentPlayerUserId: 'self', stateVersion: 7 }),
        serverNow: new Date().toISOString(),
      });
    });

    act(() => {
      expect(result.current.actions.pass()).toBe(true);
    });
    expect(useFootballGridStore.getState().pendingCommandId).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(5_000);
    });

    expect(useFootballGridStore.getState().pendingCommandId).toBeNull();
    expect(socket.emit).toHaveBeenCalledWith('grid:resync', { matchId: 'match-1' });
    unmount();
  });
});


describe('Grid ready and handoff retry recovery', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    socket.connected = true;
    socket.emit.mockClear();
    socket.on.mockClear();
    socket.off.mockClear();
    useFootballGridStore.getState().clear();
  });
  afterEach(() => vi.useRealTimers());

  function waiting(phase: 'loading' | 'handoff', version = 3) {
    const snapshot = state({ phase, status: phase, stateVersion: version });
    snapshot.players.forEach((player) => { player.handoffAcknowledged = phase === 'loading'; });
    return { matchId: snapshot.matchId, state: snapshot, serverNow: new Date().toISOString() };
  }

  it.each(['loading'] as const)('retries a transient %s failure with a stable command ID', (phase) => {
    const snapshot = waiting(phase);
    useFootballGridStore.getState().setState(snapshot);
    const hook = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en', autoStart: false }));
    const event = phase === 'loading' ? 'grid:client_ready' : 'grid:match_found_ack';
    const first = socket.emit.mock.calls.find(([name]) => name === event)![1];
    act(() => { useFootballGridStore.getState().setError({ code: 'GRID_PRESENCE_BUSY', message: 'Retry' }); });
    // Same-version resyncs must not keep resetting the retry timer.
    for (let i = 0; i < 4; i++) {
      act(() => {
        vi.advanceTimersByTime(250);
        useFootballGridStore.getState().setState({ ...snapshot, state: { ...snapshot.state } });
      });
    }
    const calls = socket.emit.mock.calls.filter(([name]) => name === event);
    expect(calls).toHaveLength(2);
    expect(calls[1][1]).toEqual(first);
    expect(socket.emit).toHaveBeenCalledWith('grid:resync', { matchId: snapshot.matchId });
    hook.unmount();
    socket.emit.mockClear();
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(socket.emit).not.toHaveBeenCalled();
  });

  it('confirms a result only once the screen is ready to show it', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout'] });
    const finished = state({ status: 'completed', phase: 'terminal', winnerUserId: 'self' });
    useFootballGridStore.getState().setState({ matchId: finished.matchId, state: finished } as never);
    useFootballGridStore.getState().setCompleted({ matchId: finished.matchId, terminalStateVersion: 1, ackToken: 'token-1', state: finished } as never);
    const acks = () => socket.emit.mock.calls.filter(([name]) => name === 'grid:completed_ack');
    const hook = renderHook(
      ({ hold }: { hold: boolean }) => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en', autoStart: false, holdCompletionAck: hold }),
      { initialProps: { hold: true } },
    );
    act(() => { vi.advanceTimersByTime(2_000); });
    expect(acks()).toHaveLength(0);
    hook.rerender({ hold: false });
    act(() => { vi.advanceTimersByTime(50); });
    expect(acks()).toEqual([['grid:completed_ack', { matchId: finished.matchId, terminalStateVersion: 1, ackToken: 'token-1' }]]);
    hook.unmount();
  });

  it('sends a search started offline once, when the connection is back', () => {
    socket.connected = false;
    const hook = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en', autoStart: false }));
    const starts = () => socket.emit.mock.calls.filter(([name]) => name === 'grid:search_start');
    act(() => hook.result.current.actions.startSearch());
    expect(starts()).toHaveLength(0);
    socket.connected = true;
    act(() => { (socket.on.mock.calls.filter(([name]) => name === 'connect').at(-1)![1] as () => void)(); });
    expect(starts()).toEqual([['grid:search_start', { locale: 'en', theme: 'european' }]]);
    act(() => { (socket.on.mock.calls.filter(([name]) => name === 'connect').at(-1)![1] as () => void)(); });
    expect(starts().at(-1)).toEqual(['grid:search_start', { locale: 'en', theme: 'european', resume: true }]);
    act(() => hook.result.current.actions.startSearch());
    expect(starts().at(-1)).toEqual(['grid:search_start', { locale: 'en', theme: 'european' }]);
    hook.unmount();
  });

  it('does not buffer retries offline and resumes with the same ID on reconnect', () => {
    useFootballGridStore.getState().setState(waiting('loading'));
    const hook = renderHook(() => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en', autoStart: false }));
    const first = socket.emit.mock.calls.find(([name]) => name === 'grid:client_ready')![1];
    socket.connected = false;
    socket.emit.mockClear();
    act(() => { vi.advanceTimersByTime(3_000); });
    expect(socket.emit.mock.calls.filter(([name]) => name === 'grid:client_ready')).toHaveLength(0);
    socket.connected = true;
    act(() => {
      socket.on.mock.calls.find(([name]) => name === 'connect')![1]();
      vi.advanceTimersByTime(4_000);
    });
    expect(socket.emit).toHaveBeenCalledWith('grid:client_ready', first);
    hook.unmount();
  });

  it('waits for assets and renews the command when the authoritative version changes', () => {
    useFootballGridStore.getState().setState(waiting('loading'));
    const hook = renderHook(({ assetsReady }) => useRealtimeFootballGrid({ enabled: true, selfUserId: 'self', locale: 'en', autoStart: false, assetsReady }), { initialProps: { assetsReady: false } });
    act(() => { vi.advanceTimersByTime(3_000); });
    expect(socket.emit.mock.calls.filter(([name]) => name === 'grid:client_ready')).toHaveLength(0);
    hook.rerender({ assetsReady: true });
    const first = socket.emit.mock.calls.find(([name]) => name === 'grid:client_ready')![1];
    act(() => { useFootballGridStore.getState().setState(waiting('loading', 4)); });
    const last = socket.emit.mock.calls.filter(([name]) => name === 'grid:client_ready').at(-1)![1];
    expect(last.expectedStateVersion).toBe(4);
    expect(last.commandId).not.toBe(first.commandId);
    hook.unmount();
  });
});
