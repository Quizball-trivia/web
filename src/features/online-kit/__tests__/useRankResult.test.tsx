import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const handlers = new Map<string, (payload: unknown) => void>();
const emit = vi.fn();
vi.mock('@/lib/realtime/socket-client', () => ({
  getSocket: () => ({ connected: true, emit, on: (e: string, f: (p: unknown) => void) => handlers.set(e, f), off: (e: string) => handlers.delete(e) }),
}));
const { useRankResult } = await import('../useRankResult');

afterEach(() => { vi.useRealTimers(); emit.mockReset(); handlers.clear(); });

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
