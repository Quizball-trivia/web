import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLongDisconnect } from '../use-long-disconnect';

describe('useLongDisconnect', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const start = () => renderHook(({ on }: { on: boolean }) => useLongDisconnect(on), { initialProps: { on: true } });

  it('says nothing about a move that takes a second, and speaks up about a real loss', () => {
    const { result, rerender } = start();
    rerender({ on: false });
    act(() => { vi.advanceTimersByTime(1_500); });
    rerender({ on: true });
    act(() => { vi.advanceTimersByTime(5_000); });
    expect(result.current).toBe(false);
    rerender({ on: false });
    act(() => { vi.advanceTimersByTime(3_000); });
    expect(result.current).toBe(true);
    rerender({ on: true });
    expect(result.current).toBe(false);
  });

  it('waits anew when the connection drops again right after a long loss', () => {
    const { result, rerender } = start();
    rerender({ on: false });
    act(() => { vi.advanceTimersByTime(3_000); });
    rerender({ on: true });
    rerender({ on: false });
    expect(result.current).toBe(false);
    act(() => { vi.advanceTimersByTime(3_000); });
    expect(result.current).toBe(true);
  });
});
