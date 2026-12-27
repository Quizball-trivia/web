import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/stores/auth.store';
import type { Auction2Seat, Auction2State } from '../types';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({
    locale: 'en',
    t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key),
  }),
}));
vi.mock('@/components/AvatarPreview', () => ({ AvatarPreview: () => null }));
vi.mock('@/features/zone-match/AvatarFullBody', () => ({ AvatarFullBody: () => null, applyFullBodyPose: () => {} }));
vi.mock('@/features/auction/components/shared/ScreenBackdrop', () => ({ ScreenBackdrop: () => null, SCREEN_GLOW: { bidding: '', win: '' } }));
// The pitch is a canvas; these cases are about who is shown which game.
vi.mock('../components/MatchPitch', async (original) => ({ ...(await original<typeof import('../components/MatchPitch')>()), MatchPitch: () => <div data-testid="pitch" /> }));

import { Auction2Podium } from '../components/Auction2Podium';
import { Auction2TournamentScreen } from '../components/Auction2TournamentScreen';
import { sampleTable } from '../dev/sampleTable';
import { restingSeats } from '../logic';

const TIMELINE = { introMs: 1000, matchdayMs: 40_000, tableMs: 5000, finalMs: 14_000 };

function tableOf(count: number, elapsedMs: number, phase: Auction2State['phase'] = 'tournament', timeline: Auction2State['tournamentTimeline'] = TIMELINE) {
  const { seats, tournament } = sampleTable(count);
  const state: Auction2State = {
    matchId: 'm1', version: 1, phase, formation: '4-3-3', required: { GK: 1, DEF: 4, MID: 3, FWD: 3 }, category: null,
    rules: { minBid: 0, bidStep: 0, bidClockMs: 15_000 },
    seats: seats.map((seat): Auction2Seat => ({
      seatId: seat.seatId, userId: seat.seatId, displayName: seat.displayName, avatarUrl: null, avatarCustomization: null, tier: null, rp: null,
      budget: 0, maxBid: 0, emptySlots: 0, forfeited: false, formation: '4-3-3', squad: seat.squad, paid: {},
    })),
    currentLot: null, lotsPlayed: 0, lotsRemaining: 0, firstLotAt: null,
    tournament, tournamentStartedAt: new Date(Date.now() - elapsedMs).toISOString(), tournamentTimeline: timeline,
    rankings: null, createdAt: '', updatedAt: '',
  };
  return { state, tournament };
}

function show(count: number, selfSeatId: string, elapsedMs: number, phase: Auction2State['phase'] = 'tournament') {
  const { state, tournament } = tableOf(count, elapsedMs, phase);
  render(
    <Auction2TournamentScreen
      state={state}
      tournament={tournament}
      selfSeat={state.seats.find((seat) => seat.seatId === selfSeatId) ?? null}
      serverOffsetMs={0}
      finished={null}
      onPlayAgain={vi.fn()}
      onExit={vi.fn()}
    />,
  );
  return { state, tournament };
}

