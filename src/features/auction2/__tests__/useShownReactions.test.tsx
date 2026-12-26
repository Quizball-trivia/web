import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useShownReactions } from '../useShownReactions';
import type { Auction2ReactionPayload } from '../types';

const one = { seatId: 'a', at: '2026-12-25T10:00:00.000Z', kind: 'applause' } as Auction2ReactionPayload;

describe('reactions on show', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('drops what is on show when muted, and does not bring it back when heard again', () => {
    const { result, rerender } = renderHook(({ list }: { list: Auction2ReactionPayload[] | undefined }) => useShownReactions(list, 3_000), { initialProps: { list: [] as Auction2ReactionPayload[] | undefined } });
    rerender({ list: [one] });
    expect(result.current.map((entry) => entry.seatId)).toEqual(['a']);
    rerender({ list: undefined });
    expect(result.current).toEqual([]);
    act(() => { vi.advanceTimersByTime(500); });
    rerender({ list: [one] });
    expect(result.current).toEqual([]);
  });
});
