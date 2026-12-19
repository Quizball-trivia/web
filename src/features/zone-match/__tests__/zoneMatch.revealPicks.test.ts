import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { revealedPicks } from '../zoneMatch.answer';

const mcq = (answers: [number | null, number | null], firstMiss: [number | null, number | null] = [null, null]) => ({
  answers: { player: answers[0], opponent: answers[1] },
  firstMiss: { player: firstMiss[0], opponent: firstMiss[1] },
});

describe('the reveal shows every option either side tapped', () => {
  it('before the reveal: only your own locked answer (theirs is not known yet)', () => {
    expect(revealedPicks(mcq([2, 1]), false)).toEqual({ mine: 2, theirs: null, myMiss: null, theirMiss: null });
    expect(revealedPicks(mcq([null, null], [0, 3]), false)).toEqual({ mine: null, theirs: null, myMiss: null, theirMiss: null });
  });

  it('at the reveal: both final answers', () => {
    expect(revealedPicks(mcq([2, 1]), true)).toEqual({ mine: 2, theirs: 1, myMiss: null, theirMiss: null });
    expect(revealedPicks(mcq([null, 1]), true)).toMatchObject({ mine: null, theirs: 1 });
    expect(revealedPicks(mcq([null, null]), true)).toEqual({ mine: null, theirs: null, myMiss: null, theirMiss: null });
  });

  it('a Second Ball miss with no second answer (the retry ran out) is that side’s pick', () => {
    expect(revealedPicks(mcq([null, null], [null, 3]), true)).toMatchObject({ theirs: 3, theirMiss: null });
    expect(revealedPicks(mcq([null, 0], [1, null]), true)).toMatchObject({ mine: 1, myMiss: null, theirs: 0 });
  });

  it('a Second Ball miss followed by another answer shows both taps', () => {
    expect(revealedPicks(mcq([0, 2], [null, 3]), true)).toEqual({ mine: 0, theirs: 2, myMiss: null, theirMiss: 3 });
    expect(revealedPicks(mcq([0, 2], [1, null]), true)).toEqual({ mine: 0, theirs: 2, myMiss: 1, theirMiss: null });
  });
});

describe('the penalty shootout keeps the question up while its answers are shown', () => {
  // The screen is a 3D scene (no canvas in the test runner): the rule is read from its source.
  const source = readFileSync(resolve(__dirname, '../ZoneMatchShootout.tsx'), 'utf8');
  it('draws the question through the battle of the points, revealed from then on', () => {
    expect(source).toContain("const showQuestion = (so.step === 'mcq' || so.step === 'battle') && mcq;");
    expect(source).toContain("revealed={so.step !== 'mcq'}");
  });
});