describe('Auction2TournamentScreen with a friendly table', () => {
  it('shows a manager with no game this matchday another game of the round, and says they rest', () => {
    const { state, tournament } = tableOf(7, 0);
    const first = tournament.league.filter((fixture) => fixture.matchday === 1);
    const [resting] = restingSeats(first, state.seats.map((seat) => seat.seatId));
    const name = (seatId: string) => state.seats.find((seat) => seat.seatId === seatId)!.displayName;

    show(7, resting, 5000);
    expect(screen.getByText(`auction2.restThisMatchday ${JSON.stringify({ home: name(first[0].homeSeatId), away: name(first[0].awaySeatId) })}`)).toBeTruthy();
    // The live table lists the whole table, and the other games of the round are there as score lines.
    expect(screen.getAllByRole('row')).toHaveLength(1 + 7);
    expect(screen.getAllByText('auction2.otherMatch')).toHaveLength(first.length - 1);
  });

  it('tells a manager who has a game nothing about resting', () => {
    const { tournament } = tableOf(7, 0);
    show(7, tournament.league[0].homeSeatId, 5000);
    expect(screen.queryByText(/auction2\.restThisMatchday/)).toBeNull();
  });

  it('names who rested under the results of the matchday', () => {
    const { state, tournament } = tableOf(5, 0);
    const [resting] = restingSeats(tournament.league.filter((fixture) => fixture.matchday === 1), state.seats.map((seat) => seat.seatId));
    show(5, tournament.league[0].homeSeatId, TIMELINE.introMs + TIMELINE.matchdayMs + 1000);
    expect(screen.getByText(`auction2.restingManagers ${JSON.stringify({ names: state.seats.find((seat) => seat.seatId === resting)!.displayName })}`)).toBeTruthy();
    expect(screen.getAllByRole('row')).toHaveLength(1 + 5);
  });

  it('offers a report about the own squad at the end, and none while the introduction runs', () => {
    const { state, tournament } = tableOf(4, 500, 'tournament', { ...TIMELINE, marketMs: 1000 });
    const seat = state.seats[0];
    const signing = Object.values(seat.squad).flat()[0];
    signing.rating = 80;
    seat.paid = { [signing.id]: 10 };
    const props = { tournament, selfSeat: seat, serverOffsetMs: 0, finished: null, onPlayAgain: vi.fn(), onExit: vi.fn() };
    const { unmount } = render(<Auction2TournamentScreen {...props} state={state} />);
    expect(screen.getByText('auction2.marketReport')).toBeTruthy();
    expect(document.querySelectorAll('[data-market]').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('[data-report-flag]')).toHaveLength(0);
    unmount();
    render(<Auction2TournamentScreen {...props} state={{ ...state, phase: 'finished' }} />);
    expect(document.querySelectorAll('[data-report-flag="auction"]')).toHaveLength(1);
  });

  it('says nothing about resting at an even table', () => {
    const { tournament } = tableOf(4, 0);
    show(4, tournament.league[0].homeSeatId, TIMELINE.introMs + TIMELINE.matchdayMs + 1000);
    expect(screen.queryByText(/auction2\.restingManagers/)).toBeNull();
  });

  it('disables a pending replay and offers a new room if the table is unavailable', () => {
    const { state, tournament } = tableOf(4, 0, 'finished');
    const play = vi.fn();
    const props = { state, tournament, selfSeat: state.seats[0], serverOffsetMs: 0, finished: null, onPlayAgain: play, onExit: vi.fn() };
    const { rerender } = render(<Auction2TournamentScreen {...props} rematchStatus="pending" />);
    fireEvent.click(screen.getByText('friend.joining'));
    expect(play).not.toHaveBeenCalled();
    const create = vi.fn();
    rerender(<Auction2TournamentScreen {...props} rematchStatus="unavailable" onCreateRoom={create} />);
    fireEvent.click(screen.getByText('friend.retry'));
    expect(play).toHaveBeenCalledOnce();
    expect(create).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('friend.inviteNewRoom'));
    expect(create).toHaveBeenCalledOnce();
    expect(play).toHaveBeenCalledOnce();
  });

  it('ends with three on the podium and everyone else listed below, ten in all', () => {
    const { state } = show(10, 'seat-1', 0, 'finished');
    const places = screen.getAllByRole('listitem').map((item) => item.getAttribute('aria-label')).filter((label): label is string => Boolean(label && /^\d+\. /.test(label)));
    expect(places).toHaveLength(10);
    expect(places.map((label) => Number(label.split('.')[0])).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const seat of state.seats) expect(places.some((label) => label.endsWith(` ${seat.displayName}`))).toBe(true);
  });

  it('keeps all four of a ranked table on the podium', () => {
    show(4, 'seat-1', 0, 'finished');
    const places = screen.getAllByRole('listitem').map((item) => item.getAttribute('aria-label')).filter((label): label is string => Boolean(label && /^\d+\. /.test(label)));
    expect(places).toHaveLength(4);
    expect(document.querySelector('ol[start]')).toBeNull();
  });
});

const sendFriend = vi.hoisted(() => vi.fn().mockResolvedValue({ status: 'pending' }));
vi.mock('@/lib/repositories/social.repo', () => ({
  getFriends: async () => ({ friends: [] }),
  getFriendRequests: async () => ({ incoming: [], outgoing: [], incomingCount: 0 }),
  createFriendRequest: sendFriend,
}));

