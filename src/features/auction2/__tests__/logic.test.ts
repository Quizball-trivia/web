import { describe, expect, it } from 'vitest';
import {
  marketReport,
  minuteAt,
  myLotStatus,
  quickBids,
  scoreAtMinute,
  tableAfter,
  tacticEdge,
  tournamentStageAt,
} from '../logic';
import type { Auction2Fixture, Auction2Lot, Auction2Seat, Auction2Tournament } from '../types';

const M = 1_000_000;

function seat(overrides: Partial<Auction2Seat> = {}): Auction2Seat {
  return {
    seatId: 'a', userId: 'user-a', displayName: 'A', avatarUrl: null, avatarCustomization: null, tier: null, rp: null,
    budget: 300 * M, maxBid: 270 * M, emptySlots: 11, forfeited: false,
    squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {},
    ...overrides,
  };
}

function lot(overrides: Partial<Auction2Lot> = {}): Auction2Lot {
  return {
    lotId: 'lot-1', lotIndex: 0, positionGroup: 'FWD',
    footballer: { id: 'f', name: 'F', positionGroup: 'FWD', imageUrl: null, currentClub: null, nationality: null, league: null },
    eligibleSeatIds: ['a', 'b'], outSeatIds: [], bids: [], highestBidderSeatId: null, highestBid: 0, minBid: 3 * M,
    clockEndsAt: null, resolution: null, winnerSeatId: null, winningBid: 0, penalties: [],
    ...overrides,
  };
}

function fixture(id: string, matchday: number, home: string, away: string, homeGoals: number, awayGoals: number): Auction2Fixture {
  const goals = [
    ...Array.from({ length: homeGoals }, (_, index) => ({ minute: 10 + index * 20, seatId: home, footballerId: null, scorerName: 'H' })),
    ...Array.from({ length: awayGoals }, (_, index) => ({ minute: 15 + index * 20, seatId: away, footballerId: null, scorerName: 'W' })),
  ].sort((x, y) => x.minute - y.minute);
  return {
    fixtureId: id, stage: 'league', matchday, homeSeatId: home, awaySeatId: away, homeGoals, awayGoals, goals,
    penalties: null, winnerSeatId: homeGoals === awayGoals ? null : homeGoals > awayGoals ? home : away,
  };
}

describe('myLotStatus', () => {
  it('walks through every situation a manager can be in', () => {
    expect(myLotStatus(seat(), lot())).toBe('can_bid');
    expect(myLotStatus(seat(), lot({ highestBidderSeatId: 'a', highestBid: 5 * M, minBid: 6 * M }))).toBe('leading');
    // Folded is his own doing; priced out is not, and the screen says which.
    expect(myLotStatus(seat(), lot({ outSeatIds: ['a'] }))).toBe('out');
    expect(myLotStatus(seat(), lot({ outSeatIds: ['a'], pricedOutSeatIds: ['a'] }))).toBe('priced_out');
    expect(myLotStatus(seat({ maxBid: 4 * M }), lot({ minBid: 5 * M }))).toBe('priced_out');
    expect(myLotStatus(seat(), lot({ eligibleSeatIds: ['b'] }))).toBe('not_needed');
    expect(myLotStatus(seat({ forfeited: true }), lot())).toBe('forfeited');
    expect(myLotStatus(null, lot())).toBeNull();
  });
});

describe('quickBids', () => {
  it('starts at the minimum and never offers more than the seat may spend', () => {
    expect(quickBids(lot(), seat(), M)).toEqual([3 * M, 4 * M, 6 * M, 8 * M]);
    expect(quickBids(lot({ minBid: 51 * M, highestBid: 50 * M }), seat({ maxBid: 60 * M }), M)).toEqual([51 * M, 56 * M]);
    expect(quickBids(lot({ minBid: 10 * M }), seat({ maxBid: 9 * M }), M)).toEqual([]);
  });
});

