import { describe, expect, it } from 'vitest';
import { tournamentStageAt } from '../logic';
import { RATING_BANDS, TIMELINE, clockTotalMs, foldCost, paceServer, ratingInBand, refusalLine, saleVerdict } from '../pace';
import type { Auction2Footballer, Auction2Lot, Auction2Seat } from '../types';

const M = 1_000_000;

function seat(overrides: Partial<Auction2Seat> = {}): Auction2Seat {
  return {
    seatId: 'a', userId: 'user-a', displayName: 'A', avatarUrl: null, avatarCustomization: null, tier: null, rp: null,
    budget: 300 * M, maxBid: 270 * M, emptySlots: 11, forfeited: false, squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {},
    ...overrides,
  };
}
function lot(overrides: Partial<Auction2Lot> = {}): Auction2Lot {
  return {
    lotId: 'lot-1', lotIndex: 1, positionGroup: 'FWD',
    footballer: { id: 'f', name: 'F', positionGroup: 'FWD', imageUrl: null, currentClub: null, nationality: null, league: null },
    eligibleSeatIds: ['a', 'b', 'c'], outSeatIds: [], bids: [], highestBidderSeatId: null, highestBid: 0, minBid: 3 * M,
    clockEndsAt: null, resolution: null, winnerSeatId: null, winningBid: 0, penalties: [],
    ...overrides,
  };
}
const player = (id: string, rating: number): Auction2Footballer => ({ id, name: id, positionGroup: 'FWD', imageUrl: null, currentClub: null, nationality: null, league: null, rating });

describe('the clocks', () => {
  const rules = { minBid: 3 * M, bidStep: M, bidClockMs: 10_000, raiseClockMs: 6_000, duelClockMs: 4_000 };
  it('reads the length of the running clock off the lot, and falls back to the rules for a server that does not say', () => {
    expect(clockTotalMs(rules, lot())).toBe(10_000);
    expect(clockTotalMs(rules, lot({ highestBidderSeatId: 'b' }))).toBe(6_000);
    expect(clockTotalMs(rules, lot({ highestBidderSeatId: 'b', clockMs: 4_000 }))).toBe(4_000);
    expect(clockTotalMs({ minBid: 3 * M, bidStep: M, bidClockMs: 10_000 }, lot({ highestBidderSeatId: 'b' }))).toBe(10_000);
  });
  it('knows a server that speaks the new rules by its duel clock', () => {
    expect(paceServer({ rules })).toBe(true);
    expect(paceServer({ rules: { minBid: 3 * M, bidStep: M, bidClockMs: 10_000, raiseClockMs: 6_000 } })).toBe(false);
  });
  it('runs the league to today\'s timetable: a ten-second talk, and the closing screen as soon as the final is over', () => {
    expect(TIMELINE).toMatchObject({ changeMs: 10_000, awardsMs: 0, introMs: 26_000, matchdayMs: 42_000, tableMs: 7_000, finalMs: 64_000 });
    const league = 26_000 + 6 * 49_000 + 6 * 10_000;
    expect(tournamentStageAt(26_000 + 49_000 + 9_999, TIMELINE, 6)).toMatchObject({ kind: 'change', matchday: 1 });
    expect(tournamentStageAt(26_000 + 49_000 + 10_000, TIMELINE, 6)).toMatchObject({ kind: 'matchday', matchday: 2 });
    expect(tournamentStageAt(league + 63_999, TIMELINE, 6)).toMatchObject({ kind: 'final' });
    // No awards hold: the buttons are there at once.
    expect(tournamentStageAt(league + 64_000, TIMELINE, 6)).toEqual({ kind: 'done' });
  });
});

describe('guess the rating', () => {
  it('has exactly one right answer for every rating', () => {
    for (let rating = 40; rating <= 99; rating += 1) expect(RATING_BANDS.filter((band) => ratingInBand(rating, band))).toHaveLength(1);
  });
});

