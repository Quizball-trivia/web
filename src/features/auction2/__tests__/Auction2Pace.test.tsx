import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Auction2Seat, Auction2State } from '../types';
import type { UseAuction2MatchResult } from '../useAuction2Match';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({ locale: 'en', t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key) }),
}));
vi.mock('@/components/AvatarPreview', () => ({ AvatarPreview: () => null }));
vi.mock('@/components/match/QuitMatchModal', () => ({ QuitMatchModal: () => null }));
vi.mock('@/features/zone-match/AvatarFullBody', () => ({ AvatarFullBody: () => null, applyFullBodyPose: () => {} }));
vi.mock('@/features/auction/components/shared/ScreenBackdrop', () => ({ ScreenBackdrop: () => null, SCREEN_GLOW: { bidding: '', win: '' } }));
vi.mock('@/features/friend/components/GuestResultsCta', () => ({ GuestResultsCta: () => <button type="button">guest-cta</button> }));
vi.mock('../components/MatchPitch', async (original) => ({ ...(await original<typeof import('../components/MatchPitch')>()), MatchPitch: () => <div data-testid="pitch" /> }));
const health = vi.hoisted(() => ({ phase: 'connected' }));
vi.mock('@/lib/realtime/connection-health', async (original) => ({ ...(await original<object>()), useRealtimeConnectionHealth: () => health }));

import { Auction2Flow } from '../Auction2Flow';
import { BestScoutCard, CoinsNote } from '../components/Auction2LeagueControls';
import { sampleTable } from '../dev/sampleTable';

const M = 1_000_000;
const NEW_RULES = { minBid: 3 * M, bidStep: M, bidClockMs: 10_000, raiseClockMs: 6_000, duelClockMs: 4_000 };

function seat(seatId: string, userId: string | null, overrides: Partial<Auction2Seat> = {}): Auction2Seat {
  return {
    seatId, userId, displayName: `Manager ${seatId}`, avatarUrl: null, avatarCustomization: null, tier: null, rp: null,
    budget: 300 * M, maxBid: 270 * M, emptySlots: 11, forfeited: false, squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {}, ...overrides,
  };
}

function bidding(lot: Partial<NonNullable<Auction2State['currentLot']>> = {}, overrides: Partial<Auction2State> = {}): Auction2State {
  return {
    matchId: 'm1', version: 3, phase: 'bidding', formation: '4-3-3', required: { GK: 1, DEF: 4, MID: 3, FWD: 3 }, category: null, rules: NEW_RULES,
    seats: [seat('a', 'user-1'), seat('b', 'user-2'), seat('c', null), seat('d', null)],
    currentLot: {
      lotId: 'lot-9', lotIndex: 9, positionGroup: 'MID',
      footballer: { id: 'f1', name: 'Test Playmaker', positionGroup: 'MID', imageUrl: null, currentClub: 'Club', nationality: null, league: null },
      eligibleSeatIds: ['a', 'b', 'c', 'd'], outSeatIds: [], bids: [], highestBidderSeatId: null, highestBid: 0, minBid: 3 * M,
      clockEndsAt: new Date(Date.now() + 8_000).toISOString(), resolution: null, winnerSeatId: null, winningBid: 0, penalties: [], ...lot,
    },
    lotsPlayed: 9, lotsRemaining: 35, firstLotAt: null, tournament: null, tournamentStartedAt: null,
    tournamentTimeline: { introMs: 6000, matchdayMs: 11000, tableMs: 5000, finalMs: 14000 },
    rankings: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...overrides,
  };
}

function match(state: Auction2State, overrides: Partial<UseAuction2MatchResult> = {}): UseAuction2MatchResult {
  return {
    state, selfSeat: state.seats[0], lastEvent: null, serverOffsetMs: 0, finished: null, error: null, refusedAt: { tactic: null, transfer: null },
    bid: vi.fn(), out: vi.fn(), setFormation: vi.fn(), setTactic: vi.fn(), setTransfer: vi.fn(), setLineup: vi.fn(), forfeit: vi.fn(), reset: vi.fn(), own: null, lost: null,
    guess: vi.fn(), react: vi.fn(), skip: vi.fn(), leaveLeague: vi.fn(), reactions: [],
    ...overrides,
  };
}

