import { describe, expect, it } from 'vitest';
import { clockTotalMs } from '../components/Auction2BiddingScreen';
import { MANAGER_STYLES, styleEffect } from '../managers';

describe('ranked Auction 2.0 (owner 2026-12-20)', () => {
  it('runs the opening clock until a lot has a bid, then the shorter raise clock', () => {
    const rules = { minBid: 3_000_000, bidStep: 1_000_000, bidClockMs: 10_000, raiseClockMs: 6_000 };
    expect(clockTotalMs(rules, { highestBidderSeatId: null })).toBe(10_000);
    expect(clockTotalMs(rules, { highestBidderSeatId: 'seat-a' })).toBe(6_000);
    // An older server sends no raise clock: one clock throughout.
    expect(clockTotalMs({ ...rules, raiseClockMs: undefined }, { highestBidderSeatId: 'seat-a' })).toBe(10_000);
  });

  it('shows every manager style at the same overall worth, as the match reads the lines', () => {
    for (const [key, move] of Object.entries(MANAGER_STYLES)) {
      const worth = 0.65 * move.att + 0.5 * move.mid + 0.6 * move.def + 0.25 * move.gk;
      expect(Math.abs(worth - 2), key).toBeLessThanOrEqual(0.0251);
    }
    expect(styleEffect('park_the_bus')).toBe('FWD −2 · DEF +5 · GK +1.2');
  });
});