describe('tournament replay', () => {
  const timeline = { introMs: 6000, matchdayMs: 10000, tableMs: 4000, finalMs: 12000, shootoutMs: 8000, awardsMs: 5000 };
  const league = 6000 + 3 * 14000;

  it('maps elapsed time to the stage every screen should show', () => {
    expect(tournamentStageAt(0, timeline, 3)).toMatchObject({ kind: 'intro', progress: 0 });
    expect(tournamentStageAt(6000, timeline, 3)).toMatchObject({ kind: 'matchday', matchday: 1, progress: 0, elapsedMs: 0 });
    expect(tournamentStageAt(6000 + 10000 + 100, timeline, 3)).toMatchObject({ kind: 'table', matchday: 1 });
    expect(tournamentStageAt(6000 + 14000 * 2 + 5000, timeline, 3)).toMatchObject({ kind: 'matchday', matchday: 3, progress: 0.5 });
    expect(tournamentStageAt(league - 1, timeline, 3)).toMatchObject({ kind: 'table', matchday: 3 });
    expect(tournamentStageAt(league + 6000, timeline, 3)).toEqual({ kind: 'final', progress: 0.5, elapsedMs: 6000 });
  });

  it('opens a team talk after every matchday table, the last one before the final', () => {
    const talks = { ...timeline, changeAfterMatchday: 1, changeEvery: true, changeMs: 7000 };
    const round = 14000 + 7000;
    for (let matchday = 1; matchday <= 3; matchday++) {
      const opens = 6000 + matchday * 14000 + (matchday - 1) * 7000;
      expect(tournamentStageAt(opens - 1, talks, 3)).toMatchObject({ kind: 'table', matchday });
      expect(tournamentStageAt(opens, talks, 3)).toEqual({ kind: 'change', matchday, remainingMs: 7000 });
      expect(tournamentStageAt(opens + 6999, talks, 3)).toEqual({ kind: 'change', matchday, remainingMs: 1 });
    }
    expect(tournamentStageAt(6000 + round, talks, 3)).toMatchObject({ kind: 'matchday', matchday: 2, elapsedMs: 0 });
    expect(tournamentStageAt(6000 + 3 * round, talks, 3)).toMatchObject({ kind: 'final', elapsedMs: 0 });
    // A timetable that names one matchday only keeps its single talk, and none before the final.
    const once = { ...timeline, changeAfterMatchday: 1, changeMs: 7000 };
    expect(tournamentStageAt(6000 + 14000, once, 3)).toMatchObject({ kind: 'change', matchday: 1 });
    expect(tournamentStageAt(6000 + 2 * 14000 + 7000, once, 3)).toMatchObject({ kind: 'matchday', matchday: 3 });
    expect(tournamentStageAt(6000 + 3 * 14000 + 7000, once, 3)).toMatchObject({ kind: 'final', elapsedMs: 0 });
  });

  it('plays the shootout only when the final went to penalties, then the awards', () => {
    expect(tournamentStageAt(league + 12000, timeline, 3)).toEqual({ kind: 'awards', progress: 0 });
    expect(tournamentStageAt(league + 12000 + 5000, timeline, 3)).toEqual({ kind: 'done' });
    expect(tournamentStageAt(league + 12000 + 4000, timeline, 3, true)).toEqual({ kind: 'shootout', progress: 0.5, elapsedMs: 4000 });
    expect(tournamentStageAt(league + 12000 + 8000, timeline, 3, true)).toEqual({ kind: 'awards', progress: 0 });
    expect(tournamentStageAt(league + 12000 + 8000 + 5000, timeline, 3, true)).toEqual({ kind: 'done' });
  });

  it('reaches full time before the stage ends', () => {
    expect(minuteAt(0)).toBe(0);
    expect(minuteAt(0.4)).toBe(45);
    expect(minuteAt(0.8)).toBe(90);
    expect(minuteAt(1)).toBe(90);
  });

  it('shows only the goals scored so far', () => {
    const game = fixture('f1', 1, 'a', 'b', 2, 1);
    expect(scoreAtMinute(game, 9)).toEqual({ home: 0, away: 0 });
    expect(scoreAtMinute(game, 15)).toEqual({ home: 1, away: 1 });
    expect(scoreAtMinute(game, 90)).toEqual({ home: 2, away: 1 });
  });

  it('builds the table round by round and ends on the server table', () => {
    const league = [
      fixture('1', 1, 'a', 'b', 2, 0), fixture('2', 1, 'c', 'd', 1, 1),
      fixture('3', 2, 'a', 'c', 0, 1), fixture('4', 2, 'b', 'd', 3, 0),
      fixture('5', 3, 'a', 'd', 1, 0), fixture('6', 3, 'b', 'c', 0, 0),
    ];
    const row = (seatId: string, position: number) => ({
      seatId, position, played: 3, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0,
    });
    const tournament: Auction2Tournament = {
      seed: 's', teams: [], league,
      table: [row('a', 1), row('c', 2), row('b', 3), row('d', 4)],
      final: fixture('final', 4, 'a', 'c', 1, 0), championSeatId: 'a',
    };
    expect(tableAfter(tournament, 0).map((entry) => [entry.seatId, entry.points])).toEqual([['a', 0], ['c', 0], ['b', 0], ['d', 0]]);
    expect(tableAfter(tournament, 1).map((entry) => entry.seatId)).toEqual(['a', 'c', 'd', 'b']);
    const end = tableAfter(tournament, 3);
    expect(end.map((entry) => [entry.seatId, entry.points, entry.position])).toEqual([
      ['a', 6, 1], ['c', 5, 2], ['b', 4, 3], ['d', 1, 4],
    ]);
    // A manager who quit drops below everyone who stayed, whatever his points.
    const leader = tableAfter(tournament, 3)[0].seatId;
    expect(tableAfter(tournament, 3, [], new Set([leader])).at(-1)!.seatId).toBe(leader);
  });
});

