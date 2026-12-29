import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Auction2PatchPayload, Auction2State, Auction2StatePayload } from '@/features/auction2/types';
import { applyStatePatch, relayAuction2Patches } from '../auction2-patches';

type Any = (payload: never) => void;
function page() {
  const handlers = new Map<string, Any[]>();
  const socket = {
    on: (event: string, handler: Any) => { handlers.set(event, [...(handlers.get(event) ?? []), handler]); },
    listeners: (event: string) => [...(handlers.get(event) ?? [])] as Array<(payload: Auction2StatePayload) => void>,
    emit: vi.fn(),
  };
  const fire = (event: string, payload: unknown) => handlers.get(event)?.forEach((handler) => handler(payload as never));
  const isOld = relayAuction2Patches(socket);
  const seen: Auction2StatePayload[] = [];
  socket.on('auction2:state', ((payload: Auction2StatePayload) => { seen.push(payload); }) as Any);
  return { socket, seen, state: (payload: Auction2StatePayload) => fire('auction2:state', payload), patch: (payload: Auction2PatchPayload) => fire('auction2:patch', payload), fire, isOld };
}
const whole = (version: number, bids: number[] = [], matchId = 'm1'): Auction2StatePayload => ({
  matchId, stateVersion: version, serverNow: `at-${version}`, event: { type: 'sync' },
  state: { matchId, version, phase: 'bidding', bids, seats: [{ seatId: 'a' }] } as unknown as Auction2State,
});
const bid = (from: number, at: number, amount: number, matchId = 'm1'): Auction2PatchPayload => ({
  matchId, fromVersion: from, stateVersion: from + 1, serverNow: `at-${from + 1}`, event: { type: 'sync' },
  ops: [{ path: ['version'], value: from + 1 }, { path: ['bids', at], value: amount }],
});
const last = (seen: Auction2StatePayload[]) => { const { version, bids } = seen.at(-1)!.state as unknown as { version: number; bids: number[] }; return { version, bids }; };

describe('applyStatePatch', () => {
  it('changes a copy and leaves what it does not touch as it is', () => {
    const before = { a: { b: 1, c: [1, 2] }, d: { e: 1 }, gone: 1 };
    const after = applyStatePatch(before, [{ path: ['a', 'b'], value: null }, { path: ['a', 'c', 2], value: 3 }, { path: ['gone'] }]);
    expect(after).toEqual({ a: { b: null, c: [1, 2, 3] }, d: { e: 1 } });
    expect(before).toEqual({ a: { b: 1, c: [1, 2] }, d: { e: 1 }, gone: 1 });
    expect(after.d).toBe(before.d);
  });

  it('refuses a path the state does not have', () => {
    expect(() => applyStatePatch({ a: null }, [{ path: ['a', 'b'], value: 1 }])).toThrow('auction2_patch_mismatch');
  });
});

