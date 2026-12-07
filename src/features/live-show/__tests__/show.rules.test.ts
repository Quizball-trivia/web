import { describe, expect, it } from 'vitest';
import { minesTally, REVEAL_POINTS, revealStepAt, scoreAnswer, sliderPoints } from '../show.rules';
import type { ChoiceQuestion, SliderQuestion, ZoomOutQuestion } from '../show.types';

const choice: ChoiceQuestion = {
  id: 'c', kind: 'mcq', prompt: { en: 'q' }, correctId: 'a',
  options: [{ id: 'a', label: { en: 'A' } }, { id: 'b', label: { en: 'B' } }],
};

describe('reveal steps', () => {
  const zoom: ZoomOutQuestion = {
    id: 'z', kind: 'zoom_out', prompt: { en: 'q' }, art: { kind: 'crest', seed: 's', era: 3, initials: 'X' },
    focus: { x: 0.5, y: 0.5 }, correctId: 'a', options: choice.options,
  };
  it('pays by the step visible at the tap', () => {
    expect(revealStepAt(0, 5)).toBe(0);
    expect(revealStepAt(3_000, 5)).toBe(1);
    expect(revealStepAt(99_000, 5)).toBe(4);
    expect(scoreAnswer(zoom, { kind: 'reveal_choice', optionId: 'a', step: 2, elapsedMs: 6_500 }).points).toBe(REVEAL_POINTS[2]);
    expect(scoreAnswer(zoom, { kind: 'reveal_choice', optionId: 'a', step: 99, elapsedMs: 14_000 }).points).toBe(REVEAL_POINTS[4]);
  });
});

describe('mines', () => {
  it('counts a repeated pick once', () => {
    expect(minesTally(['1', '2'], ['1', '1', '1'])).toEqual({ found: 1, mines: 0 });
  });
});

describe('sliders', () => {
  const q: SliderQuestion = { id: 's', kind: 'what_minute', prompt: { en: 'q' }, min: 1, max: 120, step: 1, answer: 88, tolerance: 30 };
  it('is 100 when exact and falls to 0 at the tolerance', () => {
    expect(sliderPoints(q, 88)).toBe(100);
    expect(sliderPoints(q, 85)).toBe(90);
    expect(sliderPoints(q, 58)).toBe(0);
    expect(sliderPoints(q, 1)).toBe(0);
  });
});
