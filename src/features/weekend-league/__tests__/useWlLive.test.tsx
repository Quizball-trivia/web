import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type {
  WlAnswerAck,
  WlDispatchEventPayload,
  WlSubscribeSnapshot,
} from '@/lib/realtime/socket.types';

// ── Fake socket ─────────────────────────────────────────────────────────────

type Handler = (...args: unknown[]) => void;

class FakeSocket {
  connected = true;
  handlers = new Map<string, Set<Handler>>();
  emits: Array<{ event: string; data: unknown }> = [];
  /** Captured wl:answer sends: [payload, cb] with timeout-style callbacks. */
  answerSends: Array<{ data: Record<string, unknown>; cb: (err: Error | null, ack?: WlAnswerAck) => void }> = [];
  subscribeCount = 0;
  subscribeAck: { ok: boolean; seq?: number; reason?: string; snapshot?: WlSubscribeSnapshot | null } = { ok: true, seq: 0 };
  /** When true, subscribe acks are held until releaseSubscribeAck(). */
  deferSubscribeAck = false;
  pendingSubscribeAcks: Array<(r: unknown) => void> = [];

  on(event: string, h: Handler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(h);
    return this;
  }
  off(event: string, h: Handler) {
    this.handlers.get(event)?.delete(h);
    return this;
  }
  emit(event: string, ...args: unknown[]) {
    this.emits.push({ event, data: args[0] });
    if (event === 'wl:subscribe') {
      this.subscribeCount += 1;
      const ack = args[1] as (r: unknown) => void;
      if (this.deferSubscribeAck) this.pendingSubscribeAcks.push(ack);
      else ack?.(this.subscribeAck);
    }
    return this;
  }
  releaseSubscribeAck() {
    const acks = this.pendingSubscribeAcks;
    this.pendingSubscribeAcks = [];
    for (const ack of acks) ack(this.subscribeAck);
  }
  timeout(timeoutMs: number) {
    void timeoutMs;
    return {
      emit: (event: string, data: Record<string, unknown>, cb: (err: Error | null, ack?: WlAnswerAck) => void) => {
        if (event === 'wl:answer') this.answerSends.push({ data, cb });
      },
    };
  }
  fire(event: string, payload: unknown) {
    for (const h of this.handlers.get(event) ?? []) h(payload);
  }
}

let fakeSocket = new FakeSocket();
const reconnectSocketMock = vi.fn();

vi.mock('@/lib/realtime/socket-client', () => ({
  connectSocket: () => fakeSocket,
  reconnectSocket: () => reconnectSocketMock(),
}));

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (selector: (s: { user: { id: string } }) => unknown) =>
    selector({ user: { id: 'me' } }),
}));

import { useWlLive } from '../live/useWlLive';

const TID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

function dispatch(seq: number, over: Partial<WlDispatchEventPayload> = {}): WlDispatchEventPayload {
  return {
    type: 'dispatch',
    tournamentId: TID,
    seq,
    serverNowAtEmit: Date.now(),
    attempt_id: `attempt-${seq}`,
    game_index: 0,
    round_index: 0,
    question_index: 0,
    kind: 'mcq',
    question: { prompt: { en: 'Q' }, options: [{ id: 'a', text: { en: 'A' } }] },
    evaluation: { correct_id: 'a' },
    playableAt: Date.now() - 100,
    deadlineAt: Date.now() + 10_000,
    ...over,
  };
}

beforeEach(() => {
  fakeSocket = new FakeSocket();
  reconnectSocketMock.mockClear();
});

