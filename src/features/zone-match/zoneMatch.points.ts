/** The old ranked's points for an answer: 1 per second left, so the quicker the answer, the bigger the number. */

import type { DuelSide } from '@/features/numeric-question/numericDuel';
import { questionMs, type Mcq } from './zoneMatch.machine';
import { answerPoints } from './zoneMatch.shootout';
import { HIDDEN_ANSWER } from './zoneMatch.view';

/** An answer's time as both screens write it: "3.2". */
export const answerSeconds = (ms: number) => (Math.max(0, ms) / 1000).toFixed(1);

const timeOf = (mcq: Mcq, side: DuelSide) => (mcq.answeredAt[side] === null ? null : mcq.answeredAt[side]! - mcq.startedAt);
const pointsIn = (mcq: Mcq, ms: number) => answerPoints(true, ms, questionMs(mcq)) / 10;

/**
 * Your points the moment your answer shows right or wrong (null before that), 0 for a wrong one. The opponent's still
 * hidden time decides who gets more, so room is left for it: never the lowest number when you are first, nor the highest
 * when they were.
 */
export function pointsAtTap(mcq: Mcq, opponentAnswered: boolean): number | null {
  const answer = mcq.answers.player;
  const ms = timeOf(mcq, 'player');
  if (answer === null || ms === null) return null;
  const result = mcq.mine ?? (mcq.question.correctIndex === HIDDEN_ANSWER ? null : answer === mcq.question.correctIndex ? 'correct' : 'wrong');
  if (result === null) return null;
  if (result === 'wrong') return 0;
  const second = opponentAnswered || mcq.answers.opponent !== null;
  return second ? Math.max(1, Math.min(pointsIn(mcq, ms), pointsIn(mcq, 0) - 1)) : Math.max(2, pointsIn(mcq, ms));
}

/**
 * Both numbers once the answers show (null: no answer). Yours stays as it flew and theirs goes above or below it by who
 * was quicker; yours gives way only where the scale has no room left.
 */
export function pointsAtReveal(mcq: Mcq, shown: number | null): Record<DuelSide, number | null> {
  const mine = timeOf(mcq, 'player');
  const ms = timeOf(mcq, 'opponent');
  const player = mcq.answers.player === null ? null : shown;
  if (mcq.answers.opponent === null || ms === null) return { player, opponent: null };
  if (mcq.answers.opponent !== mcq.question.correctIndex) return { player, opponent: 0 };
  const points = pointsIn(mcq, ms);
  if (!player || mine === null) return { player, opponent: points };
  if (ms === mine) return { player, opponent: player };
  if (ms < mine) {
    const opponent = Math.min(pointsIn(mcq, 0), Math.max(points, player + 1));
    return { player: Math.min(player, opponent - 1), opponent };
  }
  const first = Math.max(2, player);
  return { player: first, opponent: Math.min(points, first - 1) };
}
