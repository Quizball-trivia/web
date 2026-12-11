import { describe, expect, it } from 'vitest';
import { DEFAULT_BALL, DEFAULT_CELEBRATIONS, ballFor, celebrationFor, pickOne, tifoFor, trickFor } from '../shuffle';

describe('shuffle', () => {
  it('always picks a member of a non-empty pool', () => {
    for (const pool of [['a'], ['a', 'b'], ['a', 'b', 'c'], ['a', 'b', 'c', 'd', 'e', 'f', 'g']]) {
      for (let seed = 0; seed < 2000; seed += 1) expect(pool).toContain(pickOne(pool, seed));
    }
  });

  it('plays the defaults until something is bought, then only bought items', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      expect(DEFAULT_CELEBRATIONS).toContain(celebrationFor([], seed) as (typeof DEFAULT_CELEBRATIONS)[number]);
      expect(['samba', 'dab']).toContain(celebrationFor(['classic', 'samba', 'dab'], seed));
      expect(ballFor([], seed)).toBe(DEFAULT_BALL);
      expect(['aztec86', 'classicred']).toContain(ballFor([DEFAULT_BALL, 'aztec86', 'classicred'], seed));
      expect(tifoFor([], seed)).toBeNull();
      expect(['torch-wave', 'scarf-wall']).toContain(tifoFor(['torch-wave', 'scarf-wall'], seed));
    }
  });

  it('gives one bought kick per game, none without a kicking card animation', () => {
    expect(trickFor([], 1)).toEqual([]);
    expect(trickFor(['finger-spin'], 1)).toEqual([]);
    const seen = new Set<string>();
    for (let seed = 0; seed < 50; seed += 1) {
      const pick = trickFor(['rabona-lift', 'keepy-ups', 'finger-spin'], seed);
      expect(pick).toHaveLength(1);
      seen.add(pick[0]);
    }
    expect([...seen].sort()).toEqual(['keepy', 'rabona']);
  });
});
