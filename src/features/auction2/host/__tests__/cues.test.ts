import { describe, expect, it } from 'vitest';
import type { Auction2Fixture, Auction2Lot, Auction2Seat, Auction2State } from '../../types';
import {
  auctionCues, bidCue, fairPrice, hostTableSnapshot, leagueCues, newHostMemory, saleVerdict, tableBudget,
  type HostCue, type HostLeagueContext, type HostLeagueSnapshot,
} from '../cues';
import { hostKnows } from '../voice';

const M = 1_000_000;

function seat(seatId: string, overrides: Partial<Auction2Seat> = {}): Auction2Seat {
  return {
    seatId, userId: null, displayName: seatId, avatarUrl: null, avatarCustomization: null, tier: null, rp: null,
    budget: 300 * M, maxBid: 270 * M, emptySlots: 11, forfeited: false, squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {},
    ...overrides,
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

const ids = (cues: HostCue[]) => cues.map((cue) => cue.id);
const bidsOf = (...pairs: [string, number][]) => pairs.map(([seatId, millions]) => ({ seatId, amount: millions * M }));
const bidding = (...pairs: [string, number][]) => {
  const last = pairs[pairs.length - 1];
  return table({ currentLot: lot({ bids: bidsOf(...pairs), highestBidderSeatId: last?.[0] ?? null, highestBid: (last?.[1] ?? 0) * M }) });
};
const player = (rating: number) => ({ ...lot().footballer, rating });

/** Plays a sequence of table states through one host, as the hook does. */
function follow(states: Auction2State[], self: string | null = 'a'): string[][] {
  const memory = newHostMemory();
  const said: string[][] = [];
  for (let at = 1; at < states.length; at++) said.push(ids(auctionCues(hostTableSnapshot(states[at - 1], 'done'), states[at], 'done', self, memory)));
  return said;
}

describe('saleVerdict', () => {
  it('weighs the price against what the rating usually costs', () => {
    expect(fairPrice(86)).toBe(29 * M);
    expect(saleVerdict(88, 12 * M)).toBe('steal');
    expect(saleVerdict(86, 21 * M)).toBe('bargain');
    expect(saleVerdict(86, 30 * M)).toBe('fair');
    expect(saleVerdict(86, 50 * M)).toBe('pricey');
    expect(saleVerdict(82, 40 * M)).toBe('overpay');
    expect(saleVerdict(93, 80 * M)).toBe('star');
    expect(saleVerdict(93, 30 * M)).toBe('steal');
    expect(saleVerdict(95, 130 * M)).toBe('record');
    expect(saleVerdict(72, 3 * M)).toBe('filler');
    expect(saleVerdict(undefined, 40 * M)).toBe('fair');
  });

  it('reads the table budget through the fines that eat into it', () => {
    const fined = table({ seats: [seat('a', { budget: 250 * M, paid: { f1: 44 * M } }), seat('b', { budget: 294 * M })] });
    expect(tableBudget(fined)).toBe(300 * M);
    expect(tableBudget(table({ seats: [seat('a', { budget: 120 * M, paid: { f1: 27 * M } })] }))).toBe(150 * M);
  });

  it('judges a friendly table by its own budget', () => {
    expect(saleVerdict(86, 30 * M, 150 * M)).toBe('overpay');
    expect(saleVerdict(86, 30 * M, 500 * M)).toBe('bargain');
  });
});

describe('auctionCues', () => {
  it('greets a table that is just sitting down and says nothing to a screen that joins late', () => {
    expect(ids(auctionCues(null, table({ phase: 'created', currentLot: null }), 'lineup', 'a'))).toEqual(['welcome']);
    expect(auctionCues(null, table(), null, 'a')).toEqual([]);
  });

  it('opens the auction with the first position, then names each new position once', () => {
    const created = table({ phase: 'created', currentLot: null });
    const second = table({ currentLot: lot({ lotId: 'lot-2', lotIndex: 1 }) });
    const defender = table({ currentLot: lot({ lotId: 'lot-3', lotIndex: 2, positionGroup: 'DEF' }) });
    const last = table({ lotsRemaining: 0, currentLot: lot({ lotId: 'lot-4', lotIndex: 3, positionGroup: 'DEF' }) });
    expect(follow([created, table(), second, defender, last])).toEqual([['auction-open', 'block-GK'], ['lot-next'], ['block-DEF'], ['lot-last']]);
  });

  it('tells a manager whose line is full that he is sitting out, once', () => {
    const others = (lotId: string) => table({ currentLot: lot({ lotId, positionGroup: 'DEF', eligibleSeatIds: ['b', 'c'] }) });
    expect(follow([table(), others('d1'), others('d2')])).toEqual([['block-DEF', 'sit-out'], ['lot-next']]);
  });

  it('calls the amounts and tells a manager once per lot that his bid was beaten', () => {
    const said = follow([table(), bidding(['a', 12]), bidding(['a', 12], ['b', 13]), bidding(['a', 12], ['b', 13], ['a', 14]), bidding(['a', 12], ['b', 13], ['a', 14], ['b', 15])]);
    expect(said).toEqual([['bid-12'], ['outbid'], ['bid-14'], ['bid-15']]);
  });

  it('remarks on a duel and on a big jump, with amounts in between', () => {
    const duel: [string, number][] = [['a', 5], ['b', 6], ['a', 7], ['b', 8], ['a', 9], ['b', 10]];
    const states = [table(), ...duel.map((_, at) => bidding(...duel.slice(0, at + 1)))];
    expect(follow(states, null)).toEqual([['bid-5'], ['bid-6'], ['bid-7'], ['bid-8'], ['bid-9'], ['war']]);
    expect(follow([bidding(['a', 5], ['b', 6], ['a', 7]), bidding(['a', 5], ['b', 6], ['a', 7], ['b', 30])], null)).toEqual([['jump']]);
  });

  it('has a general line for an amount he has no recording of', () => {
    expect(bidCue(250 * M).id).toBe('bid-high');
    expect(bidCue(12.5 * M).id).toBe('bid-high');
    expect(bidCue(200 * M).id).toBe('bid-200');
  });

  it('brings the hammer down and gives his opinion of the price', () => {
    const open = bidding(['a', 12]);
    const sold = (overrides: Partial<Auction2Lot>) => table({ phase: 'lot_result', currentLot: lot({ resolution: 'sold', winnerSeatId: 'a', winningBid: 12 * M, ...overrides }) });
    const before = hostTableSnapshot(open, 'done');
    expect(ids(auctionCues(before, sold({ footballer: player(88) }), 'done', 'a'))).toEqual(['sold', 'sold-steal-you']);
    expect(ids(auctionCues(before, sold({ footballer: player(88) }), 'done', 'b'))).toEqual(['sold', 'sold-steal-rival']);
    expect(ids(auctionCues(before, sold({ footballer: player(80), winningBid: 40 * M }), 'done', 'b'))).toEqual(['sold', 'sold-overpay-rival']);
    expect(ids(auctionCues(before, sold({ positionGroup: 'MGR' }), 'done', 'a'))).toEqual(['sold', 'mgr-sold-you']);
    // The same snapshot again (a reconnect, a re-render) is not a second sale.
    expect(auctionCues(hostTableSnapshot(sold({}), 'done'), sold({}), 'done', 'a')).toEqual([]);
  });

  it('announces a squad that the sale completed', () => {
    const full = seat('a', { required: { GK: 1, DEF: 0, MID: 0, FWD: 0 }, squad: { GK: [player(84)], DEF: [], MID: [], FWD: [] } });
    const sold = table({ phase: 'lot_result', seats: [full, seat('b')], currentLot: lot({ resolution: 'sold', winnerSeatId: 'a', winningBid: 12 * M, footballer: player(84) }) });
    expect(ids(auctionCues(hostTableSnapshot(bidding(['a', 12]), 'done'), sold, 'done', 'a'))).toEqual(['sold', 'squad-done-you']);
  });

  it('introduces a run of players handed to the one manager left, then judges each by his luck', () => {
    const handed = (lotId: string, rating: number, winner = 'a') => table({
      phase: 'lot_result',
      currentLot: lot({ lotId, positionGroup: 'DEF', eligibleSeatIds: [winner], resolution: 'assigned', winnerSeatId: winner, winningBid: 3 * M, footballer: player(rating) }),
    });
    const sold = table({ phase: 'lot_result', currentLot: lot({ resolution: 'sold', winnerSeatId: 'b', winningBid: 9 * M }) });
    expect(follow([sold, handed('d1', 88), handed('d2', 74), handed('d3', 80)])).toEqual([['lone-intro-you', 'lone-lucky-you'], ['lone-unlucky-you'], ['lone-ok-you']]);
    // Somebody else's leftovers are introduced once and then left alone, unless he strikes gold.
    expect(follow([sold, handed('d1', 80, 'b'), handed('d2', 74, 'b'), handed('d3', 91, 'b')])).toEqual([['lone-intro-rival'], [], ['lone-star-rival']]);
  });

  it('keeps "nobody bid" for a lot that was open for bids', () => {
    const open = table();
    const forced = table({ phase: 'lot_result', currentLot: lot({ resolution: 'assigned', winnerSeatId: 'a', winningBid: 3 * M }) });
    expect(follow([open, forced])).toEqual([['forced-you']]);
    // Even when this screen never saw the lot open (a reconnect), it was a lot several managers could bid on.
    const earlier = table({ phase: 'lot_result', currentLot: lot({ lotId: 'lot-0', resolution: 'sold', winnerSeatId: 'b', winningBid: 9 * M }) });
    expect(follow([earlier, forced])).toEqual([['forced-you']]);
    expect(follow([open, forced], 'b')).toEqual([['forced-rival']]);
    const unsold = table({ phase: 'lot_result', currentLot: lot({ resolution: 'unsold', penalties: [{ seatId: 'a', amount: 3 * M }] }) });
    expect(follow([open, unsold])).toEqual([['unsold', 'penalty-you']]);
    expect(follow([open, unsold], 'b')).toEqual([['unsold']]);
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
    championSeatId: 'a', firstChangeMatchday: 1, selfPosition: 1, seatCount: 4,
  };

  it('opens the league and names the matchdays', () => {
    expect(ids(leagueCues(null, snapshot('intro', null), context, null))).toEqual(['league-intro']);
    expect(leagueCues(null, snapshot('matchday', 2), context, null)).toEqual([]);
    expect(ids(leagueCues(snapshot('intro', null), snapshot('matchday', 1), context, null))).toEqual(['matchday-1']);
    expect(ids(leagueCues(snapshot('table', 2), snapshot('matchday', 3), { ...context, resting: true }, null))).toEqual(['matchday-last', 'rest']);
  });

  it('calls a goal for the side that scored it', () => {
    const before = snapshot('matchday', 1, { fixtureId: 'g1' });
    expect(ids(leagueCues(before, { ...before, home: 1 }, context, null))).toEqual(['goal-you']);
    expect(ids(leagueCues(before, { ...before, away: 1 }, context, null))).toEqual(['goal-rival']);
    expect(ids(leagueCues(before, { ...before, away: 1 }, { ...context, selfSeatId: 'z' }, null))).toEqual(['goal']);
    expect(leagueCues(before, before, context, null)).toEqual([]);
    // A screen that catches up with a match under way does not call the goals it missed.
    expect(leagueCues(before, { ...before, home: 2, away: 1 }, context, null)).toEqual([]);
  });

  it('gives the result once the match is over and says where that leaves the manager', () => {
    expect(ids(leagueCues(snapshot('matchday', 1), snapshot('table', 1), context, game))).toEqual(['ft-win', 'table-first']);
    expect(ids(leagueCues(snapshot('matchday', 1), snapshot('table', 1), { ...context, selfPosition: 4 }, fixture('g2', 'a', 'b', 0, 4)))).toEqual(['ft-bigloss', 'table-last']);
    expect(ids(leagueCues(snapshot('matchday', 1), snapshot('table', 1), { ...context, selfSeatId: null, selfPosition: null }, game))).toEqual(['table']);
    expect(ids(leagueCues(snapshot('matchday', 3), snapshot('table', 3), { ...context, selfSeatId: 'b', selfPosition: 3 }, game))).toEqual(['ft-loss', 'league-over', 'final-miss']);
    expect(ids(leagueCues(snapshot('matchday', 3), snapshot('table', 3), context, null))).toEqual(['league-over', 'final-you']);
  });

  it('names the champion only after the final', () => {
    expect(ids(leagueCues(snapshot('final', null), snapshot('awards', null), context, null))).toEqual(['champion-you', 'awards']);
    expect(ids(leagueCues(snapshot('final', null), snapshot('awards', null), { ...context, selfSeatId: 'c' }, null))).toEqual(['runner-up-you', 'awards']);
    expect(ids(leagueCues(snapshot('shootout', null), snapshot('done', null), { ...context, selfSeatId: 'b' }, null))).toEqual(['champion-other']);
    expect(leagueCues(snapshot('awards', null), snapshot('done', null), context, null)).toEqual([]);
  });

  it('mentions the team talk the first time and before a final this manager plays', () => {
    expect(ids(leagueCues(snapshot('table', 1), snapshot('change', 1), context, null))).toEqual(['change-first']);
    expect(leagueCues(snapshot('table', 2), snapshot('change', 2), context, null)).toEqual([]);
    expect(ids(leagueCues(snapshot('table', 3), snapshot('change', 3), context, null))).toEqual(['change-final']);
    expect(leagueCues(snapshot('table', 3), snapshot('change', 3), { ...context, selfSeatId: 'b' }, null)).toEqual([]);
  });
});

describe('the script', () => {
  it('has a recording or a pool for every line the host can ask for', () => {
    const verdicts = ['steal', 'bargain', 'fair', 'pricey', 'overpay', 'star', 'record', 'filler'].flatMap((verdict) => [`sold-${verdict}-you`, `sold-${verdict}-rival`]);
    const asked = [
      'welcome', 'formation', 'auction-open', 'block-GK', 'block-DEF', 'block-MID', 'block-FWD', 'block-MGR', 'sit-out', 'lot-next', 'mgr-next', 'lot-last',
      'nobid', 'outbid', 'lead-you', 'war', 'jump', 'pass-50', 'pass-100', 'bid-high', 'bid-3', 'bid-200', 'going-1', 'going-2', 'going-3', 'going-4',
      'sold', ...verdicts, 'mgr-sold-you', 'mgr-sold-rival', 'mgr-lone-you', 'squad-done-you',
      'lone-intro-you', 'lone-intro-rival', 'lone-lucky-you', 'lone-ok-you', 'lone-unlucky-you', 'lone-star-rival', 'academy-you', 'academy-rival',
      'forced-you', 'forced-rival', 'unsold', 'penalty-you', 'tactics', 'league-intro', 'matchday-1', 'matchday-9', 'matchday-next', 'matchday-last', 'rest',
      'goal-you', 'goal-rival', 'goal', 'ft-win', 'ft-bigwin', 'ft-draw', 'ft-loss', 'ft-bigloss', 'table', 'table-first', 'table-second', 'table-mid', 'table-last',
      'league-over', 'final-you', 'final-miss', 'change-first', 'change-final', 'final', 'shootout', 'champion-you', 'runner-up-you', 'champion-other', 'awards',
    ];
    expect(asked.filter((id) => !hostKnows(id))).toEqual([]);
  });
});