function show(state: Auction2State, result = match(state)) {
  const onExit = vi.fn();
  const view = render(<Auction2Flow match={result} state={state} onPlayAgain={vi.fn()} onExit={onExit} />);
  return { result, onExit, view };
}

describe('the bidding room says what happened', () => {
  it('gives a refused bid its own reason, with the number', () => {
    const state = bidding();
    show(state, match(state, { error: { code: 'auction2_bid_too_high', message: 'x', meta: { max: 41 * M }, at: Date.now() } }));
    expect(screen.getByText('auction2.refusedTooHigh {"amount":"€41M"}')).toBeTruthy();
    expect(screen.queryByText('auction2.bidRejected')).toBeNull();
  });

  it('says on the fold button what folding costs while nobody has bid, and nothing once somebody has', () => {
    const first = show(bidding());
    expect(screen.getAllByText('auction2.foldCost {"amount":"€3M"}').length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText('auction2.foldCost {"amount":"€3M"}').length).toBeGreaterThan(0);
    first.view.unmount();
    show(bidding({ highestBidderSeatId: 'b', highestBid: 5 * M, minBid: 6 * M, bids: [{ seatId: 'b', amount: 5 * M }] }));
    expect(screen.queryByText(/auction2\.foldCost/)).toBeNull();
    expect(screen.queryByText(/auction2\.foldForced/)).toBeNull();
  });

  it('tells a manager with no money to spare that a table of passes makes the player his', () => {
    const state = bidding({}, { seats: [seat('a', 'user-1', { maxBid: 3 * M }), seat('b', 'user-2'), seat('c', null), seat('d', null)] });
    show(state);
    expect(screen.getAllByText('auction2.foldForced {"amount":"€3M"}').length).toBeGreaterThan(0);
  });

  it('tells folding from being priced out', () => {
    const folded = show(bidding({ outSeatIds: ['a'], highestBidderSeatId: 'b', highestBid: 9 * M, minBid: 10 * M, bids: [{ seatId: 'b', amount: 9 * M }] }));
    expect(screen.getAllByText('auction2.youFolded').length).toBeGreaterThan(0);
    folded.view.unmount();
    const state = bidding({ outSeatIds: ['a'], pricedOutSeatIds: ['a'], highestBidderSeatId: 'b', highestBid: 90 * M, minBid: 91 * M, bids: [{ seatId: 'b', amount: 90 * M }] }, { seats: [seat('a', 'user-1', { maxBid: 41 * M }), seat('b', 'user-2'), seat('c', null), seat('d', null)] });
    show(state);
    expect(screen.getAllByText('auction2.youPricedOut {"amount":"€41M"}').length).toBeGreaterThan(0);
  });
});

describe('guess the price', () => {
  const out = { outSeatIds: ['a'], highestBidderSeatId: 'b', highestBid: 12 * M, minBid: 13 * M, bids: [{ seatId: 'b', amount: 12 * M }] };

  it('is offered to a manager who is out of the lot, with bands from the standing bid, and takes one answer', () => {
    const { result } = show(bidding(out));
    expect(screen.getAllByText('auction2.guessTitle').length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByText('€12M – €17M')[0]);
    expect(result.guess).toHaveBeenCalledWith({ min: 12 * M, max: 17 * M });
    // Locked: the bands are gone, his answer is shown.
    expect(screen.getAllByText('auction2.guessLocked {"band":"€12M – €17M"}').length).toBeGreaterThan(0);
    expect(screen.queryByText('€17M – €25M')).toBeNull();
  });

  it('is never shown to a manager who can still bid, nor on a server that does not take guesses', () => {
    const canBid = show(bidding());
    expect(screen.queryByText('auction2.guessTitle')).toBeNull();
    canBid.view.unmount();
    show(bidding(out, { rules: { minBid: 3 * M, bidStep: M, bidClockMs: 10_000, raiseClockMs: 6_000 } }));
    expect(screen.queryByText('auction2.guessTitle')).toBeNull();
  });

  it('answers with the hammer: right or not, and the points so far', () => {
    const sold = { ...out, resolution: 'sold' as const, winnerSeatId: 'b', winningBid: 14 * M, clockEndsAt: null, scoutHits: ['a'] };
    const state = bidding(sold, { phase: 'lot_result', scout: { a: 2 } });
    show(state, match(state, { own: { formation: '4-3-3', tactic: null, tacticReady: false, guess: { lotId: 'lot-9', min: 12 * M, max: 17 * M } } }));
    expect(screen.getAllByText('auction2.guessRight').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/auction2\.scoutPoints \{"count":2\}/).length).toBeGreaterThan(0);
  });
});

