import { render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { buildTimeline, type TacticsGoalDef, type TacticsStrike } from '../../lib/tacticsEngine';
import { GGT_STRIKE_WORDS } from '../guessTheGoalUi';
import { TacticsBoard2D } from '../TacticsBoard2D';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'ka' }) }));

const goal = (strike?: TacticsStrike): TacticsGoalDef => ({
  id: 'test', title: '', options: [], answerIndex: -1, funFact: '', bonus: { question: '', options: [], answerIndex: -1 },
  players: [{ id: 'a', team: 'attack', at: [34, 80] }, { id: 'gk', team: 'keeper', at: [34, 104] }],
  steps: [{ player: 'a', kind: 'carry', to: [34, 95], duration: 2 }, { player: 'a', kind: 'shot', to: [34, 105], duration: 1, ...(strike && { strike }) }],
});
const board = (t: number, strike?: TacticsStrike) => {
  const it = goal(strike);
  const { unmount, container } = render(<TacticsBoard2D goal={it} timeline={buildTimeline(it)} t={t} goalFlash={false} />);
  const text = container.textContent ?? ''; unmount(); return text;
};

it('says how the ball was struck only after it was, and nothing of a plain shot', () => {
  const word = GGT_STRIKE_WORDS.bicycle.ka;
  expect(board(1.9, 'bicycle')).not.toContain(word);
  expect(board(2.1, 'bicycle')).not.toContain(word);
  expect(board(2.6, 'bicycle')).toContain(word);
  expect(board(2.6, 'foot')).toBe(board(2.6));
});

it('every way to strike has a word in every language', () => {
  for (const words of Object.values(GGT_STRIKE_WORDS)) expect(Object.values(words).filter(Boolean)).toHaveLength(12);
});

it('a phone sees the move close up, a large screen the whole pitch', () => {
  const box = () => { const it = goal(); const { container, unmount } = render(<TacticsBoard2D goal={it} timeline={buildTimeline(it)} t={1} goalFlash={false} />); const said = container.querySelector('svg')!.getAttribute('viewBox')!.split(' ').map(Number); unmount(); return said[2]!; };
  const screen = (large: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: large, addEventListener: () => undefined, removeEventListener: () => undefined }));
  screen(false); expect(box()).toBeLessThan(80);
  screen(true); expect(box()).toBeCloseTo(113.6);
  vi.unstubAllGlobals();
});
