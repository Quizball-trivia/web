import { describe, expect, it } from 'vitest';
import { SKY_KICK_AT } from '../zoneMatch3d.director';
import { NUMERIC_REVEAL_MS } from '../zoneMatch.machine';
import { skyScale, skyWinnerAt } from '../ZoneMatchSkyShot';

describe('sky shot scale', () => {
  it('copes with one side not answering and with everything equal', () => {
    const missing = skyScale({ answer: 5, guesses: { player: 5, opponent: null } }, 0);
    expect(missing.top).toBeGreaterThan(5);
    const same = skyScale({ answer: 1998, guesses: { player: 1998, opponent: 1998 } }, 0);
    expect(same.top).toBeGreaterThan(same.bottom);
    expect(Number.isFinite(same.step)).toBe(true);
  });
});

describe('when the winner may be named', () => {
  const slowest = 1.45;
  it('waits for the last ball to land, whoever kicked it, and leaves time to read', () => {
    for (const guesses of [{ player: 89, opponent: 200 }, { player: 200, opponent: 89 }, { player: 4, opponent: null }]) {
      const at = skyWinnerAt({ answer: 160, guesses }, 0);
      expect(at).toBeGreaterThan(SKY_KICK_AT + slowest);
      expect(at).toBeLessThan(NUMERIC_REVEAL_MS / 1000 - 1.4);
    }
  });

  it('comes soon after when nobody guessed', () => {
    expect(skyWinnerAt({ answer: 160, guesses: { player: null, opponent: null } }, 0)).toBeLessThan(SKY_KICK_AT + 1);
  });
});