function league(elapsedMs: number, overrides: Partial<Auction2State> = {}): Auction2State {
  const { seats, tournament } = sampleTable(4);
  return {
    matchId: 'm1', version: 1, phase: 'tournament', formation: '4-3-3', required: { GK: 1, DEF: 4, MID: 3, FWD: 3 }, category: null, rules: NEW_RULES,
    seats: seats.map((entry): Auction2Seat => seat(entry.seatId, entry.seatId, { displayName: entry.displayName, squad: entry.squad, formation: '4-3-3', budget: 0, maxBid: 0, emptySlots: 0 })),
    currentLot: null, lotsPlayed: 0, lotsRemaining: 0, firstLotAt: null,
    tournament, tournamentStartedAt: new Date(Date.now() - elapsedMs).toISOString(),
    tournamentTimeline: { introMs: 26_000, marketMs: 12_000, matchdayMs: 40_000, tableMs: 7_000, changeAfterMatchday: 1, changeEvery: true, changeMs: 10_000, finalMs: 60_000, awardsMs: 0 },
    rankings: null, createdAt: '', updatedAt: '', ...overrides,
  };
}

describe('the league is optional to watch', () => {
  it('offers the fast forward during a matchday, and shows how many want it', () => {
    const state = league(30_000);
    const { result, view } = show(state);
    fireEvent.click(view.container.querySelector('[data-league-skip="league"]')!);
    expect(result.skip).toHaveBeenCalledWith('league');
    view.unmount();
    const asked = league(30_000, { skip: { stage: 'league', seatIds: [state.seats[0].seatId, state.seats[2].seatId], needed: 4 } });
    const again = show(asked);
    expect(screen.getByText('auction2.skipVotes {"count":2,"total":4}')).toBeTruthy();
    // He has already asked: the button does not offer itself again.
    expect((again.view.container.querySelector('[data-league-skip="league"]') as HTMLButtonElement).disabled).toBe(true);
  });

  it('lets everyone ready move on from the squads, and skip to the result from the last table on', () => {
    const intro = show(league(2_000));
    fireEvent.click(intro.view.container.querySelector('[data-league-skip="intro"]')!);
    expect(intro.result.skip).toHaveBeenCalledWith('intro');
    intro.view.unmount();
    // The table after the sixth matchday: what is left is the talk and the final.
    const lastTable = 26_000 + 6 * 47_000 + 5 * 10_000 - 7_000 + 100;
    const late = show(league(lastTable));
    expect(late.view.container.querySelector('[data-league-skip="final"]')).toBeTruthy();
    expect(late.view.container.querySelector('[data-league-skip="league"]')).toBeNull();
  });

  it('leaves for the result only after saying what that means: the seat frees, the place and rewards stand', () => {
    const { result, onExit, view } = show(league(30_000));
    fireEvent.click(view.container.querySelector('[data-league-leave]')!);
    expect(screen.getByText('auction2.leaveForResultHint')).toBeTruthy();
    expect(result.leaveLeague).not.toHaveBeenCalled();
    // Staying is one tap, and does nothing to the seat.
    fireEvent.click(screen.getByText('auction2.keepWatching'));
    expect(result.leaveLeague).not.toHaveBeenCalled();
    expect(onExit).not.toHaveBeenCalled();
    // The way out at the corner of the screen asks the same question, instead of just closing the page.
    fireEvent.click(screen.getAllByLabelText('auction2.leaveForResult').find((element) => element.tagName === 'BUTTON')!);
    fireEvent.click(screen.getAllByText('auction2.leaveForResultConfirm').at(-1)!);
    expect(result.leaveLeague).toHaveBeenCalledTimes(1);
    expect(result.reset).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('shows none of it against a server that does not know how, or once the match is over', () => {
    const old = show(league(30_000, { rules: { minBid: 3 * M, bidStep: M, bidClockMs: 10_000 } }));
    expect(old.view.container.querySelector('[data-league-skip]')).toBeNull();
    old.view.unmount();
    const over = show(league(999_000, { phase: 'finished' }));
    expect(over.view.container.querySelector('[data-league-skip]')).toBeNull();
    expect(over.view.container.querySelector('[data-league-leave]')).toBeNull();
    // Over: the corner is just the way out again.
    fireEvent.click(screen.getByLabelText('auction2.exit'));
    expect(over.onExit).toHaveBeenCalledTimes(1);
  });

  it('tells a manager who is not in the final where he finished, instead of an empty team talk', () => {
    const state = league(0);
    const finalists = [state.tournament!.final.homeSeatId, state.tournament!.final.awaySeatId];
    const outsider = state.seats.find((entry) => !finalists.includes(entry.seatId))!;
    const place = state.tournament!.table.find((row) => row.seatId === outsider.seatId)!.position;
    // The talk after the last matchday.
    const talk = 26_000 + 6 * 47_000 + 5 * 10_000 + 500;
    const at = league(talk);
    const view = render(<Auction2Flow match={match(at, { selfSeat: at.seats.find((entry) => entry.seatId === outsider.seatId)! })} state={at} onPlayAgain={vi.fn()} onExit={vi.fn()} />);
    expect(view.container.querySelector('[data-league-settled]')).toBeTruthy();
    expect(screen.getByText(`auction2.leagueSettled {"n":${place}}`)).toBeTruthy();
    expect(view.container.querySelector('[data-league-leave]')).toBeTruthy();
  });
});

describe('the closing screen', () => {
  it('says why a match paid no coins, and gives a guest the way to an account', () => {
    const none = { matchId: 'm1', rank: 2, coins: 0, auctionPoints: null };
    const guest = render(<CoinsNote finished={{ ...none, coinsReason: 'guest' }} friendly={false} />);
    expect(screen.getByText('auction2.coinsNoneGuest')).toBeTruthy();
    expect(screen.getByText('guest-cta')).toBeTruthy();
    guest.unmount();
    const daily = render(<CoinsNote finished={{ ...none, coinsReason: 'daily_limit' }} friendly={false} />);
    expect(screen.getByText('auction2.coinsNoneDaily')).toBeTruthy();
    expect(screen.queryByText('guest-cta')).toBeNull();
    daily.unmount();
    // An older server names no reason: a friendly table is still known for what it is, anything else says nothing.
    const friendly = render(<CoinsNote finished={none} friendly />);
    expect(screen.getByText('auction2.coinsNoneFriendly')).toBeTruthy();
    friendly.unmount();
    expect(render(<CoinsNote finished={none} friendly={false} />).container.textContent).toBe('');
    expect(render(<CoinsNote finished={{ ...none, coins: 300 }} friendly={false} />).container.textContent).toBe('');
    expect(render(<CoinsNote finished={{ ...none, coinsReason: 'guest', payoutPending: true }} friendly={false} />).container.textContent).toBe('');
  });

  it('names the best scout of the auction, and nobody when nobody called a price', () => {
    const state = league(999_000, { phase: 'finished' });
    expect(render(<BestScoutCard state={state} />).container.textContent).toBe('');
    const [a, b] = state.seats;
    const view = render(<BestScoutCard state={{ ...state, scout: { [a.seatId]: 4, [b.seatId]: 1 } }} />);
    expect(view.container.textContent).toContain('auction2.awardBestScout');
    expect(view.container.textContent).toContain(a.displayName);
    expect(view.container.textContent).not.toContain(b.displayName);
    expect(view.container.textContent).toContain('auction2.scoutRight {"count":4}');
  });
});
