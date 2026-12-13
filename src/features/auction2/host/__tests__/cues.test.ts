import { describe, expect, it } from 'vitest';
import type { Auction2Fixture, Auction2Lot, Auction2Seat, Auction2State } from '../../types';
import { auctionCues, bidCue, hostTableSnapshot, leagueCues, type HostLeagueContext, type HostLeagueSnapshot } from '../cues';

const M = 1_000_000;

function seat(seatId: string): Auction2Seat {
  return {
    seatId, userId: null, displayName: seatId, avatarUrl: null, avatarCustomization: null, tier: null, rp: null,
    budget: 300 * M, maxBid: 270 * M, emptySlots: 11, forfeited: false, squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {},
  };
}

function lot(overrides: Partial<Auction2Lot> = {}): Auction2Lot {
  return {
    lotId: 'lot-1', lotIndex: 0, positionGroup: 'GK',
    footballer: { id: 'f1', name: 'Keeper', positionGroup: 'GK', imageUrl: null, currentClub: null, nationality: null, league: null },
    eligibleSeatIds: ['a', 'b'], outSeatIds: [], bids: [], highestBidderSeatId: null, highestBid: 0, minBid: 3 * M,
    clockEndsAt: null, resolution: null, winnerSeatId: null, winningBid: 0, penalties: [],
    ...overrides,
  };
}

function table(overrides: Partial<Auction2State> = {}): Auction2State {
  return {
    matchId: 'm1', version: 1, phase: 'bidding', formation: '4-3-3', required: { GK: 1, DEF: 4, MID: 3, FWD: 3 }, category: null,
    rules: { minBid: 3 * M, bidStep: M, bidClockMs: 10_000 }, seats: [seat('a'), seat('b')], currentLot: lot(),
    lotsPlayed: 0, lotsRemaining: 20, firstLotAt: null, tournament: null, tournamentStartedAt: null,
    tournamentTimeline: { introMs: 6000, matchdayMs: 11000, tableMs: 5000, finalMs: 14000 },
    rankings: null, createdAt: '', updatedAt: '',
    ...overrides,
  };
}

const ids = (cues: { id: string }[]) => cues.map((cue) => cue.id);

describe('auctionCues', () => {
  it('greets a table that is just sitting down and says nothing to a screen that joins late', () => {
    expect(ids(auctionCues(null, table({ phase: 'created', currentLot: null }), 'lineup', 'a'))).toEqual(['welcome']);
    expect(auctionCues(null, table(), null, 'a')).toEqual([]);
  });

  it('opens the auction with the first position, then names each new position once', () => {
    const created = table({ phase: 'created', currentLot: null });
    const first = table();
    expect(ids(auctionCues(hostTableSnapshot(created, 'done'), first, 'done', 'a'))).toEqual(['auction-open', 'block-GK']);
    const second = table({ currentLot: lot({ lotId: 'lot-2', lotIndex: 1 }) });
    expect(ids(auctionCues(hostTableSnapshot(first, 'done'), second, 'done', 'a'))).toEqual(['lot-next-2']);
    const defender = table({ currentLot: lot({ lotId: 'lot-3', lotIndex: 2, positionGroup: 'DEF' }) });
    expect(ids(auctionCues(hostTableSnapshot(second, 'done'), defender, 'done', 'a'))).toEqual(['block-DEF']);
    const last = table({ lotsRemaining: 0, currentLot: lot({ lotId: 'lot-4', lotIndex: 3, positionGroup: 'DEF' }) });
    expect(ids(auctionCues(hostTableSnapshot(defender, 'done'), last, 'done', 'a'))).toEqual(['lot-last']);
  });

  it('calls the amount of a bid, and tells a manager when his own bid is beaten', () => {
    const open = table();
    const mine = table({ currentLot: lot({ bids: [{ seatId: 'a', amount: 12 * M }], highestBidderSeatId: 'a', highestBid: 12 * M }) });
    expect(ids(auctionCues(hostTableSnapshot(open, 'done'), mine, 'done', 'a'))).toEqual(['bid-12']);
    const beaten = table({ currentLot: lot({ bids: [{ seatId: 'a', amount: 12 * M }, { seatId: 'b', amount: 13 * M }], highestBidderSeatId: 'b', highestBid: 13 * M }) });
    expect(ids(auctionCues(hostTableSnapshot(mine, 'done'), beaten, 'done', 'a'))).toEqual(['outbid-1']);
    expect(ids(auctionCues(hostTableSnapshot(mine, 'done'), beaten, 'done', 'b'))).toEqual(['bid-13']);
  });

  it('has a general line for an amount he has no recording of', () => {
    expect(bidCue(250 * M, 0).id).toBe('bid-high-1');
    expect(bidCue(12.5 * M, 1).id).toBe('bid-high-2');
    expect(bidCue(200 * M, 0).id).toBe('bid-200');
  });

  it('brings the hammer down and says who got the player', () => {
    const bidding = table({ currentLot: lot({ bids: [{ seatId: 'a', amount: 12 * M }], highestBidderSeatId: 'a', highestBid: 12 * M }) });
    const sold = (overrides: Partial<Auction2Lot>) => table({ phase: 'lot_result', currentLot: lot({ resolution: 'sold', winnerSeatId: 'a', winningBid: 12 * M, ...overrides }) });
    const before = hostTableSnapshot(bidding, 'done');
    expect(ids(auctionCues(before, sold({}), 'done', 'a'))).toEqual(['sold-1', 'sold-you-1']);
    expect(ids(auctionCues(before, sold({}), 'done', 'b'))).toEqual(['sold-1', 'sold-rival-1']);
    expect(ids(auctionCues(before, sold({ footballer: { ...lot().footballer, rating: 93 } }), 'done', 'b'))).toEqual(['sold-1', 'sold-star']);
    expect(ids(auctionCues(before, sold({ winningBid: 95 * M }), 'done', 'b'))).toEqual(['sold-1', 'sold-pricey']);
    // The same snapshot again (a reconnect, a re-render) is not a second sale.
    expect(auctionCues(hostTableSnapshot(sold({}), 'done'), sold({}), 'done', 'a')).toEqual([]);
  });

  it('tells a fined manager when nobody bid', () => {
    const before = hostTableSnapshot(table(), 'done');
    const unsold = table({ phase: 'lot_result', currentLot: lot({ resolution: 'unsold', penalties: [{ seatId: 'a', amount: 3 * M }] }) });
    expect(ids(auctionCues(before, unsold, 'done', 'a'))).toEqual(['unsold', 'penalty-you']);
    expect(ids(auctionCues(before, unsold, 'done', 'b'))).toEqual(['unsold']);
  });
});

