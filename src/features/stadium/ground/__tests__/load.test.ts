import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GroundKit } from '../kit';
import { useGroundSettled } from '../load';

const kit = {} as GroundKit;

describe('a scene waiting for its ground', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('never comes down again once it is up', () => {
    const { result, rerender } = renderHook(({ k }: { k: GroundKit | null | undefined }) => useGroundSettled(k), { initialProps: { k: null as GroundKit | null | undefined } });
    expect(result.current).toBe(true);
    // The player's stadium is known only now, and its code is still on the way.
    rerender({ k: undefined });
    expect(result.current).toBe(true);
    rerender({ k: kit });
    expect(result.current).toBe(true);
  });

  it('does not wait for ever', () => {
    const { result } = renderHook(() => useGroundSettled(undefined));
    expect(result.current).toBe(false);
    act(() => void vi.advanceTimersByTime(3000));
    expect(result.current).toBe(true);
  });
});
