import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const handlers = new Map<string, (payload: unknown) => void>();
const emit = vi.fn();
vi.mock('@/lib/realtime/socket-client', () => ({
  getSocket: () => ({ connected: true, emit, on: (e: string, f: (p: unknown) => void) => handlers.set(e, f), off: (e: string) => handlers.delete(e) }),
}));
const { useRankResult } = await import('../useRankResult');

const base = { source: 'auction' as const, matchId: 'm1', game: 'auction', state: 'settled' as const, result: 'win' as const, deltaRp: 10, coins: 0 };

afterEach(() => { vi.useRealTimers(); emit.mockReset(); handlers.clear(); });

describe('useRankResult', () => {
  it('keeps asking while a placement result waits on another match, and stops once placed', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRankResult('m1', true, 'auction'));
    expect(emit).toHaveBeenCalledTimes(1);
    act(() => handlers.get('rank:result')!({ ...base, placed: false, placement: { played: 3, needed: 3, waiting: 1 } }));
    act(() => { vi.advanceTimersByTime(15_000); });
    expect(emit).toHaveBeenCalledTimes(2);
    // A pending answer meanwhile changes nothing shown and keeps the asking going.
    act(() => handlers.get('rank:result')!({ ...base, state: 'pending' }));
    expect(result.current?.placement?.waiting).toBe(1);
    act(() => { vi.advanceTimersByTime(15_000); });
    expect(emit).toHaveBeenCalledTimes(3);
    act(() => handlers.get('rank:result')!({ ...base, placed: true, rp: 1040, tier: 'Bench', placement: { played: 3, needed: 3 } }));
    expect(result.current?.placed).toBe(true);
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(emit).toHaveBeenCalledTimes(3);
  });

  it('keeps asking after an ask that got no answer, and stops at the limit', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRankResult('m1', true, 'auction'));
    act(() => handlers.get('rank:result')!({ ...base, placed: false, placement: { played: 3, needed: 3, waiting: 1 } }));
    // Two asks go unanswered (an error, a rate limit): the asking goes on regardless.
    act(() => { vi.advanceTimersByTime(30_000); });
    expect(emit).toHaveBeenCalledTimes(3);
    act(() => { vi.advanceTimersByTime(15_000); });
    act(() => handlers.get('rank:result')!({ ...base, placed: true, rp: 1040, tier: 'Bench', placement: { played: 3, needed: 3 } }));
    expect(result.current?.placed).toBe(true);
    const asked = emit.mock.calls.length;
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(emit).toHaveBeenCalledTimes(asked);
  });

  it('stops asking after the last allowed ask while nothing answers', () => {
    vi.useFakeTimers();
    renderHook(() => useRankResult('m1', true, 'auction'));
    act(() => handlers.get('rank:result')!({ ...base, placed: false, placement: { played: 3, needed: 3, waiting: 1 } }));
    act(() => { vi.advanceTimersByTime(15_000 * 60); });
    expect(emit).toHaveBeenCalledTimes(1 + 40);
  });

  it('asks no more once a result without waiting is in', () => {
    vi.useFakeTimers();
    renderHook(() => useRankResult('m1', true, 'auction'));
    act(() => handlers.get('rank:result')!({ ...base, placed: false, placement: { played: 2, needed: 3 } }));
    act(() => { vi.advanceTimersByTime(120_000); });
    expect(emit).toHaveBeenCalledTimes(1);
  });
});

describe('rank result recovery', () => {
  it('requests the Grid series, ignores other sources, and stops retrying once settled', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useRankResult('series', true, 'grid'));
    expect(emit).toHaveBeenCalledWith('rank:result_get', { source: 'grid', matchId: 'series' });
    const receipt = { source: 'grid', matchId: 'series', state: 'settled', deltaRp: 15 };
    act(() => handlers.get('rank:result')!({ ...receipt, source: 'room' }));
    expect(result.current).toBeNull();
    act(() => handlers.get('rank:result')!(receipt));
    act(() => handlers.get('rank:result')!({ ...receipt, state: 'pending' }));
    act(() => { vi.advanceTimersByTime(2000); });
    expect(result.current?.deltaRp).toBe(15);
    expect(emit).toHaveBeenCalledTimes(1);
  });
});
