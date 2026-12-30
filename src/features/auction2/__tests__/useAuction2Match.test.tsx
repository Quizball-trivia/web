import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LAST_AUCTION_MATCH_KEY } from '@/stores/auctionActiveMatch.store';

type Handler = (payload?: unknown) => void;
const net = vi.hoisted(() => {
  const handlers = new Map<string, Set<Handler>>();
  const socket = {
    connected: true,
    on: (event: string, handler: Handler) => { handlers.set(event, (handlers.get(event) ?? new Set()).add(handler)); },
    off: (event: string, handler: Handler) => { handlers.get(event)?.delete(handler); },
    emit: vi.fn(),
  };
  return { socket, handlers, reconnect: vi.fn(), fire: (event: string, payload?: unknown) => handlers.get(event)?.forEach((handler) => handler(payload)) };
});
vi.mock('@/lib/realtime/useRealtimeConnection', () => ({ useRealtimeMatchSocket: () => net.socket }));
vi.mock('@/lib/realtime/socket-client', () => ({ reconnectSocket: net.reconnect }));

import { useAuction2Match } from '../useAuction2Match';

const state = (matchId: string, phase = 'bidding', version = 1) => ({
  matchId, stateVersion: version, serverNow: new Date().toISOString(), event: { type: 'sync' },
  state: { matchId, version, phase, seats: [{ seatId: 'a', userId: 'me', forfeited: false }, { seatId: 'b', userId: 'rival', forfeited: false }] },
});
const gone = (matchId?: string, reason?: string) => ({
  code: 'auction2_match_not_found', message: '', ...(matchId ? { meta: { matchId, reason } } : {}),
});
const open = (attachMatchId: string | null = null) => renderHook(() => useAuction2Match({ enabled: true, selfUserId: 'me', attachMatchId }));
const stored = () => window.sessionStorage.getItem(LAST_AUCTION_MATCH_KEY);
const show = (visibility: string) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: visibility });
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('useAuction2Match', () => {
  beforeEach(() => {
    net.handlers.clear();
    net.socket.emit.mockClear();
    net.reconnect.mockClear();
    net.socket.connected = true;
    window.sessionStorage.clear();
  });
  afterEach(() => { show('visible'); });

  it('a match being played, and its result, can be reloaded back into', () => {
    const { result } = open();
    act(() => net.fire('auction2:state', state('m1')));
    expect(stored()).toBe('m1');
    act(() => net.fire('auction2:state', state('m1', 'finished', 2)));
    expect(stored()).toBe('m1');
    act(() => result.current.reset());
    expect(stored()).toBeNull();
  });

  it('shows a bought emote, which comes under a name of its own, and drops one this page does not know', () => {
    const { result } = open();
    act(() => net.fire('auction2:state', state('m1')));
    act(() => net.fire('auction2:emote', { matchId: 'm1', seatId: 'b', kind: 'clown', at: '1' }));
    act(() => net.fire('auction2:emote', { matchId: 'm1', seatId: 'a', kind: 'from_the_future', at: '2' }));
    act(() => net.fire('auction2:reaction', { matchId: 'm1', seatId: 'a', kind: 'steal', at: '3' }));
    expect(result.current.reactions?.map((entry) => entry.kind)).toEqual(['clown', 'steal']);
  });

  it('a podium whose pay is still on its way asks for it until it is there', () => {
    vi.useFakeTimers();
    try {
      const { result } = open();
      act(() => net.fire('auction2:state', state('m1', 'finished', 2)));
      act(() => net.fire('auction2:finished', { matchId: 'm1', rank: 1, coins: 0, auctionPoints: null, payoutPending: true }));
      net.socket.emit.mockClear();
      act(() => { vi.advanceTimersByTime(20_000); });
      expect(net.socket.emit.mock.calls).toEqual([['auction2:sync', { matchId: 'm1', patches: true }]]);
      act(() => net.fire('auction2:finished', { matchId: 'm1', rank: 1, coins: 300, auctionPoints: 20 }));
      act(() => { vi.advanceTimersByTime(60_000); });
      expect(net.socket.emit).toHaveBeenCalledTimes(1);
      expect(result.current.finished?.coins).toBe(300);
      // A later read that failed takes nothing off the screen.
      act(() => net.fire('auction2:finished', { matchId: 'm1', rank: 1, coins: 0, auctionPoints: null, payoutPending: true }));
      expect(result.current.finished?.coins).toBe(300);
    } finally {
      vi.useRealTimers();
    }
  });

  it('another match starts with nothing of the one before it', () => {
    const { result } = open();
    act(() => net.fire('auction2:state', { ...state('m1', 'finished', 9), own: { formation: '3-5-2', formationReady: true } }));
    act(() => net.fire('auction2:error', { code: 'auction2_transfer_refused', message: '' }));
    act(() => net.fire('auction2:state', state('m1', 'finished', 10)));
    expect(result.current.own?.formation).toBe('3-5-2');
    act(() => net.fire('auction2:state', state('m2', 'created')));
    expect([result.current.own, result.current.error, result.current.refusedAt.transfer]).toEqual([null, null, null]);
  });

  it('remembers a refused tactic and a refused signing apart, until the next match', () => {
    const now = vi.spyOn(Date, 'now');
    try {
      const { result } = open();
      act(() => net.fire('auction2:state', state('m1', 'tournament')));
      now.mockReturnValue(1_000);
      act(() => net.fire('auction2:error', { code: 'auction2_busy_elsewhere', message: '' }));
      now.mockReturnValue(2_000);
      act(() => net.fire('auction2:error', { code: 'auction2_transfer_refused', message: '' }));
      expect(result.current.refusedAt).toEqual({ tactic: 1_000, transfer: 2_000 });
      act(() => result.current.reset());
      expect(result.current.refusedAt).toEqual({ tactic: null, transfer: null });
    } finally { now.mockRestore(); }
  });

  it('a match this player has no seat in is not remembered', () => {
    open();
    const other = state('m1');
    other.state.seats[0].forfeited = true;
    act(() => net.fire('auction2:state', other));
    expect(stored()).toBeNull();
  });

  it('leaving the screen inside the app remembers nothing for a later reload', () => {
    const { unmount } = open();
    act(() => net.fire('auction2:state', state('m1')));
    unmount();
    expect(stored()).toBeNull();
  });

  it.each([
    ['forfeited', 'away'], [undefined, 'over'], ['gone', 'over'], ['quit', 'left'], ['left', 'left'],
  ])('a seat that is gone (%s) ends the match on screen as "%s"', (reason, lost) => {
    const { result } = open();
    act(() => net.fire('auction2:state', state('m1')));
    act(() => net.fire('auction2:error', gone('m1', reason)));
    expect(result.current.state).toBeNull();
    expect(result.current.lost).toBe(lost);
    expect(stored()).toBeNull();
  });

  it('news about another match, or after the result, changes nothing', () => {
    const { result } = open();
    act(() => net.fire('auction2:state', state('m2')));
    act(() => net.fire('auction2:error', gone('m1', 'forfeited')));
    expect(result.current.state?.matchId).toBe('m2');
    act(() => net.fire('auction2:state', state('m2', 'finished', 2)));
    act(() => net.fire('auction2:error', gone('m2', 'gone')));
    expect(result.current.state?.phase).toBe('finished');
    expect(result.current.lost).toBeNull();
  });

  it('a result saved late belongs to its own match only', () => {
    const { result } = open();
    act(() => net.fire('auction2:finished', { matchId: 'm1', rank: 1, coins: 50, auctionPoints: 10 }));
    act(() => net.fire('auction2:state', state('m2')));
    act(() => net.fire('auction2:finished', { matchId: 'm1', rank: 1, coins: 50, auctionPoints: 10 }));
    expect(result.current.finished).toBeNull();
    act(() => net.fire('auction2:finished', { matchId: 'm2', rank: 2, coins: 30, auctionPoints: 5 }));
    expect(result.current.finished?.coins).toBe(30);
    act(() => net.fire('auction2:state', state('m3')));
    expect(result.current.finished).toBeNull();
  });

  it('coming back to a match whose seat is already gone says so, before any state arrived', () => {
    const { result } = open('m1');
    act(() => net.fire('auction2:error', gone('other', 'forfeited')));
    expect(result.current.lost).toBeNull();
    act(() => net.fire('auction2:error', gone('m1', 'forfeited')));
    expect(result.current.lost).toBe('away');
  });

  it('a screen that wakes up reconnects, or asks for what it missed', () => {
    open();
    act(() => net.fire('auction2:state', state('m1')));
    net.socket.emit.mockClear();
    show('hidden');
    expect(net.socket.emit).not.toHaveBeenCalled();
    show('visible');
    expect(net.socket.emit).toHaveBeenCalledWith('auction2:sync', { matchId: 'm1', patches: true });
    net.socket.connected = false;
    show('visible');
    expect(net.reconnect).toHaveBeenCalledTimes(1);
  });
});