describe('marketReport', () => {
  const footballer = (id: string, rating: number) => ({ id, name: id, positionGroup: 'MID' as const, imageUrl: null, currentClub: null, nationality: null, league: null, rating });
  const seat = (seatId: string, budget: number, buys: Array<[string, number, number]>) => ({
    seatId, budget,
    squad: { GK: [], DEF: [], MID: buys.map(([id, rating]) => footballer(id, rating)), FWD: [] },
    paid: Object.fromEntries(buys.map(([id, , price]) => [id, price])),
  });
  it('names the cheap star the steal, the dear disappointment the flop, and the biggest spender and saver', () => {
    const report = marketReport({ seats: [
      seat('a', 5, [['cheap-star', 88, 4], ['fair', 80, 20]]),
      seat('b', 40, [['dear-dud', 70, 60], ['fine', 78, 15]]),
    ] } as never);
    expect(report.steal?.footballer.id).toBe('cheap-star');
    expect(report.flop?.footballer.id).toBe('dear-dud');
    expect(report.priciest?.footballer.id).toBe('dear-dud');
    expect(report.best?.footballer.id).toBe('cheap-star');
    expect(report.spender).toEqual({ seatId: 'b', spent: 75 });
    expect(report.saver).toEqual({ seatId: 'b', left: 40 });
  });
  it('has no steal or flop with fewer than three signings', () => {
    const report = marketReport({ seats: [seat('a', 0, [['x', 80, 10], ['y', 70, 20]])] } as never);
    expect(report.steal).toBeNull();
    expect(report.flop).toBeNull();
    expect(report.priciest?.footballer.id).toBe('y');
  });
});

describe('tacticEdge', () => {
  it('goes round in a circle, and leaves a manager\'s own style out of it', () => {
    expect(tacticEdge('aggressive', 'counter')).toBe(1);
    expect(tacticEdge('counter', 'aggressive')).toBe(0);
    expect(tacticEdge('aggressive', 'balanced')).toBe(0);
    expect(tacticEdge('balanced', 'counter')).toBe(0);
    expect(tacticEdge('counter', 'balanced')).toBe(1);
    expect(tacticEdge('balanced', 'balanced')).toBeNull();
    expect(tacticEdge('manager', 'counter')).toBeNull();
    expect(tacticEdge('aggressive', 'manager')).toBeNull();
  });
});
