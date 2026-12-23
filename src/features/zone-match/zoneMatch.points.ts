/** The old ranked's points for an answer: 1 per second left, so the quicker the answer, the bigger the number. */

import type { DuelSide } from '@/features/numeric-question/numericDuel';
import { questionMs, type Mcq } from './zoneMatch.machine';
import { answerPoints } from './zoneMatch.shootout';
import { HIDDEN_ANSWER } from './zoneMatch.view';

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

/** Theirs once the answers show (null: no answer): next to your right answer, more if they were quicker, less if not. */
export function pointsAtReveal(mcq: Mcq, mine: number | null): number | null {
  const ms = timeOf(mcq, 'opponent');
  const yours = timeOf(mcq, 'player');
  if (mcq.answers.opponent === null || ms === null) return null;
  if (mcq.answers.opponent !== mcq.question.correctIndex) return 0;
  const points = pointsIn(mcq, ms);
  if (!mine || yours === null) return points;
  return ms === yours ? mine : ms < yours ? Math.max(points, mine + 1) : Math.max(1, Math.min(points, mine - 1));
}
