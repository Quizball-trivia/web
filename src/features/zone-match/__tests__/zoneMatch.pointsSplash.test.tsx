// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LAB_ENTRIES } from '../zoneMatch.lab';
import type { MatchState } from '../zoneMatch.machine';
import { HIDDEN_ANSWER } from '../zoneMatch.view';
import { PointsSplash, pointsFor } from '../ZoneMatchPointsSplash';

const START = 1_000_000;
const base = LAB_ENTRIES.find((e) => e.id === 'q-quick')!.question!.state(0, START);

/** The question as the server sends it online: which answer is right stays hidden, only whether yours was. */
function online(ms: number, right: boolean): MatchState {
  const mcq = base.mcq!;
  return {
    ...base,
    mcq: { ...mcq, question: { ...mcq.question, correctIndex: HIDDEN_ANSWER }, answers: { player: 1, opponent: 0 }, answeredAt: { player: START + ms, opponent: START + 900 }, mine: right ? 'correct' : 'wrong' },
  };
}

describe('the points beside a player', () => {
  it('+7 for the quickest right answer, down to +1', () => {
    expect([400, 1_500, 3_300, 6_900].map((ms) => pointsFor(online(ms, true), 'player')?.points)).toEqual([7, 6, 5, 1]);
    expect(pointsFor(online(400, false), 'player')).toBeNull();
  });

  it('keeps the rival’s answer to itself until the answers are shown', () => {
    const open = online(400, true);
    expect(pointsFor(open, 'opponent')).toBeNull();
    const mcq = { ...open.mcq!, question: { ...open.mcq!.question, correctIndex: 0 } };
    expect(pointsFor({ ...open, mcq }, 'opponent')).toBeNull();
    expect(pointsFor({ ...open, mcq, battleStep: 'mcqReveal' }, 'opponent')?.points).toBe(7);
  });

  it('pops as the answer lands, not on a screen that opens with it already in', () => {
    const at = { key: 'q1', points: 7 };
    const live = render(<PointsSplash at={null} side="left" />);
    expect(live.container.textContent).toBe('');
    live.rerender(<PointsSplash at={at} side="left" />);
    expect(live.container.textContent).toBe('+7');
    expect(render(<PointsSplash at={at} side="left" />).container.textContent).toBe('');
  });

  it('pops on the inner side when the player stands at the edge of the screen', () => {
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const at = this.hasAttribute('data-zm-3d') ? { left: 0, right: 390 } : { left: 350, right: 351 };
      return at as DOMRect;
    });
    const scene = (at: { key: string; points: number } | null) => <div data-zm-3d><div><PointsSplash at={at} side="right" /></div></div>;
    const { container, rerender } = render(scene(null));
    rerender(scene({ key: 'q1', points: 4 }));
    expect(container.querySelector('[data-zm-points="4"]')!.className).toContain('right-9');
    rect.mockRestore();
  });
});
