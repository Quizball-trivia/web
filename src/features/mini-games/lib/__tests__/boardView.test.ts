import { expect, it } from 'vitest';
import { aspectOf, boardView, WHOLE } from '../boardView';
import { buildTimeline, sampleTimeline, type TacticsGoalDef } from '../tacticsEngine';

const goal = (players: TacticsGoalDef['players'], steps: TacticsGoalDef['steps']): TacticsGoalDef => ({ id: 'x', title: '', options: [], answerIndex: -1, funFact: '', bonus: { question: '', options: [], answerIndex: -1 }, players, steps });
const corner = goal([{ id: 'a', team: 'attack', at: [66, 100] }, { id: 'b', team: 'attack', at: [30, 92] }, { id: 'gk', team: 'keeper', at: [34, 104] }],
  [{ player: 'a', kind: 'pass', to: [34, 96], duration: 1 }, { player: 'b', kind: 'run', to: [34, 96], duration: 1, withPrev: true }, { player: 'b', kind: 'shot', to: [36, 105], duration: 1 }]);

it('shows a move near the goal close up, with everybody and the goal in it the whole time', () => {
  const timeline = buildTimeline(corner), view = boardView(corner, timeline);
  expect(view.w).toBeLessThan(WHOLE.w * 0.75);
  expect(view.w / view.h).toBeGreaterThanOrEqual(1.19);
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
  const far = goal([{ id: 'a', team: 'attack', at: [34, 10] }], [{ player: 'a', kind: 'carry', to: [34, 90], duration: 5 }, { player: 'a', kind: 'shot', to: [34, 105], duration: 1 }]);
  expect(boardView(far, buildTimeline(far))).toEqual(WHOLE);
  expect(aspectOf(WHOLE)).toBe('113.60 / 74.00');
});
