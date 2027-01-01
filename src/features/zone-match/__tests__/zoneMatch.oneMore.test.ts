import { describe, expect, it } from 'vitest';
import { SAMPLE_NUMERIC_QUESTIONS } from '@/features/numeric-question/sampleNumericQuestions';
import type { GameQuestion } from '@/lib/domain';
import { IDLE, LATE_ANSWER_MS, MCQ_MS, MCQ_READ_MS, MCQ_REVEAL_MS, reducer, SHOOTOUT_INTRO_MS, type Category, type Content, type MatchState } from '../zoneMatch.machine';
import { withRandom } from '../zoneMatch.random';

const categories: Category[] = Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, name: `Category ${i}`, imageUrl: null, icon: null }));
const questionsOf = (categoryId: string, n: number): GameQuestion[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${categoryId}-q${i}`, prompt: `Made-up ${i}`, options: ['a', 'b', 'c', 'd'], correctIndex: i % 4, categoryId }) as GameQuestion);
const contentOf = (each: number): Content => ({
  mcqByCategory: Object.fromEntries(categories.map((c) => [c.id, questionsOf(c.id, each)])),
  fallbackMcqs: questionsOf('general', 30),
  numerics: SAMPLE_NUMERIC_QUESTIONS,
});
const content = contentOf(10);

/** The first question of the match, asked at 0: the ball in the centre with `attacker`. */
function asked(from: Content = content): MatchState {
  let s = withRandom(3, () => reducer(IDLE, { type: 'RESTART', categoryPool: categories, decks: null, windowMode: 'question', now: 0 }));
  for (let i = 0; i < 50 && !(s.stage === 'play' && s.battleStep === 'mcq'); i += 1) s = withRandom(i, () => reducer(s, { type: 'ADVANCE', content: from, now: s.advanceAt ?? 0 }));
  expect(s.battleStep).toBe('mcq');
  return s;
}

type Tap = 'right' | 'wrong' | null;
/** Both sides' answers (null: none), then past the reveal. */
function settled(s: MatchState, you: Tap, them: Tap, from: Content = content): MatchState {
  const right = s.mcq!.question.correctIndex;
  let next = s;
  for (const [side, tap] of [['player', you], ['opponent', them]] as const) {
    if (tap) next = reducer(next, { type: 'ANSWER', side, index: tap === 'right' ? right : (right + 1) % 4, now: s.mcq!.startedAt + 1_000 });
  }
  if (next.battleStep === 'mcq') next = reducer(next, { type: 'ADVANCE', content: from, now: next.advanceAt! });
  expect(next.battleStep).toBe('mcqReveal');
  return withRandom(9, () => reducer(next, { type: 'ADVANCE', content: from, now: next.advanceAt! }));
}

describe('nobody right: one more question', () => {
  it('from the same category, unseen, with the ball, the round and the duel where they were', () => {
    const first = asked();
    const again = settled(first, 'wrong', 'wrong');
    expect(again.battleStep).toBe('mcq');
    expect(again.mcq!.extra).toBe(true);
    expect(again.mcq!.question.id).not.toBe(first.mcq!.question.id);
    expect(again.mcq!.question.categoryId).toBe(first.mcq!.question.categoryId);
    expect(again.mcq!.key).not.toBe(first.mcq!.key);
    expect(again.mcq!.answers).toEqual({ player: null, opponent: null });
    expect(again).toMatchObject({ possession: first.possession, round: first.round, duelNo: first.duelNo, duelInRound: first.duelInRound, score: first.score, outcome: null });
    // Its own reading time and clock.
    const from = first.mcq!.startedAt + 1_000 + MCQ_REVEAL_MS;
    expect(again.mcq).toMatchObject({ startedAt: from + MCQ_READ_MS, deadline: from + MCQ_READ_MS + MCQ_MS });
    expect(again.advanceAt).toBe(from + MCQ_READ_MS + MCQ_MS + LATE_ANSWER_MS);
    expect(again.answerLog.player).toEqual(['wrong']);
  });

  it('is settled as any question: one right wins it, both right go to the number', () => {
    const again = settled(asked(), 'wrong', 'wrong');
    const { attacker } = again.possession;
    const attackerRight = attacker === 'player' ? settled(again, 'right', 'wrong') : settled(again, 'wrong', 'right');
    expect(attackerRight.outcome).toMatchObject({ kind: 'advance', next: { attacker, zone: 'opponent' } });
    expect(settled(again, 'right', 'right').battleStep).toBe('numeric');
  });

  it('comes once: nobody right again, and the ball changes hands', () => {
    const again = settled(asked(), 'wrong', 'wrong');
    const lost = settled(again, 'wrong', 'wrong');
    expect(lost.battleStep).toBe('outcome');
    expect(lost.outcome).toMatchObject({ kind: 'bothWrong', roundOver: true });
    expect(lost.possession.attacker).not.toBe(again.possession.attacker);
  });

  it('comes when one of them tried, not when neither answered', () => {
    expect(settled(asked(), 'wrong', null).mcq!.extra).toBe(true);
    expect(settled(asked(), null, 'wrong').mcq!.extra).toBe(true);
    expect(settled(asked(), null, null).outcome?.kind).toBe('bothWrong');
  });

  it('never comes from another category: with none left the ball changes hands', () => {
    const one = contentOf(1);
    expect(settled(asked(one), 'wrong', 'wrong', one).outcome?.kind).toBe('bothWrong');
  });

  it('a later duel of the same attack gets its own', () => {
    const again = settled(asked(), 'wrong', 'wrong');
    let s = again.possession.attacker === 'player' ? settled(again, 'right', 'wrong') : settled(again, 'wrong', 'right');
    s = withRandom(4, () => reducer(s, { type: 'ADVANCE', content, now: s.advanceAt! }));
    expect(s.mcq!.extra).toBeUndefined();
    expect(settled(s, 'wrong', 'wrong').mcq!.extra).toBe(true);
  });

  it('a penalty nobody gets right is a miss', () => {
    let s = withRandom(1, () => reducer(IDLE, { type: 'LAB_SHOOTOUT', categoryPool: categories, opener: 'player', now: 0 }));
    s = withRandom(2, () => reducer(s, { type: 'ADVANCE', content, now: SHOOTOUT_INTRO_MS }));
    const wrong = (s.mcq!.question.correctIndex + 1) % 4;
    for (const side of ['player', 'opponent'] as const) s = reducer(s, { type: 'ANSWER', side, index: wrong, now: s.mcq!.startedAt + 500 });
    s = withRandom(3, () => reducer(s, { type: 'ADVANCE', content, now: s.advanceAt! }));
    expect(s.shootout!.kicks).toMatchObject([{ result: 'missed' }]);
  });
});
