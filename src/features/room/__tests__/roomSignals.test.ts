import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoomSignal, RoomSignalSent } from '@/lib/realtime/socket.types';
import { NO_SIGNALS, signalSender, TOUCH_GAP_MS, withSignal } from '../roomSignals';

describe('what the rival is doing right now', () => {
  it('keeps the newest of each kind; a finger that left the tiles is on none', () => {
    const seen = ([
      { kind: 'touch', key: 3, categoryId: 'a' }, { kind: 'touch', key: 3, categoryId: 'b' }, { kind: 'answered', key: 8 }, { kind: 'typing', key: 2 },
    ] as RoomSignal[]).reduce(withSignal, NO_SIGNALS);
    expect(seen).toEqual({ touch: { key: 3, categoryId: 'b' }, answered: 8, typing: 2, guessed: null });
    expect(withSignal(seen, { kind: 'touch', key: 3, categoryId: null }).touch).toBeNull();
    // A repeat, or a kind this build does not know, redraws nothing.
    expect(withSignal(seen, { kind: 'answered', key: 8 })).toBe(seen);
    expect(withSignal(seen, { kind: 'dancing', key: 1 } as unknown as RoomSignal)).toBe(seen);
  });
});

describe('telling the rival', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const touch = (categoryId: string | null): RoomSignalSent => ({ kind: 'touch', key: 1, categoryId });

  it('a sweep over the tiles sends the first and the last, not every one', () => {
    const out: RoomSignalSent[] = [];
    const { send } = signalSender((signal) => out.push(signal));
    vi.advanceTimersByTime(1_000);
    for (const id of ['a', 'b', 'c', 'd']) send(touch(id));
    expect(out).toEqual([touch('a')]);
    vi.advanceTimersByTime(TOUCH_GAP_MS);
    expect(out).toEqual([touch('a'), touch('d')]);
    // Nothing new to say.
    vi.advanceTimersByTime(1_000);
    send(touch('d'));
    expect(out).toHaveLength(2);
  });

  it('typing goes out at once, and nothing after leaving', () => {
    const out: RoomSignalSent[] = [];
    const sender = signalSender((signal) => out.push(signal));
    vi.advanceTimersByTime(1_000);
    sender.send(touch('a'));
    sender.send({ kind: 'typing', key: 4 });
    expect(out).toHaveLength(2);
    sender.send(touch('b'));
    sender.stop();
    vi.advanceTimersByTime(1_000);
    expect(out).toHaveLength(2);
  });
});
