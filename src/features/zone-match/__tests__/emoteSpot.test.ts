import { expect, it } from 'vitest';
import { emoteSpot, phoneCardMax } from '../emotePlace';

it('on an upright phone the tallest question card ends under the emote button', () => {
  const fromFoot = Number(/100dvh-(\d+)px/.exec(emoteSpot(true, false).className)?.[1]);
  // The step card: 2px of border, 8px to the foot. In the penalties 16px to the foot.
  for (const around of [10, 18]) expect(phoneCardMax(390, around) + around).toBeLessThanOrEqual(fromFoot - 44 - 11);
  // On a tablet the button is beside the card: nothing to keep clear of.
  expect(phoneCardMax(768, 10)).toBe(Infinity);
});

it('sideways and on a desktop it stands in the corner away from the cards, with its words only where there is room', () => {
  expect(emoteSpot(false, true)).toMatchObject({ words: false, className: expect.stringContaining('left-') });
  expect(emoteSpot(false, false).words).toBe(true);
});