describe('what a sale was worth', () => {
  const sold = (rating: number, price: number) => lot({ resolution: 'sold', winningBid: price, footballer: player('x', rating) });
  it('stamps the first sales against the going rate of a rating point', () => {
    const table = { seats: [seat()] };
    expect(saleVerdict(table, sold(91, 20 * M))).toBe('steal');
    expect(saleVerdict(table, sold(91, 55 * M))).toBe('fair');
    expect(saleVerdict(table, sold(84, 40 * M))).toBe('overpaid');
    expect(saleVerdict(table, sold(80, 3 * M))).toBe('fair');
  });
  it('at a friendly table with more or less money, a rating point costs more or less', () => {
    const rich = { seats: [seat({ budget: 500 * M })] };
    const poor = { seats: [seat({ budget: 150 * M })] };
    expect(saleVerdict(rich, sold(91, 88 * M))).toBe('fair');
    expect(saleVerdict(rich, sold(91, 40 * M))).toBe('steal');
    expect(saleVerdict(poor, sold(91, 28 * M))).toBe('fair');
    expect(saleVerdict(poor, sold(91, 55 * M))).toBe('overpaid');
  });
  it('stamps later ones the market report\'s way: against everything bought so far', () => {
    const squad = Array.from({ length: 9 }, (_, i) => player(`p${i}`, 80 + i));
    const paid = Object.fromEntries(squad.map((p, i) => [p.id, (10 + i * 5) * M]));
    const table = { seats: [seat({ squad: { GK: [], DEF: [], MID: [], FWD: squad }, paid })] };
    // The best player on the table for the price of the worst, and the reverse.
    expect(saleVerdict(table, sold(88, 10 * M))).toBe('steal');
    expect(saleVerdict(table, sold(80, 50 * M))).toBe('overpaid');
    expect(saleVerdict(table, sold(84, 30 * M))).toBe('fair');
  });
  it('stamps nothing nobody chose the price of: a pass, a player given at the minimum, a manager', () => {
    const table = { seats: [seat()] };
    expect(saleVerdict(table, lot({ resolution: 'unsold' }))).toBeNull();
    expect(saleVerdict(table, lot({ resolution: 'assigned', winningBid: 3 * M, footballer: player('x', 95) }))).toBeNull();
    expect(saleVerdict(table, lot({ resolution: 'sold', winningBid: 9 * M, positionGroup: 'MGR', footballer: player('x', 95) }))).toBeNull();
    expect(saleVerdict(table, lot())).toBeNull();
  });
});

describe('folding, and refusals', () => {
  it('says what a fold costs while nobody has bid, and nothing once somebody has', () => {
    // €270M to bid with: €3M of it is spare above the whole reserve many times over.
    expect(foldCost(seat(), lot(), 3 * M)).toEqual({ pay: 3 * M });
    expect(foldCost(seat(), lot({ highestBidderSeatId: 'b', highestBid: 3 * M }), 3 * M)).toBeNull();
    // Only €1M above the reserve: that is all a pass can take.
    expect(foldCost(seat({ maxBid: 4 * M }), lot(), 3 * M)).toEqual({ pay: M });
    // Nothing above it: he cannot pass, the player is his for the minimum.
    expect(foldCost(seat({ maxBid: 3 * M }), lot(), 3 * M)).toEqual({ forced: 3 * M });
  });
  it('gives each refusal its own line, with the number the server sent', () => {
    expect(refusalLine({ code: 'auction2_bid_leader' })).toEqual({ key: 'auction2.refusedLeader' });
    expect(refusalLine({ code: 'auction2_bid_too_high', meta: { max: 41 * M } })).toEqual({ key: 'auction2.refusedTooHigh', amount: 41 * M });
    expect(refusalLine({ code: 'auction2_bid_too_low', meta: { min: 12 * M } })).toEqual({ key: 'auction2.refusedTooLow', amount: 12 * M });
    expect(refusalLine({ code: 'auction2_lot_closed' })).toEqual({ key: 'auction2.refusedTooLate' });
    expect(refusalLine({ code: 'auction2_bid_folded' }).key).toBe('auction2.refusedFolded');
    expect(refusalLine({ code: 'auction2_bid_priced_out', meta: { max: 9 * M } })).toEqual({ key: 'auction2.refusedPricedOut', amount: 9 * M });
    expect(refusalLine({ code: 'auction2_fold_leader' }).key).toBe('auction2.refusedFoldLeader');
    // An older server's one code, or anything unknown: the old general line.
    expect(refusalLine({ code: 'auction2_invalid_action' }).key).toBe('auction2.bidRejected');
    expect(refusalLine(null).key).toBe('auction2.bidRejected');
  });
});
