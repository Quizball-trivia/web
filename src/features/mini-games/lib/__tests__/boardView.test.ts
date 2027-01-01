import { expect, it } from 'vitest';
import { aspectOf, boardView, PHONE_ASPECT, WHOLE } from '../boardView';
import { buildTimeline, sampleTimeline, type TacticsGoalDef } from '../tacticsEngine';

const goal = (players: TacticsGoalDef['players'], steps: TacticsGoalDef['steps']): TacticsGoalDef => ({ id: 'x', title: '', options: [], answerIndex: -1, funFact: '', bonus: { question: '', options: [], answerIndex: -1 }, players, steps });
const corner = goal([{ id: 'a', team: 'attack', at: [66, 100] }, { id: 'b', team: 'attack', at: [30, 92] }, { id: 'gk', team: 'keeper', at: [34, 104] }],
  [{ player: 'a', kind: 'pass', to: [34, 96], duration: 1 }, { player: 'b', kind: 'run', to: [34, 96], duration: 1, withPrev: true }, { player: 'b', kind: 'shot', to: [36, 105], duration: 1 }]);

it('leaves room for the leg of the one who strikes', () => {
  const timeline = buildTimeline(corner), view = boardView(corner, timeline), shot = timeline.steps.find((step) => step.kind === 'shot')!;
  expect(Math.min(shot.from[0] - view.y, view.y + view.h - shot.from[0])).toBeGreaterThanOrEqual(9);
});

it('shows a move near the goal close up, with everybody and the goal in it the whole time', () => {
  const timeline = buildTimeline(corner), view = boardView(corner, timeline);
  expect(view.w).toBeLessThan(WHOLE.w * 0.75);
  expect(view.w / view.h).toBeCloseTo(PHONE_ASPECT);
  expect(view.x + view.w).toBeCloseTo(WHOLE.x + WHOLE.w);
  for (let t = 0; t <= timeline.duration; t += 0.05) {
    const { players, ball } = sampleTimeline(corner, timeline, t);
    for (const [y, x] of [...Object.values(players), ball]) {
      expect(x).toBeGreaterThan(view.x); expect(x).toBeLessThan(view.x + view.w);
      expect(y).toBeGreaterThan(view.y); expect(y).toBeLessThan(view.y + view.h);
    }
  }
});

it('shows the whole pitch when the move begins in the own half', () => {
  const far = goal([{ id: 'a', team: 'attack', at: [34, 1] }], [{ player: 'a', kind: 'carry', to: [34, 90], duration: 5 }, { player: 'a', kind: 'shot', to: [34, 105], duration: 1 }]);
  const view = boardView(far, buildTimeline(far));
  expect([view.x, view.w, view.w / view.h]).toEqual([WHOLE.x, WHOLE.w, expect.closeTo(PHONE_ASPECT)]);
  // As much grass above the pitch as below it.
  expect(WHOLE.y - view.y).toBeCloseTo(view.y + view.h - WHOLE.y - WHOLE.h);
  expect(aspectOf(WHOLE)).toBe('113.60 / 74.00');
});

it('keeps somebody in it who runs back before the next look at him', () => {
  const back = goal([{ id: 'a', team: 'attack', at: [34, 90] }], [{ player: 'a', kind: 'carry', to: [34, 90], duration: 28 }, { player: 'a', kind: 'carry', to: [34, 30], duration: 0.1 }, { player: 'a', kind: 'carry', to: [34, 92], duration: 0.1 }, { player: 'a', kind: 'shot', to: [34, 105], duration: 1 }]);
  expect(boardView(back, buildTimeline(back)).x).toBeLessThanOrEqual(25);
});