function fixture(fixtureId: string, home: string, away: string, homeGoals = 0, awayGoals = 0): Auction2Fixture {
  return { fixtureId, stage: 'league', matchday: 1, homeSeatId: home, awaySeatId: away, homeGoals, awayGoals, goals: [], penalties: null, winnerSeatId: null };
}

const snapshot = (kind: HostLeagueSnapshot['kind'], matchday: number | null, score: Partial<HostLeagueSnapshot> = {}): HostLeagueSnapshot => ({
  key: `${kind}:${matchday ?? ''}`, kind, matchday, fixtureId: null, home: 0, away: 0, ...score,
});

describe('leagueCues', () => {
  const game = fixture('g1', 'a', 'b', 2, 1);
  const context: HostLeagueContext = {
    matchdays: 3, selfSeatId: 'a', watching: game, resting: false, final: { ...fixture('final', 'a', 'c'), stage: 'final' },
    championSeatId: 'a', firstChangeMatchday: 1,
  };

  it('opens the league and names the matchdays', () => {
    expect(ids(leagueCues(null, snapshot('intro', null), context, null))).toEqual(['league-intro']);
    expect(leagueCues(null, snapshot('matchday', 2), context, null)).toEqual([]);
    expect(ids(leagueCues(snapshot('intro', null), snapshot('matchday', 1), context, null))).toEqual(['matchday-1']);
    expect(ids(leagueCues(snapshot('table', 2), snapshot('matchday', 3), { ...context, resting: true }, null))).toEqual(['matchday-last', 'rest']);
  });

  it('calls a goal for the side that scored it', () => {
    const before = snapshot('matchday', 1, { fixtureId: 'g1' });
    expect(ids(leagueCues(before, { ...before, home: 1 }, context, null))).toEqual(['goal-you-2']);
    expect(ids(leagueCues(before, { ...before, away: 1 }, context, null))).toEqual(['goal-rival-2']);
    expect(ids(leagueCues(before, { ...before, away: 1 }, { ...context, selfSeatId: 'z' }, null))).toEqual(['goal-2']);
    expect(leagueCues(before, before, context, null)).toEqual([]);
    // A screen that catches up with a match under way does not call the goals it missed.
    expect(leagueCues(before, { ...before, home: 2, away: 1 }, context, null)).toEqual([]);
  });

  it('gives the result only once the match is over, and the champion only after the final', () => {
    expect(ids(leagueCues(snapshot('matchday', 1), snapshot('table', 1), context, game))).toEqual(['ft-win', 'table']);
    expect(ids(leagueCues(snapshot('matchday', 3), snapshot('table', 3), { ...context, selfSeatId: 'b' }, game))).toEqual(['ft-loss', 'league-over']);
    expect(ids(leagueCues(snapshot('matchday', 3), snapshot('table', 3), context, null))).toEqual(['league-over', 'final-you']);
    expect(ids(leagueCues(snapshot('final', null), snapshot('awards', null), context, null))).toEqual(['champion-you', 'awards']);
    expect(ids(leagueCues(snapshot('shootout', null), snapshot('done', null), { ...context, selfSeatId: 'b' }, null))).toEqual(['champion-other']);
    expect(leagueCues(snapshot('awards', null), snapshot('done', null), context, null)).toEqual([]);
  });

  it('mentions the team talk the first time and before a final this manager plays', () => {
    expect(ids(leagueCues(snapshot('table', 1), snapshot('change', 1), context, null))).toEqual(['change-1']);
    expect(leagueCues(snapshot('table', 2), snapshot('change', 2), context, null)).toEqual([]);
    expect(ids(leagueCues(snapshot('table', 3), snapshot('change', 3), context, null))).toEqual(['change-2']);
    expect(leagueCues(snapshot('table', 3), snapshot('change', 3), { ...context, selfSeatId: 'b' }, null)).toEqual([]);
  });
});
