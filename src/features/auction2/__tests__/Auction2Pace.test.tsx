import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReactionBar } from '../components/Auction2RoomExtras';
import { AUCTION2_REACTIONS, type Auction2ReactionKind, type Auction2Seat, type Auction2State } from '../types';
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
import { useSeatNotices } from '../components/Auction2RoomExtras';
import { useShownReactions } from '../useShownReactions';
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
    guess: vi.fn(), react: vi.fn(), setSpeed: vi.fn(), reactions: [],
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

describe('the league', () => {
  it('cannot be skipped or sent ahead in ranked, and the corner is just the way out', () => {
    const { onExit, view } = show(league(30_000));
    expect(view.container.querySelector('[data-league-skip], [data-league-leave], [data-league-speed]')).toBeNull();
    fireEvent.click(screen.getByLabelText('auction2.exit'));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('counts down to what comes next on every screen it only passes through', () => {
    const label = () => document.querySelector('[data-starts-in]')?.textContent;
    const squads = show(league(4_000));
    expect(label()).toBe('auction2.startsMarket10');
    squads.view.unmount();
    // The last seconds before the league: the number is on the whole screen too.
    const market = show(league(23_500));
    expect(label()).toBe('auction2.startsLeague3');
    market.view.unmount();
    const table = show(league(26_000 + 40_000 + 2_000));
    expect(label()).toBe('auction2.startsTalk5');
    table.view.unmount();
    const talk = show(league(26_000 + 47_000 + 1_000));
    expect(label()).toBe('auction2.startsMatchday {"n":2}9');
    talk.view.unmount();
    show(league(30_000));
    expect(document.querySelector('[data-starts-in]')).toBeNull();
  });

  it('lets the host of a friendly table set the speed, and tells the others who does', () => {
    const base = league(30_000);
    const hosted = { ...base, friendly: true as const, hostSeatId: base.seats[0].seatId };
    const host = show(hosted);
    fireEvent.click(screen.getByText('2×'));
    expect(host.result.setSpeed).toHaveBeenCalledWith(2);
    host.view.unmount();
    const other = { ...hosted, hostSeatId: base.seats[1].seatId, tournamentTimeline: { ...base.tournamentTimeline, speed: 3 } };
    const guest = show(other);
    expect(guest.view.container.querySelector('[data-league-speed="3"]')).toBeTruthy();
    expect(screen.queryByText('2×')).toBeNull();
    expect(screen.getByText(/auction2\.speedHost/)).toBeTruthy();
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
  });
});

describe('emotes', () => {
  const bar = (place: 'auctionBid' | 'auctionTable' | 'auctionMatch', owned?: readonly Auction2ReactionKind[]) => {
    const onReact = vi.fn();
    const view = render(<ReactionBar onReact={onReact} muted={false} onMuted={vi.fn()} owned={owned} place={place} matchId="m1" />);
    const kinds = (root: ParentNode = view.container) => [...root.querySelectorAll('[data-emote]')].map((el) => el.getAttribute('data-emote'));
    return { view, onReact, kinds, emote: (kind: string) => view.container.querySelector(`[data-emote="${kind}"]`) as HTMLButtonElement };
  };

  it('gives everybody three faces; the words are locked until bought, and say so', () => {
    const free = bar('auctionBid');
    expect(free.kinds()).toEqual(['applause', 'laugh', 'shock', 'overpaid', 'steal']);
    expect([...free.view.container.querySelectorAll('[data-locked]')].map((el) => el.getAttribute('data-emote'))).toEqual(['overpaid', 'steal']);
    fireEvent.click(free.emote('overpaid'));
    expect(free.onReact).not.toHaveBeenCalled();
    expect(screen.getByText('auction2.emotesLocked')).toBeTruthy();
    fireEvent.click(free.emote('laugh'));
    expect(free.onReact).toHaveBeenCalledWith('laugh');
    free.view.unmount();
    const bought = bar('auctionBid', ['applause', 'laugh', 'shock', 'overpaid']);
    fireEvent.click(bought.emote('overpaid'));
    expect(bought.onReact).toHaveBeenCalledWith('overpaid');
    expect(bought.emote('steal').hasAttribute('data-locked')).toBe(true);
    expect(bought.view.container.querySelector('[data-emote-button]')).toBeNull();
  });

  it('keeps the words about a price to the bidding, and gives each place its own Dark Arts', () => {
    const open = (place: 'auctionBid' | 'auctionTable' | 'auctionMatch') => {
      const one = bar(place, AUCTION2_REACTIONS);
      const row = one.kinds();
      fireEvent.click(one.view.container.querySelector('[data-emote-button]')!);
      const tray = one.kinds(one.view.container.querySelector('[data-emote-tray]')!);
      one.view.unmount();
      return { row, tray };
    };
    expect(open('auctionBid').tray).toContain('too_broke');
    expect(open('auctionMatch').row).toEqual(['applause', 'laugh', 'shock']);
    expect(open('auctionMatch').tray).toContain('wake_keeper');
    expect(open('auctionMatch').tray).not.toContain('too_broke');
    expect(open('auctionTable').tray).toContain('all_that_money');
  });

  it('the league tells a match from the time between matches', () => {
    const { view } = show(league(30_000), match(league(30_000), { own: { formation: '4-3-3', tactic: null, tacticReady: false, emotes: [...AUCTION2_REACTIONS] } }));
    fireEvent.click(view.container.querySelector('[data-emote-button]')!);
    const playing = view.container.querySelector('[data-testid="pitch"]') !== null;
    expect(view.container.querySelector('[data-emote-tray]')!.getAttribute('data-emote-place')).toBe(playing ? 'auctionMatch' : 'auctionTable');
  });
});

describe('the silent auction', () => {
  const silent = (from: number, seatIds: string[] = []) => ({ silent: { from: new Date(Date.now() + from).toISOString(), seatIds }, clockEndsAt: new Date(Date.now() + 14_000).toISOString(), clockMs: 15_000 });

  it('is announced over the room, then takes one number inside his money', () => {
    const called = show(bidding(silent(2_500)));
    expect(called.view.container.querySelector('[data-silent-announcement]')).toBeTruthy();
    called.view.unmount();
    const { result, view } = show(bidding(silent(-1_000)));
    expect(view.container.querySelector('[data-silent-announcement]')).toBeNull();
    // No raise buttons, no leader, no price.
    expect(screen.queryByText('auction2.allIn')).toBeNull();
    const field = screen.getByLabelText('auction2.silentWrite');
    const send = screen.getByText('auction2.silentSend') as HTMLButtonElement;
    fireEvent.change(field, { target: { value: '999' } });
    expect(send.disabled).toBe(true);
    fireEvent.change(field, { target: { value: '42' } });
    fireEvent.click(send);
    expect(result.bid).toHaveBeenCalledWith(42 * M);
    expect(screen.getByText('auction2.silentWritten {"amount":"€42M"}')).toBeTruthy();
    expect(screen.queryByLabelText('auction2.silentWrite')).toBeNull();
  });

  it('shows every number at once when they are opened, the winner last among them', () => {
    const open = bidding(silent(-9_000, ['a', 'b', 'c']));
    const view = render(<Auction2Flow match={match(open)} state={open} onPlayAgain={vi.fn()} onExit={vi.fn()} />);
    expect(view.container.querySelector('[data-silent-reveal]')).toBeNull();
    const sold = bidding({ ...silent(-9_000, ['a', 'b', 'c', 'd']), resolution: 'sold', winnerSeatId: 'b', winningBid: 51 * M, highestBid: 51 * M, highestBidderSeatId: 'b', clockEndsAt: null, bids: [{ seatId: 'a', amount: 20 * M }, { seatId: 'c', amount: 33 * M }, { seatId: 'b', amount: 51 * M }] }, { phase: 'lot_result', version: 4 });
    view.rerender(<Auction2Flow match={match(sold)} state={sold} onPlayAgain={vi.fn()} onExit={vi.fn()} />);
    const reveal = view.container.querySelector('[data-silent-reveal]')!;
    for (const text of ['€20M', '€33M', '€51M', 'auction2.silentNone']) expect(reveal.textContent).toContain(text);
  });
});

describe('what comes and goes by itself', () => {
  it('shows each reaction for its own time, whatever comes after it, and nothing from before the screen opened', () => {
    vi.useFakeTimers();
    try {
      const at = (seatId: string, n: number) => ({ matchId: 'm1', seatId, kind: 'laugh' as const, at: `t${n}` });
      const view = renderHook(({ list }) => useShownReactions(list, 2_000), { initialProps: { list: [at('z', 0)] } });
      expect(view.result.current).toEqual([]);
      view.rerender({ list: [at('z', 0), at('a', 1)] });
      act(() => { vi.advanceTimersByTime(1_000); });
      view.rerender({ list: [at('z', 0), at('a', 1), at('b', 2)] });
      expect(view.result.current.map((entry) => entry.seatId)).toEqual(['a', 'b']);
      act(() => { vi.advanceTimersByTime(1_050); });
      expect(view.result.current.map((entry) => entry.seatId)).toEqual(['b']);
      act(() => { vi.advanceTimersByTime(1_000); });
      expect(view.result.current).toEqual([]);
    } finally { vi.useRealTimers(); }
  });

  it('takes "lost connection" down in its own time, though he is back at once', () => {
    vi.useFakeTimers();
    try {
      const at = (away: boolean) => bidding({}, { seats: [seat('a', 'user-1'), seat('b', 'user-2', away ? { away: true } : {}), seat('c', null), seat('d', null)] });
      const view = renderHook(({ state }) => useSeatNotices(state, 'a'), { initialProps: { state: at(false) } });
      view.rerender({ state: at(true) });
      act(() => { vi.advanceTimersByTime(1_000); });
      view.rerender({ state: at(false) });
      expect(view.result.current.map((notice) => notice.tone)).toEqual(['away', 'back']);
      act(() => { vi.advanceTimersByTime(3_600); });
      expect(view.result.current.map((notice) => notice.tone)).toEqual(['back']);
      act(() => { vi.advanceTimersByTime(2_000); });
      expect(view.result.current).toEqual([]);
    } finally { vi.useRealTimers(); }
  });

  it('gives the field back when a silent number never reached the server', () => {
    vi.useFakeTimers();
    try {
      show(bidding({ silent: { from: new Date(Date.now() - 1_000).toISOString(), seatIds: [] }, clockMs: 15_000 }));
      fireEvent.change(screen.getByLabelText('auction2.silentWrite'), { target: { value: '42' } });
      fireEvent.click(screen.getByText('auction2.silentSend'));
      expect(screen.queryByLabelText('auction2.silentWrite')).toBeNull();
      act(() => { vi.advanceTimersByTime(2_600); });
      expect(screen.getByLabelText('auction2.silentWrite')).toBeTruthy();
    } finally { vi.useRealTimers(); }
  });
});

describe('the closing screen', () => {
  it('shows what the match did to his Elo and to everybody else\'s', () => {
    const state = league(999_000, { phase: 'finished' });
    const table = state.seats.map((entry, index) => ({ userId: entry.userId!, place: index + 1, deltaRp: [31, 9, -11, -29][index], rp: 1_200 + index * 10 }));
    const rank = { source: 'auction' as const, matchId: 'm1', game: 'auction', state: 'settled' as const, result: 'win' as const, placed: true, rp: 1_200, deltaRp: 31, tier: 'Bench', bands: [{ tier: 'Bench', minRp: 1_000 }, { tier: 'Rotation', minRp: 1_500 }], table };
    const view = render(<Auction2Flow match={match(state)} state={state} rankPreview={rank} onPlayAgain={vi.fn()} onExit={vi.fn()} />);
    expect(view.container.querySelector('[data-elo-delta="31"]')!.textContent).toBe('+31');
    expect([...view.container.querySelectorAll('[data-elo-row]')].map((row) => row.textContent!.slice(-3))).toEqual(['+31', '0+9', '−11', '−29']);
    expect([...view.container.querySelectorAll('[data-podium-elo]')].map((el) => el.getAttribute('data-podium-elo')).sort()).toEqual(['-11', '-29', '31', '9']);
  });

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
