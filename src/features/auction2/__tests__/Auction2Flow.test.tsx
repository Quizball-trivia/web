import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Auction2Seat, Auction2State } from '../types';
import type { UseAuction2MatchResult } from '../useAuction2Match';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({
    locale: 'en',
    t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key),
  }),
}));
vi.mock('@/components/AvatarPreview', () => ({ AvatarPreview: () => null }));
vi.mock('@/components/match/QuitMatchModal', () => ({ QuitMatchModal: () => null }));
vi.mock('@/features/auction/components/shared/ScreenBackdrop', () => ({
  ScreenBackdrop: () => null,
  SCREEN_GLOW: { bidding: '', win: '' },
}));

const health = vi.hoisted(() => ({ phase: 'connected' }));
vi.mock('@/lib/realtime/connection-health', async (original) => ({ ...(await original<object>()), useRealtimeConnectionHealth: () => health }));

import { Auction2Flow } from '../Auction2Flow';

const M = 1_000_000;

function seat(seatId: string, userId: string | null): Auction2Seat {
  return {
    seatId, userId, displayName: `Manager ${seatId}`, avatarUrl: null, avatarCustomization: null, tier: null, rp: null,
    budget: 300 * M, maxBid: 270 * M, emptySlots: 11, forfeited: false,
    squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {},
  };
}

