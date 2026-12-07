import { describe, expect, it } from 'vitest';
import { skyScale } from '../ZoneMatchSkyShot';

describe('sky shot scale', () => {
  it('copes with one side not answering and with everything equal', () => {
    const missing = skyScale({ answer: 5, guesses: { player: 5, opponent: null } }, 0);
    expect(missing.top).toBeGreaterThan(5);
    const same = skyScale({ answer: 1998, guesses: { player: 1998, opponent: 1998 } }, 0);
    expect(same.top).toBeGreaterThan(same.bottom);
    expect(Number.isFinite(same.step)).toBe(true);
  });
});