it('keeps podium requests independent and sends the account ID, skipping self and ineligible seats', async () => {
  useAuthStore.setState({ status: 'authenticated' });
  const { state, tournament } = tableOf(4, 0, 'finished');
  state.seats.forEach((seat, index) => {
    seat.userId = 'user-' + index;
    if (index !== 3) seat.canAddFriend = true;
  });
  const client = new QueryClient();
  const podium = () => <QueryClientProvider client={client}>
    <Auction2Podium state={state} tournament={tournament} selfSeatId={state.seats[0].seatId} finished={null} />
  </QueryClientProvider>;
  const { rerender } = render(podium());
  expect(screen.getAllByRole('button', { name: /results.addFriend/ })).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'results.addFriend ' + state.seats[2].displayName }));
  await waitFor(() => expect(sendFriend).toHaveBeenCalledWith({ targetUserId: 'user-2' }));
  expect(screen.getByRole('button', { name: /results.friendRequestSent/ })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'results.addFriend ' + state.seats[1].displayName })).toBeEnabled();
  // After a friend room too: the server says who has an account to add.
  state.friendly = true;
  rerender(podium());
  expect(screen.getAllByRole('button')).toHaveLength(2);
  // A guest has no friends list to add anyone to.
  act(() => useAuthStore.setState({ status: 'anonymous' }));
  expect(screen.queryByRole('button')).toBeNull();
});

it('offers everyone below the podium of a bigger room too', () => {
  useAuthStore.setState({ status: 'authenticated' });
  const { state, tournament } = tableOf(6, 0, 'finished');
  state.friendly = true;
  state.seats.forEach((seat, index) => { seat.userId = 'user-' + index; seat.canAddFriend = true; });
  render(<QueryClientProvider client={new QueryClient()}>
    <Auction2Podium state={state} tournament={tournament} selfSeatId={state.seats[0].seatId} finished={null} />
  </QueryClientProvider>);
  for (const seat of state.seats.slice(1)) expect(screen.getByRole('button', { name: 'results.addFriend ' + seat.displayName })).toBeEnabled();
  expect(screen.getAllByRole('button', { name: /results.addFriend/ })).toHaveLength(5);
});

it.each([[undefined, true], [true, false]])('the podium names the pay only once it is known (pending: %s)', (payoutPending, shown) => {
  const { state, tournament } = tableOf(4, 0, 'finished');
  render(
    <Auction2Podium state={state} tournament={tournament} selfSeatId={state.seats[0].seatId} finished={{ matchId: 'm1', rank: 1, coins: 0, auctionPoints: null, payoutPending }} />,
  );
  expect(screen.queryByText(/auction2\.coins/) !== null).toBe(shown);
});

it('shows the tactic the server holds when it refuses the one just picked, and a later pick again', () => {
  const now = vi.spyOn(Date, 'now');
  const base = 1_800_000_000_000;
  now.mockReturnValue(base);
  const { state, tournament } = tableOf(4, TIMELINE.introMs + TIMELINE.matchdayMs + TIMELINE.tableMs + 500);
  const screenWith = (tacticRefusedAt: number | null) => (
    <Auction2TournamentScreen
      state={{ ...state, tournamentTimeline: { ...TIMELINE, changeMs: 12_000, changeAfterMatchday: 1 } }}
      tournament={tournament} selfSeat={state.seats[0]} serverOffsetMs={0} finished={null}
      pickedTactic="balanced" onTactic={vi.fn()} tacticRefusedAt={tacticRefusedAt} onPlayAgain={vi.fn()} onExit={vi.fn()}
    />
  );
  const chosen = () => screen.getAllByRole('radio').find((radio) => radio.getAttribute('aria-checked') === 'true')?.textContent;
  const { rerender } = render(screenWith(null));
  const held = chosen();
  const other = screen.getAllByRole('radio').find((radio) => radio.getAttribute('aria-checked') === 'false')!;
  fireEvent.click(other);
  expect(chosen()).toBe(other.textContent);
  now.mockReturnValue(base + 200);
  rerender(screenWith(base + 200));
  expect(chosen()).toBe(held);
  now.mockReturnValue(base + 400);
  fireEvent.click(screen.getAllByRole('radio').find((radio) => radio.getAttribute('aria-checked') === 'false')!);
  expect(chosen()).not.toBe(held);
  now.mockRestore();
});
