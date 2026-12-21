/**
 * The full-time replay of the winning goal. Pure: which goal decided the match, the states the 3D scene plays it from,
 * and the slow-motion clock it runs on. Client only (the engine, zoneMatch.machine, is not touched): a goal is noted as
 * its outcome is on screen, so a player who joined after it simply gets no replay.
 */

import type { DuelSide } from '@/features/numeric-question/numericDuel';
import type { MatchState } from './zoneMatch.machine';
import type { SceneClock } from './zoneMatch3d.clock';

export interface GoalMoment {
  duelNo: number;
  scorer: DuelSide;
  /** The score with this goal counted. */
  score: Record<DuelSide, number>;
  /** The match as the goal's outcome played (what the scene replays). */
  state: MatchState;
}

/** The goal on screen right now, if there is one (open play only: a shootout kick is not replayed). */
export function goalMomentOf(state: MatchState): GoalMoment | null {
  if (state.stage !== 'play' || state.battleStep !== 'outcome' || state.outcome?.kind !== 'goal' || !state.outcomeFrom) return null;
  return { duelNo: state.duelNo, scorer: state.outcome.scorer, score: { ...state.score }, state };
}

/** `log` with the goal on screen added; the same array when there is nothing new. A new match starts it empty. */
export function recordGoal(log: GoalMoment[], state: MatchState): GoalMoment[] {
  if (state.stage !== 'play' && state.stage !== 'shootout' && state.stage !== 'fulltime') return log.length ? [] : log;
  const moment = goalMomentOf(state);
  if (!moment || log.some((g) => g.duelNo === moment.duelNo)) return log;
  return [...log, moment];
}

/**
 * The live room's log. Its board and its results screen are separate components (the room kit swaps them), so the
 * goals are kept here by match id; only the latest match is kept.
 */
let kept: { matchId: string; log: GoalMoment[] } | null = null;
export function noteGoal(matchId: string, state: MatchState): void {
  kept = { matchId, log: recordGoal(kept?.matchId === matchId ? kept.log : [], state) };
}
const NO_GOALS: GoalMoment[] = [];
export const goalsOf = (matchId: string): GoalMoment[] => (kept?.matchId === matchId ? kept.log : NO_GOALS);

/**
 * The goal that won it: the winner's goal that put them ahead for good. Null for a draw, a match settled on penalties
 * or by someone leaving while behind, or when that goal wasn't seen here.
 */
export function decisiveGoal(log: GoalMoment[], final: Record<DuelSide, number>, winner: DuelSide | null): GoalMoment | null {
  if (!winner) return null;
  const loser: DuelSide = winner === 'player' ? 'opponent' : 'player';
  if (final[winner] <= final[loser]) return null;
  // Ahead for good from the goal that took the winner one past the loser's final tally.
  const decisive = log.find((g) => g.scorer === winner && g.score[winner] === final[loser] + 1);
  if (!decisive) return null;
  // The log must agree with the final score (a missed goal in between would name the wrong one).
  const last = log[log.length - 1];
  return last.score.player === final.player && last.score.opponent === final.opponent ? decisive : null;
}

/** The moment before the goal: both players at the duel's spots, the score without it. The scene opens on this. */
export function prerollState(moment: GoalMoment): MatchState {
  const s = moment.state;
  return {
    ...s,
    battleStep: 'mcqReveal',
    outcome: null,
    outcomeNote: null,
    possession: s.outcomeFrom ?? s.possession,
    outcomeFrom: null,
    score: { ...s.score, [moment.scorer]: Math.max(0, s.score[moment.scorer] - 1) },
  };
}

/** The slow part of a goal, in seconds from the start of its outcome: from just before the boot meets the ball. */
export interface SlowWindow {
  from: number;
  to: number;
}

/**
 * The slow part of a goal with these beats: the strike, the flight and the net taking the ball. It ends by the time
 * the scorer starts to celebrate, so the celebration plays at full speed.
 */
export function slowWindow(beats: { contact: number; arrival: number; celebrate?: number }): SlowWindow {
  const from = Math.max(0, beats.contact - 0.12);
  const to = Math.min(beats.arrival + 0.45, beats.celebrate ?? Infinity);
  return { from, to: Math.max(to, beats.arrival) };
}

/** How slow the slow part runs. */
export const REPLAY_RATE = 0.4;
/** Seconds of the scorer's celebration the replay keeps after the slow part. */
export const REPLAY_TAIL_S = 2.1;

/** Real seconds the replay runs for, from the start of the goal's outcome. */
export const replayLength = (w: SlowWindow, rate = REPLAY_RATE) => w.from + (w.to - w.from) / rate + REPLAY_TAIL_S;

export interface SlowMoClock extends SceneClock {
  /** Start the goal now: real time up to the window, slow through it, real time after. */
  arm(window: SlowWindow): void;
  /** Hears, as the clock is armed, how many real seconds the replay will run. */
  listen(onArm: (seconds: number) => void): void;
}

/**
 * A scene clock that follows real time until `arm`, then slows through the window. Continuous (it never jumps), so
 * everything on it (the players, the net, the crowd) stays in step.
 */
export function slowMoClock(rate = REPLAY_RATE, real: () => number = () => performance.now() / 1000): SlowMoClock {
  let onArm: ((seconds: number) => void) | null = null;
  let armed: { at: number; from: number; to: number; span: number } | null = null;
  const elapsed = () => (armed ? real() - armed.at : 0);
  return {
    listen(fn) {
      onArm = fn;
    },
    arm(window) {
      const from = Math.max(0, window.from);
      const to = Math.max(from, window.to);
      armed = { at: real(), from, to, span: (to - from) / rate };
      onArm?.(replayLength({ from, to }, rate));
    },
    now() {
      if (!armed) return real();
      const e = elapsed();
      if (e < armed.from) return armed.at + e;
      if (e < armed.from + armed.span) return armed.at + armed.from + (e - armed.from) * rate;
      return armed.at + armed.to + (e - armed.from - armed.span);
    },
    rate() {
      if (!armed) return 1;
      const e = elapsed();
      return e >= armed.from && e < armed.from + armed.span ? rate : 1;
    },
  };
}