function baseState(overrides: Partial<Auction2State> = {}): Auction2State {
  return {
    matchId: 'm1', version: 3, phase: 'bidding', formation: '4-3-3',
    required: { GK: 1, DEF: 4, MID: 3, FWD: 3 }, category: null,
    rules: { minBid: 3 * M, bidStep: M, bidClockMs: 10_000 },
    seats: [seat('a', 'user-1'), seat('b', 'user-2'), seat('c', null), seat('d', null)],
    currentLot: {
      lotId: 'lot-1', lotIndex: 0, positionGroup: 'FWD',
      footballer: { id: 'f1', name: 'Test Striker', positionGroup: 'FWD', imageUrl: null, currentClub: 'Club', nationality: null, league: null },
      eligibleSeatIds: ['a', 'b', 'c', 'd'], outSeatIds: [], bids: [], highestBidderSeatId: 'b', highestBid: 5 * M, minBid: 6 * M,
      clockEndsAt: new Date(Date.now() + 8_000).toISOString(), resolution: null, winnerSeatId: null, winningBid: 0, penalties: [],
    },
    lotsPlayed: 1, lotsRemaining: 43, firstLotAt: null, tournament: null, tournamentStartedAt: null,
    tournamentTimeline: { introMs: 6000, matchdayMs: 11000, tableMs: 5000, finalMs: 14000 },
    rankings: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function match(state: Auction2State, overrides: Partial<UseAuction2MatchResult> = {}): UseAuction2MatchResult {
  return {
    state, selfSeat: state.seats[0], lastEvent: null, serverOffsetMs: 0, finished: null, error: null, refusedAt: { tactic: null, transfer: null },
    bid: vi.fn(), out: vi.fn(), takeDeal: vi.fn(), banPack: vi.fn(), setFormation: vi.fn(), setTactic: vi.fn(), setTransfer: vi.fn(), setLineup: vi.fn(), forfeit: vi.fn(), reset: vi.fn(), own: null, lost: null,
    ...overrides,
  };
}

const flow = (state: Auction2State, result: UseAuction2MatchResult) => (
  <Auction2Flow match={result} state={state} onPlayAgain={vi.fn()} onExit={vi.fn()} />
);
function renderFlowView(state: Auction2State, result: UseAuction2MatchResult) {
  return render(flow(state, result));
}
function rerenderFlow(view: ReturnType<typeof render>, state: Auction2State, result: UseAuction2MatchResult) {
  view.rerender(flow(state, result));
}

function renderFlow(state: Auction2State, result = match(state)) {
  render(
    <Auction2Flow
      match={result}
      state={state}
      onPlayAgain={vi.fn()}
      onExit={vi.fn()}
    />,
  );
  return result;
}

vi.mock('../components/Auction2PackDraft', () => ({
  Auction2PackDraft: ({ onBan, onDone }: { onBan: (slug: string) => void; onDone: () => void }) => (
    <><button type="button" onClick={() => onBan('p1')}>block p1</button><button type="button" onClick={onDone}>draft shown</button></>
  ),
}));

describe('Auction2Flow', () => {
  it('blocks packs first, shows the one left over, then opens the formations', () => {
    const draft = (turnSeatId: string | null) => baseState({
      phase: 'created', currentLot: null, firstLotAt: new Date(Date.now() + 40_000).toISOString(),
      packDraft: { packs: [{ slug: 'p1', title: { en: 'Pack 1' } }], order: ['a'], bans: [], turnSeatId, turnStartsAt: new Date().toISOString(), turnEndsAt: new Date(Date.now() + 10_000).toISOString() },
    });
    const open = draft('a');
    const result = match(open);
    const view = renderFlowView(open, result);
    fireEvent.click(screen.getByText('block p1'));
    expect(result.banPack).toHaveBeenCalledWith('p1');
    expect(screen.queryByRole('radio', { name: /3-5-2/ })).toBeNull();
    // Settled: still on show until the reveal is over.
    const settled = draft(null);
    rerenderFlow(view, settled, match(settled));
    expect(screen.queryByRole('radio', { name: /3-5-2/ })).toBeNull();
    fireEvent.click(screen.getByText('draft shown'));
    expect(screen.getByRole('radio', { name: /3-5-2/ })).toBeTruthy();
    view.unmount();
    // A page opened once it is settled starts at the formations.
    renderFlow(settled);
    expect(screen.getByRole('radio', { name: /3-5-2/ })).toBeTruthy();
  });

  it('says the connection dropped, in every phase that is still being played', () => {
    vi.useFakeTimers();
    health.phase = 'reconnecting';
    try {
      for (const phase of ['created', 'bidding', 'tactics'] as const) {
        const view = renderFlowView(baseState({ phase }), match(baseState({ phase })));
        expect(screen.queryByText('common.offlineReconnecting')).toBeNull();
        act(() => { vi.advanceTimersByTime(1_600); });
        expect(screen.getByText('common.offlineReconnecting')).toBeTruthy();
        view.unmount();
      }
    } finally {
      health.phase = 'connected';
      vi.useRealTimers();
    }
  });

  it('shows the player without a rating while bidding and sends the chosen bid', () => {
    const result = renderFlow(baseState());
    expect(screen.getByText('Test Striker')).toBeTruthy();
    expect(screen.getByLabelText('auction2.ratingHidden')).toBeTruthy();
    fireEvent.click(screen.getAllByLabelText('auction2.bidAmount {"amount":"€6M"}')[0]);
    expect(result.bid).toHaveBeenCalledWith(6 * M);
    fireEvent.click(screen.getByText('auction2.fold'));
    expect(result.out).toHaveBeenCalled();
  });

  it('offers no bid buttons to the manager who already leads', () => {
    const state = baseState();
    state.currentLot!.highestBidderSeatId = 'a';
    renderFlow(state);
    expect(screen.getByText('auction2.youLead')).toBeTruthy();
    expect(screen.queryByText('auction2.fold')).toBeNull();
  });

  it('reveals the rating once the player is sold', () => {
    const state = baseState({ phase: 'lot_result' });
    state.currentLot = {
      ...state.currentLot!, resolution: 'sold', winnerSeatId: 'b', winningBid: 5 * M, clockEndsAt: null,
      footballer: { ...state.currentLot!.footballer, rating: 88 },
    };
    renderFlow(state);
    expect(screen.getByText('88')).toBeTruthy();
    expect(screen.getByText('auction2.sold')).toBeTruthy();
    expect(screen.queryByLabelText('auction2.ratingHidden')).toBeNull();
  });

  it('lets the manager pick a formation in the seconds before the first lot', () => {
    const result = renderFlow(baseState({ phase: 'created', currentLot: null, firstLotAt: new Date(Date.now() + 10_000).toISOString() }));
    fireEvent.click(screen.getByRole('radio', { name: /3-5-2/ }));
    expect(result.setFormation).toHaveBeenCalledWith('3-5-2', false);
    // Ready locks the shape in: the auction can start without waiting for the clock.
    fireEvent.click(screen.getByRole('button', { name: 'auction2.ready' }));
    expect(result.setFormation).toHaveBeenLastCalledWith('3-5-2', true);
    expect(screen.getByRole('radio', { name: /3-5-2/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /3-5-2/ }).getAttribute('aria-checked')).toBe('true');
    // Ready can be taken back while the others are still choosing: the shapes open again.
    fireEvent.click(screen.getByRole('button', { name: 'auction2.unready' }));
    expect(result.setFormation).toHaveBeenLastCalledWith('3-5-2', false);
    expect(screen.getByRole('radio', { name: /4-4-2/ })).not.toBeDisabled();
    fireEvent.click(screen.getByRole('radio', { name: /4-4-2/ }));
    expect(result.setFormation).toHaveBeenLastCalledWith('4-4-2', false);
  });

  it('puts the formation screen back to ready when the server refuses taking Ready back', () => {
    const state = baseState({ phase: 'created', currentLot: null, firstLotAt: new Date(Date.now() + 10_000).toISOString() });
    const result = match(state);
    const view = renderFlowView(state, result);
    fireEvent.click(screen.getByRole('radio', { name: /3-5-2/ }));
    fireEvent.click(screen.getByRole('button', { name: 'auction2.ready' }));
    fireEvent.click(screen.getByRole('button', { name: 'auction2.unready' }));
    expect(screen.getByRole('radio', { name: /4-4-2/ })).not.toBeDisabled();
    // Everyone was ready already: the server says no, and the screen shows what the server holds (ready, locked).
    rerenderFlow(view, state, { ...result, error: { code: 'auction2_invalid_action', message: 'Every manager is ready', at: Date.now() } });
    expect(screen.getByRole('radio', { name: /4-4-2/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /3-5-2/ }).getAttribute('aria-checked')).toBe('true');
  });

  it('treats a Ready held from before a rejoin as one to take back, and a late refusal still puts it back', () => {
    const state = baseState({ phase: 'created', currentLot: null, firstLotAt: new Date(Date.now() + 10_000).toISOString() });
    const result = match(state, { own: { formation: '3-5-2', formationReady: true } as UseAuction2MatchResult['own'] });
    const view = renderFlowView(state, result);
    expect(screen.getByRole('radio', { name: /4-4-2/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'auction2.unready' }));
    expect(result.setFormation).toHaveBeenLastCalledWith('3-5-2', false);
    expect(screen.getByRole('radio', { name: /4-4-2/ })).not.toBeDisabled();
    // However long the answer took, a refusal because the table is complete restores Ready on the shape held.
    rerenderFlow(view, state, { ...result, error: { code: 'auction2_invalid_action', message: 'Every manager is ready: the auction is starting', at: Date.now() + 10_000 } });
    expect(screen.getByRole('radio', { name: /4-4-2/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /3-5-2/ }).getAttribute('aria-checked')).toBe('true');
  });

  it('keeps the shapes open when an error has nothing to do with a take-back', () => {
    const state = baseState({ phase: 'created', currentLot: null, firstLotAt: new Date(Date.now() + 10_000).toISOString() });
    const result = match(state);
    const view = renderFlowView(state, result);
    fireEvent.click(screen.getByRole('button', { name: 'auction2.ready' }));
    fireEvent.click(screen.getByRole('button', { name: 'auction2.unready' }));
    rerenderFlow(view, state, { ...result, error: { code: 'auction_action_failed', message: 'Something else', at: Date.now() } });
    expect(screen.getByRole('radio', { name: /4-4-2/ })).not.toBeDisabled();
  });

  it('asks for a tactic before the league and locks it in on ready', () => {
    const result = renderFlow(baseState({ phase: 'tactics', currentLot: null, tacticsEndsAt: new Date(Date.now() + 20_000).toISOString() }));
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    fireEvent.click(radios[2]);
    expect(result.setTactic).toHaveBeenLastCalledWith('aggressive', false);
    fireEvent.click(screen.getByRole('button', { name: 'auction2.ready' }));
    expect(result.setTactic).toHaveBeenLastCalledWith('aggressive', true);
    expect(screen.queryByRole('button', { name: 'auction2.ready' })).toBeNull();
    // Taking it back opens the tactic again until everyone is ready or the clock ends.
    fireEvent.click(screen.getByRole('button', { name: 'auction2.unready' }));
    expect(result.setTactic).toHaveBeenLastCalledWith('aggressive', false);
    fireEvent.click(screen.getAllByRole('radio')[1]);
    expect(result.setTactic).toHaveBeenLastCalledWith('counter', false);
    expect(screen.getByRole('button', { name: 'auction2.ready' })).toBeTruthy();
  });

  it('shows the final standings and rewards when the match is over', () => {
    const fixture = (id: string, matchday: number, home: string, away: string) => ({
      fixtureId: id, stage: 'league' as const, matchday, homeSeatId: home, awaySeatId: away, homeGoals: 1, awayGoals: 0,
      goals: [{ minute: 30, seatId: home, footballerId: null, scorerName: 'Scorer' }], penalties: null, winnerSeatId: home,
    });
    const state = baseState({
      phase: 'finished', currentLot: null, tournamentStartedAt: new Date().toISOString(),
      tournament: {
        seed: 's',
        teams: ['a', 'b', 'c', 'd'].map((seatId) => ({ seatId, gk: 80, def: 80, mid: 80, att: 80, overall: 80 })),
        league: [fixture('1', 1, 'a', 'b'), fixture('2', 1, 'c', 'd')],
        table: ['a', 'c', 'b', 'd'].map((seatId, index) => ({
          seatId, played: 1, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0, position: index + 1,
        })),
        final: { ...fixture('final', 2, 'a', 'c'), stage: 'final' },
        championSeatId: 'a',
      },
      rankings: ['a', 'c', 'b', 'd'].map((seatId, index) => ({
        seatId, userId: null, displayName: `Manager ${seatId}`, rank: index + 1, leaguePosition: index + 1,
        points: 3, teamOverall: 80, budgetRemaining: 0, forfeited: false,
      })),
    });
    renderFlow(state, match(state, { finished: { matchId: 'm1', rank: 1, coins: 120, auctionPoints: 50 } }));
    expect(screen.getByText('auction2.champion')).toBeTruthy();
    expect(screen.getByText(/auction2\.coins \{"count":120\}/)).toBeTruthy();
    expect(screen.getByText('auction2.playAgain')).toBeTruthy();
  });
});
