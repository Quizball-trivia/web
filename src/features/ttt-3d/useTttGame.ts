'use client';

/**
 * The mock match: the game reducer, its clocks (turn timeouts, the end of a lock) and the mock rival — who thinks,
 * picks a square, and usually names a footballer who fits. `demo`: the autopilot plays your side too (and moves on to
 * the next board), for screenshots and frame-rate runs.
 */

import { useCallback, useEffect, useReducer, useState } from 'react';
import { BOARD_TIMING, initialState, pickCell, pickName, reduce, rivalTakesDraw, settle, turnDeadline, type TttAction, type TttState, type TttTiming } from './ttt3d.game';

type Act = TttAction extends infer A ? (A extends { now: number } ? Omit<A, 'now'> : A) : never;

const step = (s: TttState, a: TttAction | { type: 'tick'; now: number }): TttState => (a.type === 'tick' ? settle(s, a.now) : reduce(s, a));

/** Autopilot: off, a normal match, or a scripted one (you always right and the rival always wrong, or the reverse). */
export type TttDemo = false | 'auto' | 'win' | 'lose';

/** `manual` (the playground): nobody moves on their own and nothing moves on; every beat waits for a press. */
export function useTttGame(demo: TttDemo, timing: TttTiming = BOARD_TIMING, manual = false, autoNext = true) {
  const [state, dispatch] = useReducer(step, undefined, () => initialState(performance.now(), 1, timing));
  // The time the screen was last brought up to date (input opens at a lock's end).
  const [clock, setClock] = useState(() => performance.now());

  const act = useCallback((a: Act) => {
    const now = performance.now();
    setClock(now);
    dispatch({ ...a, now } as TttAction);
  }, []);

  // A lock ending (intro over, a claim played out): the board goes live.
  useEffect(() => {
    const wait = state.lockedUntil - performance.now();
    if (wait <= 0) return;
    const id = window.setTimeout(() => {
      const now = performance.now();
      setClock(now);
      dispatch({ type: 'tick', now });
    }, wait + 10);
    return () => window.clearTimeout(id);
  }, [state.lockedUntil]);

  const live = state.status === 'play' && clock >= state.lockedUntil && !state.draw.pending;

  // The turn clock running out.
  useEffect(() => {
    if (!live || manual) return;
    const id = window.setTimeout(() => act({ type: 'timeout' }), Math.max(0, turnDeadline(state) - performance.now()) + 20);
    return () => window.clearTimeout(id);
  }, [live, manual, state, act]);

  // The rival's turn (and yours on autopilot): think, then answer.
  useEffect(() => {
    if (!live || manual) return;
    if (state.turn === 'you' && !demo) return;
    const think = state.turn === 'rival' ? 1500 + Math.random() * 1700 : 900 + Math.random() * 1100;
    const id = window.setTimeout(() => {
      const cell = pickCell(state.cells, state.turn);
      const sure = (demo === 'win') === (state.turn === 'you');
      const accuracy = demo === 'win' || demo === 'lose' ? (sure ? 1 : 0) : state.turn === 'you' ? 0.9 : 0.8;
      act({ type: 'answer', cell, name: pickName(state, cell, Math.random, accuracy) });
    }, think);
    return () => window.clearTimeout(id);
  }, [live, manual, state, demo, act]);

  // Your draw offer: the rival answers.
  useEffect(() => {
    if (state.draw.pending !== 'you' || manual) return;
    const id = window.setTimeout(() => act({ type: 'answerDraw', accept: rivalTakesDraw(state) }), 1400);
    return () => window.clearTimeout(id);
  }, [state, manual, act]);

  // Autopilot: the next board once the celebration has played (a screen that shows its own result moves on itself).
  useEffect(() => {
    if (!demo || manual || !autoNext || (state.status !== 'won' && state.status !== 'drawn')) return;
    const id = window.setTimeout(() => act({ type: 'next' }), state.status === 'won' ? 11000 : 6500);
    return () => window.clearTimeout(id);
  }, [demo, manual, autoNext, state.status, act]);

  return { state, act, live };
}
