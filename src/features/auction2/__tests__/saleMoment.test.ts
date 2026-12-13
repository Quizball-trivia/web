import { describe, expect, it } from 'vitest';
import { SALE_ENDS_S, SALE_LANDS_S, beatenSlump, confettiBurst, hashSeed, runnerUpSeatId, saleGlow, saleLamp } from '../saleMoment';

describe('the sale', () => {
  it('starts as the hammer lands and is over in a few seconds', () => {
    expect(saleGlow(-1)).toBe(0);
    expect(saleGlow(SALE_LANDS_S - 0.01)).toBe(0);
    expect(saleGlow(SALE_LANDS_S + 0.5)).toBe(1);
    expect(saleGlow(SALE_ENDS_S)).toBe(0);
    for (let t = 0; t < SALE_ENDS_S + 1; t += 0.05) {
      expect(saleGlow(t)).toBeGreaterThanOrEqual(0);
      expect(saleGlow(t)).toBeLessThanOrEqual(1);
    }
  });

  it('flares the winner’s lamp and dims the rest of the room, then hands the lamps back', () => {
    const mid = SALE_LANDS_S + 1;
    expect(saleLamp(46, mid, true)).toBeGreaterThan(46 + 20);
    expect(saleLamp(20, mid, false)).toBeLessThan(10);
    expect(saleLamp(20, mid, false)).toBeGreaterThan(0);
    expect(saleLamp(46, 0, true)).toBe(46);
    expect(saleLamp(20, SALE_ENDS_S + 0.1, false)).toBe(20);
  });

  it('names the manager who was outbid last', () => {
    const bids = [{ seatId: 'a' }, { seatId: 'b' }, { seatId: 'c' }, { seatId: 'b' }, { seatId: 'b' }];
    expect(runnerUpSeatId(bids, 'b')).toBe('c');
    expect(runnerUpSeatId([{ seatId: 'a' }, { seatId: 'a' }], 'a')).toBeNull();
    expect(runnerUpSeatId([], 'a')).toBeNull();
    expect(runnerUpSeatId(bids, null)).toBeNull();
  });

  it('slumps the beaten manager only after the hammer, and stands him up again', () => {
    expect(beatenSlump(0.2)).toBe(0);
    expect(beatenSlump(SALE_LANDS_S + 1)).toBe(1);
    expect(beatenSlump(SALE_ENDS_S)).toBe(0);
  });

  it('throws the same confetti for the same lot, up first and then down past the head', () => {
    const a = confettiBurst(hashSeed('lot-12'));
    expect(confettiBurst(hashSeed('lot-12'))).toEqual(a);
    expect(confettiBurst(hashSeed('lot-13'))).not.toEqual(a);
    expect(a).toHaveLength(26);
    for (const piece of a) {
      expect(piece.lift).toBeGreaterThan(0);
      expect(piece.y).toBeGreaterThan(0);
      expect(Math.abs(piece.x)).toBeLessThan(0.8);
      expect([0, 1, 2]).toContain(piece.color);
    }
    // Both sides of him.
    expect(a.some((piece) => piece.x < 0) && a.some((piece) => piece.x > 0)).toBe(true);
  });
});
