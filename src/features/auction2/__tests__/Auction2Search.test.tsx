import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));
vi.mock('@/features/zone-match/zoneMatch3d.webgl', () => ({ useWebGL: () => false }));
vi.mock('@/lib/sounds/useGameSounds', async (importOriginal) => ({ ...(await importOriginal<object>()), useGameSounds: () => ({ playSfx: () => {} }) }));
vi.mock('@/lib/preferences/userPreferences', () => ({ useUserPreferences: () => ({ soundEnabled: false }) }));
vi.mock('@/features/play-redesign/cosmetics/quizMatchItems', () => ({ useMyCosmetics: () => ({ ball: null }) }));
vi.mock('../components/AuctionSearchScene', () => ({ default: () => null }));

import { onlineCopy } from '@/features/online-kit/copy';
import type { RankStakesPayload } from '@/lib/realtime/socket.types';
import { Auction2Search } from '../components/Auction2Search';
import { seatRank } from '../seatRank';

const table = ['a', 'b', 'c', 'd'].map((userId) => ({ userId, displayName: userId }));
const screenFor = (players: typeof table, key: string) => (
  <Auction2Search key={key} joined={players.length} total={4} players={players} selfUserId="a" selfDisplayName="a" />
);
/** The number on the board: how many managers have reached their spot. */
const onBoard = (root: HTMLElement) => [...root.querySelectorAll('.bg-brand-blue\\/40')].at(-1)?.textContent;
const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe('walking in to the search room', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'Date'] });
  });
  afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('does not walk anyone in again when the full-table lineup takes over', () => {
    const { container, rerender, unmount } = render(screenFor(table, 'search'));
    expect(onBoard(container)).toBe('0');
    pass(4300);
    rerender(screenFor(table, 'lineup'));
    expect(onBoard(container)).toBe('4');
    unmount();
    pass(6000);
  });

  it('brings managers found together in one after another', () => {
    const { container, rerender, unmount } = render(screenFor(table.slice(0, 1), 'search'));
    pass(5000);
    expect(onBoard(container)).toBe('1');
    rerender(screenFor(table, 'search'));
    pass(100);
    // The later ones' seats stay empty until they walk in.
    expect(screen.getAllByText('auctionGame.waitingBidder')).toHaveLength(2);
    // Nor does the status line give the full table away.
    expect(screen.getByRole('status').textContent).toBe('auctionGame.searchStatusStep2');
    pass(1500);
    expect(onBoard(container)).toBe('2');
    // One after another, 300 ms apart (it was 900: the whole reveal has six seconds now).
    pass(300);
    expect(onBoard(container)).toBe('3');
    pass(300);
    expect(onBoard(container)).toBe('4');
    unmount();
    pass(6000);
  });

  it('keeps the server\'s seat order when you are not first', () => {
    const { container } = render(
      <Auction2Search joined={2} total={4} players={table.slice(0, 2)} selfUserId="b" selfDisplayName="b" />,
    );
    pass(1000);
    const names = [...container.querySelectorAll('.border-white\\/20')].map((el) => el.textContent);
    expect(names).toEqual(['a', 'b']);
  });

  it('starts over for a new search', () => {
    const first = render(screenFor(table, 'search'));
    pass(2000);
    first.unmount();
    pass(6000);
    const { container } = render(screenFor(table.slice(0, 1), 'search'));
    expect(onBoard(container)).toBe('0');
  });
});

const stakes = (over: Partial<RankStakesPayload> = {}): RankStakesPayload => ({
  source: 'auction', matchId: 'm', game: 'auction', state: 'rated', elo: 1500, tier: 'Legend', stakes: [20, 7, -7, -20],
  rivals: [{ userId: 'x', elo: 1100 }, { userId: 'c', elo: 2840, tier: 'Legend' }, { userId: 'd' }], ...over,
});

describe('the rank on the cards', () => {
  const seats = ['a', 'b', 'c', 'd'].map((id) => ({ seatId: `seat-${id}`, userId: id === 'b' ? null : id }));

  it('is the Elo the table was admitted at, by id, then by place, and none at an unrated table', () => {
    expect(seats.map((seat) => seatRank(seats, seat, 'seat-a', stakes())?.elo)).toEqual([1500, 1100, 2840, undefined]);
    expect(seatRank(seats, seats[2], 'seat-a', stakes({ state: 'unrated' }))).toBeNull();
    expect(seatRank(seats, seats[2], 'seat-a', null)).toBeNull();
  });

  it('shows the Elo or the placement game, only at a ranked table', () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    const copy = onlineCopy('en').result;
    const players = [
      { ...table[0], placement: { played: 0, needed: 3 } }, { ...table[1], placement: { played: 3, needed: 3 } }, { ...table[2], tier: 'Legend', rp: 2840 },
    ];
    const show = (ranked: boolean) => <Auction2Search joined={3} total={4} players={players} selfUserId="a" selfDisplayName="a" fx={{}} showdown={{ ranked }} />;
    const view = render(show(true));
    expect(screen.getByText(copy.placement(1, 3))).toBeTruthy();
    expect(screen.getByText(copy.placementWaiting)).toBeTruthy();
    expect(screen.getByText('2,840 Elo')).toBeTruthy();
    view.rerender(show(false));
    expect(screen.queryByText('2,840 Elo')).toBeNull();
    expect(screen.queryByText(copy.placement(1, 3))).toBeNull();
    vi.unstubAllGlobals();
  });

  it('shows what each place is worth once the table is called', () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    const show = (answer: RankStakesPayload) => <Auction2Search joined={4} total={4} players={table} selfUserId="a" selfDisplayName="a" fx={{}} showdown={{ ranked: true, stakes: answer }} />;
    const { container, rerender } = render(show(stakes()));
    expect(container.querySelector('[data-rank-stakes="places"]')).toBeTruthy();
    rerender(show(stakes({ state: 'unrated' })));
    expect(container.querySelector('[data-rank-stakes]')).toBeNull();
    vi.unstubAllGlobals();
  });
});