describe('useWlLive', () => {
  it('subscribes on connect and dedups by seq', () => {
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    expect(result.current.subscribed).toBe(true);

    act(() => fakeSocket.fire('wl:dispatch', dispatch(1)));
    expect(result.current.screen.kind).toBe('question');

    // Same seq replayed → ignored (no new attempt).
    act(() => fakeSocket.fire('wl:dispatch', dispatch(1, { attempt_id: 'other' })));
    expect(
      result.current.screen.kind === 'question' && result.current.screen.attempt.attempt_id,
    ).toBe('attempt-1');
  });

  it('forces a reconnect when the tab foregrounds with the socket down', () => {
    renderHook(() => useWlLive(TID, 'player'));
    expect(fakeSocket.subscribeCount).toBe(1);

    fakeSocket.connected = false;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(reconnectSocketMock).toHaveBeenCalledTimes(1);
    // Subscribe waits for the reconnect's 'connect' event, not the visibility tick.
    expect(fakeSocket.subscribeCount).toBe(1);
  });

  it('resubscribes on foreground with a live socket and heals the screen from the snapshot', () => {
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    expect(result.current.screen.kind).toBe('waiting');

    // While the tab was frozen the final kicked off — the room events never
    // arrived. The foreground resubscribe's snapshot carries the live question.
    fakeSocket.subscribeAck = {
      ok: true,
      seq: 7,
      snapshot: {
        status: 'final_live',
        server_now: Date.now(),
        game_index: 3,
        attempt: {
          attempt_id: 'attempt-final',
          game_index: 3,
          round_index: 0,
          question_index: 3,
          kind: 'true_false',
          question: { prompt: { en: 'Q' } },
          evaluation: { correct_id: 'true' },
          playableAt: Date.now() - 500,
          deadlineAt: Date.now() + 5_000,
        },
        your_answer: null,
        your_last_answer: null,
        score: 0,
        board: [],
      },
    } as never;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(reconnectSocketMock).not.toHaveBeenCalled();
    expect(fakeSocket.subscribeCount).toBe(2);
    expect(result.current.screen.kind).toBe('question');
    if (result.current.screen.kind === 'question') {
      expect(result.current.screen.attempt.attempt_id).toBe('attempt-final');
    }
  });

  it('hydrates the in-flight question, score and answered state from the snapshot', () => {
    fakeSocket.subscribeAck = {
      ok: true,
      seq: 41,
      snapshot: {
        status: 'game_live',
        server_now: Date.now(),
        game_index: 1,
        attempt: {
          attempt_id: 'attempt-live',
          game_index: 1,
          round_index: 2,
          question_index: 0,
          kind: 'mcq',
          question: { prompt: { en: 'Q' }, options: [] },
          evaluation: { correct_id: 'a' },
          playableAt: Date.now() - 500,
          deadlineAt: Date.now() + 5_000,
        },
        your_answer: { correct: true, points: 34, elapsedMs: 900 },
        your_last_answer: null,
        score: 120,
        board: [{ user_id: 'me', points: 120, time_ms_total: 4000, rank: 3 }],
      },
    };
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    expect(result.current.score).toBe(120);
    expect(result.current.gameIndex).toBe(1);
    expect(result.current.board[0]?.rank).toBe(3);
    expect(result.current.screen.kind).toBe('question');
    if (result.current.screen.kind === 'question') {
      expect(result.current.screen.attempt.attempt_id).toBe('attempt-live');
      expect(result.current.screen.answer).toEqual({ accepted: true, correct: true, points: 34, elapsedMs: 900 });
    }
    // Already answered → further submits are refused.
    act(() => result.current.submitAnswer('a'));
    expect(fakeSocket.answerSends).toHaveLength(0);
  });

  it('scores an accepted ack once and refunds it when the attempt voids', () => {
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    act(() => fakeSocket.fire('wl:dispatch', dispatch(1)));
    act(() => result.current.submitAnswer('a'));
    expect(fakeSocket.answerSends).toHaveLength(1);
    act(() => fakeSocket.answerSends[0].cb(null, { accepted: true, correct: true, points: 40, elapsedMs: 800 }));
    expect(result.current.score).toBe(40);

    act(() =>
      fakeSocket.fire('wl:void', {
        type: 'void', tournamentId: TID, seq: 2, serverNowAtEmit: Date.now(),
        attempt_id: 'attempt-1', game_index: 0, round_index: 0, question_index: 0,
      }),
    );
    expect(result.current.score).toBe(0);
    expect(result.current.screen.kind).toBe('waiting');
  });

  it('ignores a late ack for a previous attempt and keeps the next answerable', () => {
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    act(() => fakeSocket.fire('wl:dispatch', dispatch(1)));
    act(() => result.current.submitAnswer('a'));
    const late = fakeSocket.answerSends[0];

    act(() => fakeSocket.fire('wl:dispatch', dispatch(2, { question_index: 1 })));
    act(() => late.cb(null, { accepted: true, correct: true, points: 40, elapsedMs: 800 }));
    expect(result.current.score).toBe(0); // late ack must not score attempt 2

    act(() => result.current.submitAnswer('a'));
    expect(fakeSocket.answerSends).toHaveLength(2); // attempt 2 still answerable
  });

  it('unlocks the question after a rejected ack and bumps retryNonce', () => {
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    act(() => fakeSocket.fire('wl:dispatch', dispatch(1)));
    act(() => result.current.submitAnswer('a'));
    act(() => fakeSocket.answerSends[0].cb(null, { accepted: false, reason: 'closed' }));

    expect(result.current.retryNonce).toBe(1);
    expect(result.current.screen.kind === 'question' && result.current.screen.answer).toBeNull();
    act(() => result.current.submitAnswer('a'));
    expect(fakeSocket.answerSends).toHaveLength(2);
  });

  it('resets the cursor and state when the tournament changes', () => {
    const OTHER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const { result, rerender } = renderHook(({ tid }) => useWlLive(tid, 'player'), {
      initialProps: { tid: TID },
    });
    act(() => fakeSocket.fire('wl:dispatch', dispatch(50)));
    expect(result.current.screen.kind).toBe('question');

    rerender({ tid: OTHER });
    expect(result.current.screen.kind).toBe('waiting');
    // The new tournament's low seq must be accepted despite the old 50.
    act(() => fakeSocket.fire('wl:dispatch', dispatch(1, { tournamentId: OTHER } as never)));
    expect(result.current.screen.kind).toBe('question');
  });

  it('replaces the spectator subscription without racing an unsubscribe', () => {
    const { rerender, unmount } = renderHook(
      ({ role }: { role: 'player' | 'spectator' }) => useWlLive(TID, role),
      { initialProps: { role: 'spectator' } as { role: 'player' | 'spectator' } },
    );

    rerender({ role: 'player' });

    expect(fakeSocket.emits.map(({ event }) => event)).toEqual([
      'wl:subscribe',
      'wl:subscribe',
    ]);
    expect(fakeSocket.emits.map(({ data }) => data)).toEqual([
      { tournament_id: TID, role: 'spectator' },
      { tournament_id: TID, role: 'player' },
    ]);

    unmount();
    expect(fakeSocket.emits.at(-1)?.event).toBe('wl:unsubscribe');
  });

  it('rehydrates across a reconnect: dropped ack + authoritative score recovered', () => {
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    act(() => fakeSocket.fire('wl:dispatch', dispatch(3)));
    act(() => result.current.submitAnswer('a')); // ack will be dropped
    expect(result.current.score).toBe(0);

    // Reconnect: the server-stored answer and score come back in the snapshot.
    fakeSocket.subscribeAck = {
      ok: true,
      seq: 3,
      snapshot: {
        status: 'game_live',
        server_now: Date.now(),
        game_index: 0,
        attempt: {
          attempt_id: 'attempt-3',
          game_index: 0,
          round_index: 0,
          question_index: 0,
          kind: 'mcq',
          question: { prompt: { en: 'Q' }, options: [] },
          evaluation: { correct_id: 'a' },
          playableAt: Date.now() - 500,
          deadlineAt: Date.now() + 5_000,
        },
        your_answer: { correct: true, points: 40, elapsedMs: 700 },
        your_last_answer: null,
        score: 40,
        board: [],
      },
    };
    act(() => {
      fakeSocket.fire('disconnect', 'transport close');
      fakeSocket.fire('connect', undefined);
    });
    expect(result.current.score).toBe(40);
    expect(result.current.screen.kind === 'question' && result.current.screen.answer?.accepted).toBe(true);
  });

  it('a re-broadcast of the same attempt keeps the given answer', () => {
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    act(() => fakeSocket.fire('wl:dispatch', dispatch(1)));
    act(() => result.current.submitAnswer('a'));
    act(() => fakeSocket.answerSends[0].cb(null, { accepted: true, correct: true, points: 40, elapsedMs: 800 }));
    act(() => fakeSocket.fire('wl:dispatch', dispatch(2, { attempt_id: 'attempt-1' })));
    expect(result.current.screen.kind === 'question' && result.current.screen.answer?.accepted).toBe(true);
    expect(result.current.score).toBe(40);
  });

  it('unlocks after all ack retries are exhausted', () => {
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    act(() => fakeSocket.fire('wl:dispatch', dispatch(1)));
    act(() => result.current.submitAnswer('a'));
    act(() => fakeSocket.answerSends[0].cb(new Error('timeout')));
    act(() => fakeSocket.answerSends[1].cb(new Error('timeout')));
    act(() => fakeSocket.answerSends[2].cb(new Error('timeout')));
    expect(result.current.retryNonce).toBe(1);
    act(() => result.current.submitAnswer('a'));
    expect(fakeSocket.answerSends).toHaveLength(4);
  });

  it('upgrades a reveal that beat the ack with the recovered answer', () => {
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    act(() => fakeSocket.fire('wl:dispatch', dispatch(7)));
    act(() => result.current.submitAnswer('a')); // ack dropped

    fakeSocket.deferSubscribeAck = true;
    fakeSocket.subscribeAck = {
      ok: true,
      seq: 7,
      snapshot: {
        status: 'game_live',
        server_now: Date.now(),
        game_index: 0,
        attempt: {
          attempt_id: 'attempt-7',
          game_index: 0,
          round_index: 0,
          question_index: 0,
          kind: 'mcq',
          question: { prompt: { en: 'Q' }, options: [] },
          evaluation: { correct_id: 'a' },
          playableAt: Date.now() - 500,
          deadlineAt: Date.now() + 5_000,
        },
        your_answer: { correct: true, points: 40, elapsedMs: 700 },
        your_last_answer: null,
        score: 40,
        board: [],
      },
    };
    act(() => {
      fakeSocket.fire('disconnect', 'transport close');
      fakeSocket.fire('connect', undefined);
    });
    // The reveal for the same attempt lands BEFORE the ack callback runs.
    act(() =>
      fakeSocket.fire('wl:reveal', {
        type: 'reveal', tournamentId: TID, seq: 8, serverNowAtEmit: Date.now(),
        attempt_id: 'attempt-7', game_index: 0, round_index: 0, question_index: 0,
        kind: 'mcq', evaluation: { correct_id: 'a' }, answered: 5, distribution: {}, board: [],
      }),
    );
    expect(result.current.screen.kind).toBe('reveal');
    act(() => fakeSocket.releaseSubscribeAck());
    expect(result.current.score).toBe(40);
    expect(result.current.screen.kind === 'reveal' && result.current.screen.answer?.accepted).toBe(true);
  });

  it('recovers the verdict from your_last_answer when the attempt froze pre-snapshot', () => {
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    act(() => fakeSocket.fire('wl:dispatch', dispatch(9)));
    act(() => result.current.submitAnswer('a')); // ack dropped

    fakeSocket.deferSubscribeAck = true;
    fakeSocket.subscribeAck = {
      ok: true,
      seq: 9,
      snapshot: {
        status: 'game_live',
        server_now: Date.now(),
        game_index: 0,
        attempt: null, // froze before the snapshot was built
        your_answer: null,
        your_last_answer: { attempt_id: 'attempt-9', correct: true, points: 40, elapsedMs: 700 },
        score: 40,
        board: [],
      },
    };
    act(() => {
      fakeSocket.fire('disconnect', 'transport close');
      fakeSocket.fire('connect', undefined);
    });
    // Reveal for the frozen attempt beats the ack.
    act(() =>
      fakeSocket.fire('wl:reveal', {
        type: 'reveal', tournamentId: TID, seq: 10, serverNowAtEmit: Date.now(),
        attempt_id: 'attempt-9', game_index: 0, round_index: 0, question_index: 0,
        kind: 'mcq', evaluation: { correct_id: 'a' }, answered: 5, distribution: {}, board: [],
      }),
    );
    act(() => fakeSocket.releaseSubscribeAck());
    expect(result.current.score).toBe(40);
    expect(result.current.screen.kind === 'reveal' && result.current.screen.answer?.accepted).toBe(true);
  });

  it('a void racing the snapshot blocks the stale score merge', () => {
    const { result } = renderHook(() => useWlLive(TID, 'player'));
    act(() => fakeSocket.fire('wl:dispatch', dispatch(11)));

    fakeSocket.deferSubscribeAck = true;
    fakeSocket.subscribeAck = {
      ok: true,
      seq: 11,
      snapshot: {
        status: 'game_live',
        server_now: Date.now(),
        game_index: 0,
        attempt: null,
        your_answer: null,
        your_last_answer: null,
        score: 40, // includes points the void below just took away
        board: [],
      },
    };
    act(() => {
      fakeSocket.fire('disconnect', 'transport close');
      fakeSocket.fire('connect', undefined);
    });
    act(() =>
      fakeSocket.fire('wl:void', {
        type: 'void', tournamentId: TID, seq: 12, serverNowAtEmit: Date.now(),
        attempt_id: 'attempt-11', game_index: 0, round_index: 0, question_index: 0,
      }),
    );
    act(() => fakeSocket.releaseSubscribeAck());
    expect(result.current.score).toBe(0);
  });

  describe('a typed answer that is checked live (sky_shot)', () => {
    const sky = (over: Partial<WlDispatchEventPayload> = {}) => dispatch(1, { kind: 'sky_shot', question: { prompt: { en: 'Q' } }, evaluation: {}, ...over });
    const late = (over = {}) => ({ tournamentId: TID, attempt_id: 'attempt-1', typed: 'Naro Fintz', result: 'right', points: 85, added: 85, elapsedMs: 900, sky: { name: { en: 'Naro Fintz' }, tier: 3 }, ...over });

    it('opens the box again for an answer that is checked later, and counts it when it was right', () => {
      const { result } = renderHook(() => useWlLive(TID, 'player'));
      act(() => fakeSocket.fire('wl:dispatch', sky()));
      act(() => result.current.submitAnswer('Naro Fintz'));
      act(() => fakeSocket.answerSends[0].cb(null, { accepted: false, reason: 'later', lock_ms: 0 }));
      expect(result.current.lastAck).toMatchObject({ reason: 'later' });
      act(() => result.current.submitAnswer('Zorvan Peltik'));
      act(() => fakeSocket.answerSends[1].cb(null, { accepted: true, correct: true, points: 10, elapsedMs: 1_500 }));
      expect(result.current.score).toBe(10);
      act(() => fakeSocket.fire('wl:sky_late', late({ added: 75 })));
      expect(result.current.score).toBe(85);
      expect(result.current.screen).toMatchObject({ kind: 'question', answer: { accepted: true, points: 85 } });
      expect(result.current.late).toHaveLength(1);
    });

    it('a better answer that was on its way when the late one came still counts, a lesser one does not', () => {
      const { result } = renderHook(() => useWlLive(TID, 'player'));
      act(() => fakeSocket.fire('wl:dispatch', sky()));
      act(() => result.current.submitAnswer('Tibor Quennel'));
      act(() => fakeSocket.fire('wl:sky_late', late()));
      expect(result.current.score).toBe(85);
      act(() => fakeSocket.answerSends[0].cb(null, { accepted: true, correct: true, points: 100, elapsedMs: 1_500 }));
      expect(result.current.score).toBe(100);
      act(() => fakeSocket.fire('wl:sky_late', late({ typed: 'Other One', points: 60, added: 0 })));
      expect(result.current.score).toBe(100);
      expect(result.current.screen).toMatchObject({ answer: { points: 100 } });
    });

    it('a snapshot read before the late answer came does not take it back', () => {
      const { result } = renderHook(() => useWlLive(TID, 'player'));
      const live = sky();
      act(() => fakeSocket.fire('wl:dispatch', live));
      act(() => result.current.submitAnswer('Zorvan Peltik'));
      act(() => fakeSocket.answerSends[0].cb(null, { accepted: true, correct: true, points: 10, elapsedMs: 100 }));
      fakeSocket.deferSubscribeAck = true;
      act(() => fakeSocket.fire('connect', undefined));
      act(() => fakeSocket.fire('wl:sky_late', late({ added: 75 })));
      const { attempt_id, game_index, round_index, question_index, kind, question, evaluation, playableAt, deadlineAt } = live;
      fakeSocket.subscribeAck = { ok: true, seq: 1, snapshot: {
        status: 'game_live', server_now: Date.now(), game_index: 0, attempt: { attempt_id, game_index, round_index, question_index, kind, question, evaluation, playableAt, deadlineAt },
        your_answer: { correct: true, points: 10, elapsedMs: 100 }, your_last_answer: null, score: 10, board: [],
      } as unknown as WlSubscribeSnapshot };
      act(() => fakeSocket.releaseSubscribeAck());
      expect(result.current.score).toBe(85);
      expect(result.current.screen).toMatchObject({ answer: { points: 85 } });
    });

    it('nor does it take back a better reply that beat it', () => {
      const { result } = renderHook(() => useWlLive(TID, 'player'));
      const live = sky();
      act(() => fakeSocket.fire('wl:dispatch', live));
      act(() => result.current.submitAnswer('Tibor Quennel'));
      act(() => fakeSocket.fire('wl:sky_late', late()));
      fakeSocket.deferSubscribeAck = true;
      act(() => fakeSocket.fire('connect', undefined));
      act(() => fakeSocket.answerSends[0].cb(null, { accepted: true, correct: true, points: 100, elapsedMs: 100 }));
      const { attempt_id, game_index, round_index, question_index, kind, question, evaluation, playableAt, deadlineAt } = live;
      fakeSocket.subscribeAck = { ok: true, seq: 1, snapshot: {
        status: 'game_live', server_now: Date.now(), game_index: 0, attempt: { attempt_id, game_index, round_index, question_index, kind, question, evaluation, playableAt, deadlineAt },
        your_answer: { correct: true, points: 85, elapsedMs: 900 }, your_last_answer: null, score: 85, board: [],
      } as unknown as WlSubscribeSnapshot };
      act(() => fakeSocket.releaseSubscribeAck());
      expect(result.current.score).toBe(100);
      expect(result.current.screen).toMatchObject({ answer: { points: 100 } });
    });

    it('points of an earlier question come with the board, once, beside those of the open one', () => {
      const { result } = renderHook(() => useWlLive(TID, 'player'));
      act(() => fakeSocket.fire('wl:dispatch', sky()));
      act(() => fakeSocket.fire('wl:dispatch', { ...sky(), seq: 3, attempt_id: 'attempt-3', question_index: 1 }));
      act(() => result.current.submitAnswer('Zorvan Peltik'));
      act(() => fakeSocket.answerSends[0].cb(null, { accepted: true, correct: true, points: 10, elapsedMs: 100 }));
      act(() => fakeSocket.fire('wl:sky_late', late()));
      expect(result.current.score).toBe(10);
      expect(result.current.screen).toMatchObject({ kind: 'question', answer: { points: 10 } });
      act(() => fakeSocket.fire('wl:phase', { type: 'phase', tournamentId: TID, seq: 4, serverNowAtEmit: Date.now(), game_index: 0, board: [{ user_id: 'me', nickname: 'Me', points: 85, time_ms_total: 0, rank: 1 }] }));
      expect(result.current.score).toBe(95);
      expect(result.current.board).toHaveLength(1);
    });

    it('an answer that was not right, or another show, changes no score', () => {
      const { result } = renderHook(() => useWlLive(TID, 'player'));
      act(() => fakeSocket.fire('wl:dispatch', sky()));
      act(() => fakeSocket.fire('wl:sky_late', late({ result: 'unsure', points: 0, added: 0 })));
      act(() => fakeSocket.fire('wl:sky_late', late({ tournamentId: 'other' })));
      expect(result.current.score).toBe(0);
      expect(result.current.late.map((l) => l.result)).toEqual(['unsure']);
    });

    const row = (points: number) => ({ user_id: 'me', nickname: 'Me', points, time_ms_total: 1_000, rank: 1 });
    const snapshot = (over: Partial<WlSubscribeSnapshot> = {}): WlSubscribeSnapshot => ({
      status: 'game_live', server_now: Date.now(), game_index: 0, attempt: null, your_answer: null, your_last_answer: null, score: 0, snapshot_seq: 1, board: [], ...over,
    } as WlSubscribeSnapshot);

    it('keeps the question over a foreground after the whistle, and the late verdict still counts', () => {
      const { result } = renderHook(() => useWlLive(TID, 'player'));
      act(() => fakeSocket.fire('wl:dispatch', sky({ deadlineAt: Date.now() - 500 })));
      act(() => result.current.submitAnswer('someone'));
      fakeSocket.subscribeAck = { ok: true, seq: 1, snapshot: snapshot() };
      act(() => { document.dispatchEvent(new Event('visibilitychange')); });
      expect(result.current.screen.kind).toBe('question');
      act(() => fakeSocket.answerSends[0]!.cb(null, { accepted: true, correct: true, points: 60, elapsedMs: 900 }));
      expect(result.current.score).toBe(60);
      expect(result.current.screen.kind === 'question' && result.current.screen.answer?.accepted).toBe(true);
    });

    it('points a snapshot already holds are not added again by the late reply', () => {
      const { result } = renderHook(() => useWlLive(TID, 'player'));
      const live = sky({ deadlineAt: Date.now() - 500 });
      act(() => fakeSocket.fire('wl:dispatch', live));
      act(() => result.current.submitAnswer('someone'));
      fakeSocket.subscribeAck = { ok: true, seq: 1, snapshot: snapshot({ score: 60, your_last_answer: { attempt_id: live.attempt_id, correct: true, points: 60, elapsedMs: 900 } }) };
      act(() => { document.dispatchEvent(new Event('visibilitychange')); });
      act(() => fakeSocket.answerSends[0]!.cb(null, { accepted: true, correct: true, points: 60, elapsedMs: 900 }));
      expect(result.current.score).toBe(60);
      expect(result.current.screen.kind === 'question' && result.current.screen.answer?.accepted).toBe(true);
    });

    it('a reconnect during the reveal brings the verdict the dropped reply had', () => {
      const { result } = renderHook(() => useWlLive(TID, 'player'));
      const live = sky();
      act(() => fakeSocket.fire('wl:dispatch', live));
      act(() => result.current.submitAnswer('someone'));
      act(() => fakeSocket.fire('disconnect', undefined));
      act(() => fakeSocket.fire('wl:reveal', { type: 'reveal', tournamentId: TID, seq: 2, serverNowAtEmit: Date.now(), attempt_id: live.attempt_id, evaluation: {}, board: [row(60)] }));
      fakeSocket.subscribeAck = { ok: true, seq: 2, snapshot: snapshot({ score: 60, your_last_answer: { attempt_id: live.attempt_id, correct: true, points: 60, elapsedMs: 900 } }) };
      act(() => fakeSocket.fire('connect', undefined));
      expect(result.current.score).toBe(60);
      expect(result.current.screen.kind === 'reveal' && result.current.screen.answer?.accepted).toBe(true);
    });

    it('a foreground does not open the box while an answer is still being checked', () => {
      const { result } = renderHook(() => useWlLive(TID, 'player'));
      const live = sky();
      act(() => fakeSocket.fire('wl:dispatch', live));
      act(() => result.current.submitAnswer('first'));
      const nonce = result.current.retryNonce;
      fakeSocket.subscribeAck = { ok: true, seq: 1, snapshot: snapshot({ attempt: live as unknown as WlSubscribeSnapshot['attempt'] }) };
      act(() => { document.dispatchEvent(new Event('visibilitychange')); });
      act(() => result.current.submitAnswer('second'));
      expect(fakeSocket.answerSends).toHaveLength(1);
      expect(result.current.retryNonce).toBe(nonce);
    });

    const hit: WlAnswerAck = { accepted: true, correct: true, points: 60, elapsedMs: 900 };
    const closed: WlAnswerAck = { accepted: false, reason: 'closed' };
    const reveal = (attempt: WlDispatchEventPayload, points: number) =>
      ({ type: 'reveal', tournamentId: TID, seq: 2, serverNowAtEmit: Date.now(), attempt_id: attempt.attempt_id, evaluation: {}, board: [row(points)] });
    const drop = () => act(() => fakeSocket.fire('disconnect', undefined));
    const back = (snap = snapshot()) => {
      fakeSocket.subscribeAck = { ok: true, seq: 1, snapshot: snap };
      act(() => fakeSocket.fire('connect', undefined));
    };
    const open = (over: Partial<WlDispatchEventPayload> = {}) => {
      const hook = renderHook(() => useWlLive(TID, 'player'));
      const live = sky(over);
      act(() => fakeSocket.fire('wl:dispatch', live));
      act(() => hook.result.current.submitAnswer('first'));
      return { ...hook, live, snap: snapshot({ attempt: live as unknown as WlSubscribeSnapshot['attempt'] }) };
    };

    it('an answer cut off mid-check is asked about again after the reconnect, with the box shut meanwhile', () => {
      const { result, live, snap } = open();
      const nonce = result.current.retryNonce;
      drop();
      expect(result.current.recovering).toBe(live.attempt_id);
      act(() => result.current.submitAnswer('second'));
      expect(fakeSocket.answerSends).toHaveLength(1);
      back(snap);
      expect(fakeSocket.answerSends).toHaveLength(2);
      expect(fakeSocket.answerSends[1]!.data).toEqual(fakeSocket.answerSends[0]!.data);
      expect(result.current.retryNonce).toBe(nonce);
      // The dropped send's own callback fails later: it no longer speaks for the player.
      act(() => fakeSocket.answerSends[0]!.cb(new Error('disconnected')));
      expect(result.current.recovering).toBe(live.attempt_id);
      act(() => fakeSocket.answerSends[1]!.cb(null, hit));
      expect(result.current.recovering).toBeNull();
      expect(result.current.score).toBe(60);
      expect(result.current.screen.kind === 'question' && result.current.screen.answer?.accepted).toBe(true);
    });

    it('a wrong answer cut off mid-check opens the box again once the verdict is back', () => {
      const { result, snap } = open();
      drop();
      back(snap);
      act(() => fakeSocket.answerSends[1]!.cb(null, { accepted: false, reason: 'wrong', lock_ms: 0 }));
      expect(result.current.recovering).toBeNull();
      act(() => result.current.submitAnswer('second'));
      expect(fakeSocket.answerSends[2]!.data.answer).toBe('second');
    });

    it('"closed" before the reveal is not a verdict: the reveal asks once more and the points are counted once', () => {
      const { result, live, snap } = open();
      drop();
      back(snap);
      act(() => fakeSocket.answerSends[1]!.cb(null, closed));
      expect(result.current.recovering).toBe(live.attempt_id);
      act(() => fakeSocket.fire('wl:reveal', reveal(live, 60)));
      expect(result.current.recovering).toBe(live.attempt_id);
      act(() => fakeSocket.answerSends[2]!.cb(null, hit));
      expect(result.current.score).toBe(60);
      expect(result.current.screen.kind === 'reveal' && result.current.screen.answer?.accepted).toBe(true);
      expect(result.current.recovering).toBeNull();
    });

    it('a reconnect after the whistle waits for the reveal, and "closed" there is final', () => {
      const { result, live, snap } = open({ deadlineAt: Date.now() - 500 });
      const nonce = result.current.retryNonce;
      drop();
      back(snap);
      expect(fakeSocket.answerSends).toHaveLength(1);
      act(() => fakeSocket.fire('wl:reveal', reveal(live, 0)));
      expect(fakeSocket.answerSends).toHaveLength(2);
      act(() => fakeSocket.answerSends[1]!.cb(null, closed));
      expect(result.current.recovering).toBeNull();
      expect(result.current.retryNonce).toBe(nonce + 1);
    });

    it('a reply lost without a disconnect is asked for at the reveal too', () => {
      const { result, live } = open({ deadlineAt: Date.now() - 500 });
      act(() => fakeSocket.answerSends[0]!.cb(new Error('timeout')));
      expect(result.current.recovering).toBe(live.attempt_id);
      act(() => fakeSocket.fire('wl:reveal', reveal(live, 60)));
      act(() => fakeSocket.answerSends[1]!.cb(null, hit));
      expect(result.current.score).toBe(60);
      expect(result.current.recovering).toBeNull();
    });

    it('two timeouts open the box again, and the reveal still brings the verdict the server had', () => {
      const { result, live } = open();
      act(() => fakeSocket.answerSends[0]!.cb(new Error('timeout')));
      act(() => fakeSocket.answerSends[1]!.cb(new Error('timeout')));
      expect(result.current.recovering).toBeNull();
      act(() => fakeSocket.fire('wl:reveal', reveal(live, 60)));
      expect(result.current.recovering).toBe(live.attempt_id);
      act(() => fakeSocket.answerSends[2]!.cb(null, hit));
      expect(result.current.score).toBe(60);
      expect(result.current.screen.kind === 'reveal' && result.current.screen.answer?.accepted).toBe(true);
    });

    it('a doubt that comes back for a resend is not final: the reveal asks for the stored answer', () => {
      const { result, live, snap } = open();
      drop();
      back(snap);
      act(() => fakeSocket.answerSends[1]!.cb(null, { accepted: false, reason: 'unsure', lock_ms: 0 }));
      expect(result.current.recovering).toBeNull();
      act(() => fakeSocket.fire('wl:reveal', reveal(live, 60)));
      act(() => fakeSocket.answerSends[2]!.cb(null, hit));
      expect(result.current.screen.kind === 'reveal' && result.current.screen.answer?.accepted).toBe(true);
    });

    it('a reply still missing at the reveal is asked for at once, not after its timeout', () => {
      const { result, live } = open();
      act(() => fakeSocket.fire('wl:reveal', reveal(live, 60)));
      expect(fakeSocket.answerSends).toHaveLength(2);
      act(() => fakeSocket.answerSends[1]!.cb(null, hit));
      act(() => fakeSocket.answerSends[0]!.cb(null, hit));
      expect(result.current.score).toBe(60);
      expect(result.current.recovering).toBeNull();
    });

    it('a snapshot read before the answer was stored does not take the recovered answer back', () => {
      const { result, snap } = open();
      drop();
      back(snap);
      fakeSocket.deferSubscribeAck = true;
      act(() => { document.dispatchEvent(new Event('visibilitychange')); });
      act(() => fakeSocket.answerSends[1]!.cb(null, hit));
      act(() => fakeSocket.releaseSubscribeAck());
      expect(result.current.score).toBe(60);
      expect(result.current.screen.kind === 'question' && result.current.screen.answer?.accepted).toBe(true);
      act(() => result.current.submitAnswer('second'));
      expect(fakeSocket.answerSends).toHaveLength(2);
    });

    it('nothing is sent again once the snapshot brought the answer, or after a cancellation', () => {
      const first = open();
      drop();
      fakeSocket.subscribeAck = { ok: true, seq: 2, snapshot: snapshot({ score: 60, your_last_answer: { attempt_id: first.live.attempt_id, correct: true, points: 60, elapsedMs: 900 } }) };
      fakeSocket.deferSubscribeAck = true;
      act(() => fakeSocket.fire('connect', undefined));
      act(() => fakeSocket.fire('wl:reveal', reveal(first.live, 60)));
      act(() => fakeSocket.releaseSubscribeAck());
      const sent = fakeSocket.answerSends.length;
      drop();
      act(() => fakeSocket.fire('connect', undefined));
      act(() => fakeSocket.releaseSubscribeAck());
      expect(fakeSocket.answerSends).toHaveLength(sent);
      first.unmount();

      fakeSocket = new FakeSocket();
      const second = open();
      drop();
      back(second.snap);
      act(() => fakeSocket.fire('wl:cancellation', { type: 'cancellation', tournamentId: TID, seq: 5, serverNowAtEmit: Date.now() }));
      act(() => fakeSocket.answerSends[1]!.cb(new Error('timeout')));
      expect(fakeSocket.answerSends).toHaveLength(2);
      expect(second.result.current.screen.kind).toBe('cancelled');
    });

    it('a server error at the reveal is asked about again, and is never a miss', () => {
      vi.useFakeTimers();
      try {
        const { result, live } = open();
        act(() => fakeSocket.fire('wl:reveal', reveal(live, 60)));
        const nonce = result.current.retryNonce;
        const error: WlAnswerAck = { accepted: false, reason: 'invalid' };
        for (let i = 1; i <= 4; i += 1) {
          expect(fakeSocket.answerSends).toHaveLength(i + 1);
          act(() => fakeSocket.answerSends[i]!.cb(null, error));
          expect(result.current.recovering).toBe(live.attempt_id);
          act(() => { vi.advanceTimersByTime(1_000); });
        }
        // Nobody could say: still not a miss, and a reconnect asks again.
        expect(fakeSocket.answerSends).toHaveLength(5);
        expect(result.current.retryNonce).toBe(nonce);
        expect(result.current.recovering).toBe(live.attempt_id);
        drop();
        fakeSocket.subscribeAck = { ok: true, seq: 2, snapshot: null };
        act(() => fakeSocket.fire('connect', undefined));
        expect(fakeSocket.answerSends).toHaveLength(6);
        act(() => fakeSocket.answerSends[5]!.cb(null, hit));
        expect(result.current.recovering).toBeNull();
        expect(result.current.score).toBe(60);
        expect(result.current.screen.kind === 'reveal' && result.current.screen.answer?.accepted).toBe(true);
      } finally {
        vi.useRealTimers();
      }
    });

    it.each([['the first', 1], ['the second', 2]])('a slow reveal lookup is asked for again, and whichever reply comes first counts once (%s)', (_, winner) => {
      vi.useFakeTimers();
      try {
        const { result, live } = open();
        act(() => fakeSocket.fire('wl:reveal', reveal(live, 60)));
        expect(fakeSocket.answerSends).toHaveLength(2);
        act(() => { vi.advanceTimersByTime(1_500); });
        expect(fakeSocket.answerSends).toHaveLength(3);
        act(() => fakeSocket.answerSends[winner]!.cb(null, hit));
        const nonce = result.current.retryNonce;
        act(() => fakeSocket.answerSends[3 - winner]!.cb(null, closed));
        act(() => { vi.advanceTimersByTime(5_000); });
        expect(fakeSocket.answerSends).toHaveLength(3);
        expect(result.current.retryNonce).toBe(nonce);
        expect(result.current.recovering).toBeNull();
        expect(result.current.score).toBe(60);
        expect(result.current.screen.kind === 'reveal' && result.current.screen.answer?.accepted).toBe(true);
      } finally {
        vi.useRealTimers();
      }
    });

    it('reveal lookups that all time out stay open, not a miss', () => {
      vi.useFakeTimers();
      try {
        const { result, live } = open();
        act(() => fakeSocket.fire('wl:reveal', reveal(live, 60)));
        const nonce = result.current.retryNonce;
        act(() => { vi.advanceTimersByTime(1_500); });
        act(() => { vi.advanceTimersByTime(1_500); });
        act(() => { vi.advanceTimersByTime(1_500); });
        act(() => { vi.advanceTimersByTime(1_500); });
        expect(fakeSocket.answerSends).toHaveLength(5);
        for (let i = 1; i <= 4; i += 1) act(() => fakeSocket.answerSends[i]!.cb(new Error('timeout')));
        expect(result.current.recovering).toBe(live.attempt_id);
        expect(result.current.retryNonce).toBe(nonce);
      } finally {
        vi.useRealTimers();
      }
    });

    it('a retry waiting after a server error is not sent once the question is gone', () => {
      vi.useFakeTimers();
      try {
        const { live } = open();
        act(() => fakeSocket.fire('wl:reveal', reveal(live, 60)));
        act(() => fakeSocket.answerSends[1]!.cb(null, { accepted: false, reason: 'invalid' }));
        act(() => fakeSocket.fire('wl:game_result', { type: 'game_result', tournamentId: TID, seq: 3, serverNowAtEmit: Date.now(), board: [], eliminated_user_ids: [] }));
        act(() => { vi.advanceTimersByTime(5_000); });
        expect(fakeSocket.answerSends).toHaveLength(2);
      } finally {
        vi.useRealTimers();
      }
    });

    it('a failed resubscribe does not keep the box shut: the lost answer is asked about anyway', () => {
      const { result } = open();
      drop();
      fakeSocket.subscribeAck = { ok: false, reason: 'invalid' };
      act(() => fakeSocket.fire('connect', undefined));
      expect(fakeSocket.answerSends).toHaveLength(2);
      act(() => fakeSocket.answerSends[1]!.cb(null, { accepted: false, reason: 'wrong', lock_ms: 0 }));
      expect(result.current.recovering).toBeNull();
      act(() => result.current.submitAnswer('second'));
      expect(fakeSocket.answerSends[2]!.data.answer).toBe('second');
    });

    it('a lookup that times out after the snapshot settled the answer is not repeated', () => {
      const { result, live } = open();
      drop();
      fakeSocket.subscribeAck = { ok: true, seq: 2, snapshot: snapshot({ score: 60, your_last_answer: { attempt_id: live.attempt_id, correct: true, points: 60, elapsedMs: 900 } }) };
      fakeSocket.deferSubscribeAck = true;
      act(() => fakeSocket.fire('connect', undefined));
      act(() => fakeSocket.fire('wl:reveal', reveal(live, 60)));
      expect(fakeSocket.answerSends).toHaveLength(2);
      act(() => fakeSocket.releaseSubscribeAck());
      act(() => fakeSocket.answerSends[1]!.cb(new Error('timeout')));
      expect(fakeSocket.answerSends).toHaveLength(2);
      expect(result.current.score).toBe(60);
    });

    it('the next question ends the wait for a lost verdict', () => {
      const { result } = open();
      drop();
      act(() => fakeSocket.fire('wl:dispatch', { ...sky(), seq: 3, attempt_id: 'attempt-3', question_index: 1 }));
      expect(result.current.recovering).toBeNull();
      back();
      expect(fakeSocket.answerSends).toHaveLength(1);
    });

    it('the reveal corrects a snapshot whose score was read before the answer was stored', () => {
      const { result, live } = open({ deadlineAt: Date.now() - 500 });
      drop();
      back(snapshot({ score: 0, your_last_answer: { attempt_id: live.attempt_id, correct: true, points: 60, elapsedMs: 900 } }));
      expect(result.current.score).toBe(0);
      act(() => fakeSocket.fire('wl:reveal', reveal(live, 60)));
      expect(result.current.score).toBe(60);
    });

    it('a reveal that beats the reply already has the points, and the reply does not add them twice', () => {
      const { result } = renderHook(() => useWlLive(TID, 'player'));
      const live = sky();
      act(() => fakeSocket.fire('wl:dispatch', live));
      act(() => result.current.submitAnswer('someone'));
      act(() => fakeSocket.fire('wl:reveal', { type: 'reveal', tournamentId: TID, seq: 2, serverNowAtEmit: Date.now(), attempt_id: live.attempt_id, evaluation: {}, board: [row(60)] }));
      expect(result.current.score).toBe(60);
      act(() => fakeSocket.answerSends[0]!.cb(null, { accepted: true, correct: true, points: 60, elapsedMs: 900 }));
      expect(result.current.score).toBe(60);
    });

    it('sends nothing again once the show is left', () => {
      const { result, unmount } = renderHook(() => useWlLive(TID, 'player'));
      act(() => fakeSocket.fire('wl:dispatch', sky()));
      act(() => result.current.submitAnswer('someone'));
      unmount();
      fakeSocket.answerSends[0]!.cb(new Error('timeout'));
      expect(fakeSocket.answerSends).toHaveLength(1);
    });
  });
});