describe('relayAuction2Patches', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('hands every change on as the whole state, once', () => {
    const { seen, state, patch, socket } = page();
    state(whole(1));
    patch(bid(1, 0, 10));
    patch(bid(1, 0, 10));
    patch(bid(2, 1, 20));
    expect(seen.map((payload) => payload.stateVersion)).toEqual([1, 2, 3]);
    expect(seen.at(-1)).toMatchObject({ serverNow: 'at-3', state: { version: 3, bids: [10, 20] } });
    vi.advanceTimersByTime(10_000);
    expect(socket.emit).not.toHaveBeenCalled();
  });

  it('puts two changes that came the wrong way round in order, without asking', () => {
    const { seen, state, patch, socket } = page();
    state(whole(1));
    patch(bid(2, 1, 20));
    expect(seen).toHaveLength(1);
    patch(bid(1, 0, 10));
    expect(last(seen)).toEqual({ version: 3, bids: [10, 20] });
    vi.advanceTimersByTime(10_000);
    expect(socket.emit).not.toHaveBeenCalled();
  });

  it('a change that had to wait keeps the server clock right', () => {
    const { seen, state, patch } = page();
    state(whole(1));
    patch({ ...bid(2, 1, 20), serverNow: '2026-12-28T10:00:00.000Z' });
    vi.advanceTimersByTime(300);
    patch({ ...bid(1, 0, 10), serverNow: '2026-12-28T09:59:59.900Z' });
    expect(seen.slice(1).map(({ serverNow }) => serverNow)).toEqual(['2026-12-28T09:59:59.900Z', '2026-12-28T10:00:00.300Z']);
  });

  it('asks for the whole state when one is missing, until it comes, and goes on from it', async () => {
    const { seen, state, patch, socket } = page();
    state(whole(1));
    patch(bid(2, 1, 20));
    patch(bid(3, 2, 30));
    vi.advanceTimersByTime(400);
    expect(socket.emit.mock.calls).toEqual([['auction2:sync', { matchId: 'm1', patches: true }]]);
    vi.advanceTimersByTime(2_000);
    expect(socket.emit).toHaveBeenCalledTimes(2);
    // Read before the newest change: that one still applies.
    state(whole(3, [10, 20]));
    await Promise.resolve();
    expect(last(seen)).toEqual({ version: 4, bids: [10, 20, 30] });
    vi.advanceTimersByTime(10_000);
    expect(socket.emit).toHaveBeenCalledTimes(2);
  });

  it('asks for a match it holds nothing of, and never mixes two matches', () => {
    const { seen, state, patch, socket } = page();
    state(whole(1));
    patch(bid(1, 0, 99, 'm2'));
    expect(seen).toHaveLength(1);
    vi.advanceTimersByTime(400);
    expect(socket.emit.mock.calls).toEqual([['auction2:sync', { matchId: 'm2', patches: true }]]);
    state(whole(2, [99], 'm2'));
    patch(bid(1, 0, 10));
    expect(seen.at(-1)).toMatchObject({ matchId: 'm1', state: { bids: [10] } });
  });

  it('asks when a change does not fit what it holds', () => {
    const { seen, state, patch, socket } = page();
    state(whole(1));
    patch({ ...bid(1, 0, 10), ops: [{ path: ['nowhere', 'at', 'all'], value: 1 }] });
    expect(seen).toHaveLength(1);
    vi.advanceTimersByTime(400);
    expect(socket.emit).toHaveBeenCalledTimes(1);
    state(whole(2, [10]));
    patch(bid(2, 1, 20));
    expect(last(seen)).toEqual({ version: 3, bids: [10, 20] });
  });

  it('keeps what it holds when a change does not fit, so an older state that comes late is still told', async () => {
    const { seen, state, patch, isOld, socket } = page();
    state(whole(1));
    patch(bid(1, 0, 10));
    patch({ ...bid(2, 1, 20), ops: [{ path: ['nowhere', 'at', 'all'], value: 1 }] });
    expect(isOld(whole(1))).toBe(true);
    // Read before that change: it still does not fit, so it goes on asking.
    state(whole(2, [10]));
    await Promise.resolve();
    vi.advanceTimersByTime(400);
    expect(socket.emit).toHaveBeenCalledTimes(1);
    state(whole(3, [10, 20]));
    await Promise.resolve();
    expect(last(seen)).toEqual({ version: 3, bids: [10, 20] });
    vi.advanceTimersByTime(60_000);
    expect(socket.emit).toHaveBeenCalledTimes(1);
  });

  it('stops asking about a match he is no longer in', () => {
    const { patch, socket, fire } = page();
    patch(bid(1, 0, 10));
    vi.advanceTimersByTime(400);
    expect(socket.emit).toHaveBeenCalledTimes(1);
    fire('auction2:error', { code: 'auction2_bid_failed', meta: { matchId: 'm1' } });
    vi.advanceTimersByTime(2_000);
    expect(socket.emit).toHaveBeenCalledTimes(2);
    fire('auction2:error', { code: 'auction2_match_not_found', meta: { matchId: 'm1', reason: 'left' } });
    vi.advanceTimersByTime(60_000);
    expect(socket.emit).toHaveBeenCalledTimes(2);
  });

  it('keeps nothing of one connection for the next, which may be another user', () => {
    const { seen, state, patch, socket, fire } = page();
    state(whole(1));
    patch(bid(2, 1, 20));
    fire('disconnect', 'io client disconnect');
    vi.advanceTimersByTime(60_000);
    expect(socket.emit).not.toHaveBeenCalled();
    state(whole(1));
    patch(bid(1, 0, 10));
    expect(last(seen)).toEqual({ version: 2, bids: [10] });
  });

  it('asks more slowly when nobody answers, and does not stop before the answer comes', async () => {
    const { seen, state, patch, socket } = page();
    state(whole(1));
    patch(bid(2, 1, 20));
    vi.advanceTimersByTime(400 + 14 * 2_000);
    expect(socket.emit).toHaveBeenCalledTimes(15);
    vi.advanceTimersByTime(9_999);
    expect(socket.emit).toHaveBeenCalledTimes(15);
    vi.advanceTimersByTime(1 + 9 * 10_000);
    expect(socket.emit).toHaveBeenCalledTimes(25);
    state(whole(3, [10, 20]));
    await Promise.resolve();
    expect(last(seen)).toEqual({ version: 3, bids: [10, 20] });
    vi.advanceTimersByTime(600_000);
    expect(socket.emit).toHaveBeenCalledTimes(25);
  });

  it('stops asking slowly too when he is no longer in the match, or the connection ends', () => {
    for (const [event, payload] of [['auction2:error', { code: 'auction2_match_not_found', meta: { matchId: 'm1' } }], ['disconnect', 'transport close']] as const) {
      const { patch, socket, fire } = page();
      patch(bid(1, 0, 10));
      vi.advanceTimersByTime(60_000);
      const asked = socket.emit.mock.calls.length;
      expect(asked).toBeGreaterThan(15);
      fire(event, payload);
      vi.advanceTimersByTime(600_000);
      expect(socket.emit).toHaveBeenCalledTimes(asked);
    }
  });

  it('holds few matches', () => {
    const { patch, socket } = page();
    for (const matchId of ['m2', 'm3', 'm4', 'm5']) patch(bid(1, 0, 10, matchId));
    vi.advanceTimersByTime(400);
    expect(socket.emit.mock.calls.map(([, asked]) => (asked as { matchId: string }).matchId)).toEqual(['m3', 'm4', 'm5']);
  });

  it('asks for the last state when only the result came', async () => {
    const { seen, state, socket, fire } = page();
    state(whole(1));
    fire('auction2:finished', { matchId: 'm1' });
    vi.advanceTimersByTime(400);
    expect(socket.emit.mock.calls).toEqual([['auction2:sync', { matchId: 'm1', patches: true }]]);
    const podium = whole(2);
    state({ ...podium, state: { ...podium.state, phase: 'finished' } });
    fire('auction2:finished', { matchId: 'm1' });
    await Promise.resolve();
    vi.advanceTimersByTime(60_000);
    expect(socket.emit).toHaveBeenCalledTimes(1);
    expect(seen).toHaveLength(2);
  });

  it('asks also when the result came first on a new connection, before a state from before the end', async () => {
    const { state, socket, fire } = page();
    state(whole(1));
    fire('disconnect', 'transport close');
    fire('auction2:finished', { matchId: 'm1' });
    expect(socket.emit).not.toHaveBeenCalled();
    state(whole(1));
    await Promise.resolve();
    vi.advanceTimersByTime(400);
    expect(socket.emit.mock.calls).toEqual([['auction2:sync', { matchId: 'm1', patches: true }]]);
  });

  it('keeps asking when the answer after a reconnect was lost and only the result came', async () => {
    const { state, socket, fire } = page();
    state(whole(1));
    fire('disconnect', 'transport close');
    fire('disconnect', 'transport close');
    fire('auction2:finished', { matchId: 'm1' });
    vi.advanceTimersByTime(5_000);
    expect(socket.emit.mock.calls.length).toBeGreaterThan(1);
    const podium = whole(2);
    state({ ...podium, state: { ...podium.state, phase: 'finished' } });
    await Promise.resolve();
    const asked = socket.emit.mock.calls.length;
    vi.advanceTimersByTime(60_000);
    expect(socket.emit).toHaveBeenCalledTimes(asked);
  });

  it('does not ask about a match this page was not playing', () => {
    const { state, socket, fire } = page();
    fire('auction2:finished', { matchId: 'm9' });
    const podium = whole(2);
    state({ ...podium, state: { ...podium.state, phase: 'finished' } });
    fire('disconnect', 'transport close');
    fire('auction2:finished', { matchId: 'm1' });
    vi.advanceTimersByTime(60_000);
    expect(socket.emit).not.toHaveBeenCalled();
  });

  it('tells a late answer from the newest state', () => {
    const { state, patch, isOld } = page();
    state(whole(1));
    patch(bid(1, 0, 10));
    state(whole(1));
    expect(isOld(whole(1))).toBe(true);
    expect(isOld(whole(2))).toBe(false);
    expect(isOld(whole(1, [], 'm2'))).toBe(false);
  });

  it('the result just ahead of the last change is no reason to ask', () => {
    const { state, patch, socket, fire } = page();
    state(whole(1));
    fire('auction2:finished', { matchId: 'm1' });
    patch({ ...bid(1, 0, 10), ops: [{ path: ['version'], value: 2 }, { path: ['phase'], value: 'finished' }] });
    vi.advanceTimersByTime(60_000);
    expect(socket.emit).not.toHaveBeenCalled();
  });

  it('an old server that sends both is followed by either', () => {
    const { seen, state, patch } = page();
    state(whole(1));
    patch(bid(1, 0, 10));
    state(whole(2, [10]));
    patch(bid(2, 1, 20));
    expect(last(seen)).toEqual({ version: 3, bids: [10, 20] });
  });
});
