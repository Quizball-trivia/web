import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/stores/auth.store';
import { LeaderboardScreen } from '../LeaderboardScreen';
// The screen lazy-loads the selector; load it up front so the first test does not wait on the import.
import '../components/GameSelector';

vi.mock('@/lib/config', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/config')>()),
  SEASON_3_ENABLED: true,
}));

// These fixtures exercise the legacy tables when no live rank season is open.
const discovery = vi.hoisted(() => ({ failed: false }));
vi.mock('@/features/online-kit/useRankState', () => ({
  fetchRankState: async () => discovery.failed ? null : { season: null, games: [], placementGames: 3 },
}));

const playModes = vi.hoisted(() => ({ isAuctionCardEnabled: true, isTicTacToeEnabled: true }));
vi.mock('@/lib/features/playModes', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/features/playModes')>()),
  get isAuctionCardEnabled() { return playModes.isAuctionCardEnabled; },
  get isTicTacToeEnabled() { return playModes.isTicTacToeEnabled; },
}));

const nav = vi.hoisted(() => ({ search: '', replace: vi.fn(), push: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
  usePathname: () => '/leaderboard',
  useSearchParams: () => new URLSearchParams(nav.search),
}));

const getBoardMock = vi.fn();
const getBoardRankMock = vi.fn();
const getStandingsMock = vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => ({ standings: [], viewer: null }));
const getSeasonsMock = vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => ({ data: { seasons: [], currentSeasonNumber: 3 }, error: null }));
vi.mock('@/lib/repositories/leaderboard.repo', () => ({
  getBoard: (...args: unknown[]) => getBoardMock(...args),
  getBoardRank: (...args: unknown[]) => getBoardRankMock(...args),
  getStandings: (...args: unknown[]) => getStandingsMock(...args),
  getLeaderboardSeasons: (...args: unknown[]) => getSeasonsMock(...args),
}));

const row = (userId: string, username: string, rank: number) => ({
  userId, rank, username, avatarUrl: null, avatarCustomization: null, rp: 2000 - rank, tier: 'Captain', country: 'GE', trend: 'same' as const, trendValue: 0,
});

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const urls = () => replaceState.mock.calls.map((call) => String(call[2]));
const stripOrder = (container: HTMLElement) => [...container.querySelectorAll('[data-lb-game]')].map((tile) => tile.getAttribute('data-lb-game'));
const replaceState = vi.spyOn(window.history, 'replaceState');

beforeEach(() => {
  // The game picker writes the actual URL in place. Isolate it from the previous test.
  window.history.replaceState(null, "", "/leaderboard");
  vi.clearAllMocks();
  discovery.failed = false;
  nav.search = '';
  window.localStorage.clear();
  getBoardMock.mockResolvedValue([row('p1', 'TopOne', 1), row('p2', 'Second', 2), row('p3', 'Third', 3)]);
  getBoardRankMock.mockResolvedValue(null);
  useAuthStore.setState({ status: 'authenticated', user: { id: 'me', country: 'GE', favorite_club: null } as never });
});

describe('LeaderboardScreen game selector (Season 3)', () => {
  it('offers a retry when discovery fails and reads legacy rows only once no season is confirmed', async () => {
    discovery.failed = true;
    const user = userEvent.setup();
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    const retry = await screen.findByRole('button', { name: /try again/i });
    expect(getBoardMock).not.toHaveBeenCalled();
    expect(screen.queryByText('Play Kick Off to get your rank')).not.toBeInTheDocument();
    discovery.failed = false;
    await user.click(retry);
    await waitFor(() => expect(getBoardMock).toHaveBeenCalledWith('ranked', { kind: 'global' }, 50, 0, undefined));
    expect(retry).not.toBeInTheDocument();
  });

  it('opens on Kick Off, the ranked table, and names the game in the URL', async () => {
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect(await screen.findByRole('radio', { name: 'Kick Off' })).toHaveAttribute('aria-checked', 'true');
    await waitFor(() => expect(getBoardMock).toHaveBeenCalledWith('ranked', { kind: 'global' }, 50, 0, undefined));
    await waitFor(() => expect(urls().at(-1)).toBe('/leaderboard?game=match'));
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it('keeps the country filter but falls back to Kick Off for an old Tenable link', async () => {
    nav.search = 'game=tenable&board=country&country=GE';
    const { container } = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect(await screen.findByRole('radio', { name: 'Kick Off' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('heading', { name: 'Top players in Georgia' })).toBeInTheDocument();
    expect(stripOrder(container).sort()).toEqual(['auction', 'match', 'mini-football-grid']);
    for (const image of ['auction', 'quiz-match', 'mini-football-grid']) {
      expect(container.querySelector(`[data-lb-game] img[src="/assets/play-redesign/grid-v2/${image}.webp"]`)).not.toBeNull();
    }
  });

  it('asks a signed-in player without a rank on a table to play it', async () => {
    const { container } = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect(await screen.findByText('Play Kick Off to get your rank')).toBeInTheDocument();
    expect(screen.getByText("You're not on this board yet")).toBeInTheDocument();
    expect(container.querySelector('[data-lb-play-cta="match"]')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Play Kick Off' })).toHaveAttribute('href', '/play');
  });

  it('sends Tic-Tac-Toe and Auction to the Play page, where their dialogs start them, unless their card is off', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await user.click(await screen.findByRole('radio', { name: 'Tic-Tac-Toe' }));
    expect(await screen.findByRole('link', { name: 'Play Football Tic-Tac-Toe' })).toHaveAttribute('href', '/play');
    await user.click(screen.getByRole('radio', { name: 'Auction' }));
    expect(await screen.findByRole('link', { name: 'Play Auction' })).toHaveAttribute('href', '/play');
    unmount();

    playModes.isAuctionCardEnabled = false;
    try {
      const second = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
      expect(await screen.findByText('Play Auction to get your rank')).toBeInTheDocument();
      expect(second.container.querySelector('[data-lb-play]')).toBeNull();
    } finally {
      playModes.isAuctionCardEnabled = true;
    }
  });

  it("drops the previous game's standings when switching to Auction", async () => {
    nav.search = 'game=match&board=country&country=GE';
    getStandingsMock.mockResolvedValue({ standings: [{ key: 'GE', rank: 2, players: 40, score: 1234, topPlayer: null }], viewer: null });
    const user = userEvent.setup();
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect(await screen.findByText(/#2 · 1,234/)).toBeInTheDocument();
    getStandingsMock.mockResolvedValue({ standings: [], viewer: null });
    await user.click(await screen.findByRole('radio', { name: 'Auction' }));
    await waitFor(() => expect(screen.queryByText(/#2 · 1,234/)).not.toBeInTheDocument());
    expect(screen.queryByText(/#2 · 1,234/)).not.toBeInTheDocument();
  });

  it('shows no play prompt when the rank lookup fails', async () => {
    getBoardRankMock.mockRejectedValue(new Error('down'));
    const { container } = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await waitFor(() => expect(getBoardRankMock).toHaveBeenCalled());
    await screen.findAllByText('TopOne');
    // The slot settles once the failed lookup is no longer pending: no skeleton, and still no play prompt.
    await waitFor(() => expect(container.querySelector('[data-lb-viewer-skeleton]')).toBeNull());
    expect(container.querySelector('[data-lb-play-cta]')).toBeNull();
  });

  it('keeps the sign-in prompt for a guest even with an old game link', async () => {
    useAuthStore.setState({ status: 'anonymous', user: null });
    const first = render(<LeaderboardScreen />, { wrapper });
    expect(await screen.findByText('Get your own world rank')).toBeInTheDocument();
    expect(first.container.querySelector('[data-lb-play-cta]')).toBeNull();
    first.unmount();

    nav.search = 'game=tenable';
    const second = render(<LeaderboardScreen />, { wrapper });
    expect(await screen.findByText('Get your own world rank')).toBeInTheDocument();
    expect(second.container.querySelector('[data-lb-play-cta]')).toBeNull();
  });

  it('switches to the Tic Tac Toe table and remembers the choice', async () => {
    const user = userEvent.setup();
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await user.click(await screen.findByRole('radio', { name: 'Tic-Tac-Toe' }));
    await waitFor(() => expect(getBoardMock).toHaveBeenCalledWith('ticTacToe', { kind: 'global' }, 50, 0, undefined));
    await waitFor(() => expect(urls().at(-1)).toBe('/leaderboard?game=mini-football-grid'));
    expect(window.localStorage.getItem('quizball:leaderboard-game')).toBe('mini-football-grid');
  });

  it('opens the remembered game when the link names none, but a link wins', async () => {
    window.localStorage.setItem('quizball:leaderboard-game', 'auction');
    const first = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await waitFor(() => expect(getBoardMock).toHaveBeenCalledWith('auction', { kind: 'global' }, 50, 0, undefined));
    await waitFor(() => expect(urls().at(-1)).toBe('/leaderboard?game=auction'));
    expect(urls()).not.toContain('/leaderboard?game=match');
    first.unmount();

    vi.clearAllMocks();
  discovery.failed = false;
    nav.search = 'mode=ticTacToe';
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect(await screen.findByRole('radio', { name: 'Tic-Tac-Toe' })).toHaveAttribute('aria-checked', 'true');
    await waitFor(() => expect(getBoardMock).toHaveBeenCalledWith('ticTacToe', { kind: 'global' }, 50, 0, undefined));
    expect(getBoardMock).not.toHaveBeenCalledWith('auction', expect.anything(), 50, 0, undefined);
  });

  it('ignores a remembered game outside the three ranked games', async () => {
    window.localStorage.setItem('quizball:leaderboard-game', 'tenable');
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect(await screen.findByRole('radio', { name: 'Kick Off' })).toHaveAttribute('aria-checked', 'true');
    await waitFor(() => expect(getBoardMock).toHaveBeenCalledWith('ranked', { kind: 'global' }, 50, 0, undefined));
  });

  it('moves the choice with the arrow keys from a single tab stop, in the strip\'s order', async () => {
    const user = userEvent.setup();
    const { container } = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    const quizMatch = await screen.findByRole('radio', { name: 'Kick Off' });
    expect(screen.getAllByRole('radio').filter((radio) => radio.tabIndex === 0)).toEqual([quizMatch]);
    const order = stripOrder(container);
    quizMatch.focus();
    await user.keyboard('{ArrowRight}');
    const next = container.querySelector(`[data-lb-game="${order[order.indexOf('match') + 1]}"]`);
    expect(next).toHaveAttribute('aria-checked', 'true');
    expect(next).toHaveFocus();
    await user.keyboard('{End}');
    expect(container.querySelector(`[data-lb-game="${order.at(-1)}"]`)).toHaveAttribute('aria-checked', 'true');
  });

  it('puts the games where the player has a place first, best first, then the rest by popularity', async () => {
    const places: Record<string, number> = { ranked: 40, ticTacToe: 3 };
    getBoardRankMock.mockImplementation(async (mode: string, scope: { kind: string }) =>
      scope.kind === 'global' && places[mode] ? { ...row('me', 'Me', places[mode]), total: 900 } : null,
    );
    const { container } = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await screen.findByRole('radio', { name: 'Kick Off' });
    // Popularity without the Play page's numbers: its hot row's hand-made order, then the daily row's.
    expect(stripOrder(container)).toEqual(['mini-football-grid', 'match', 'auction']);
    expect(screen.getByRole('radio', { name: 'Kick Off' })).toHaveAttribute('aria-checked', 'true');
  });

  it('holds the strip back until the places are in, so it never reorders under the player', async () => {
    let answer: (value: unknown) => void = () => undefined;
    getBoardRankMock.mockImplementation((mode: string) => (mode === 'auction' ? new Promise((resolve) => { answer = resolve; }) : Promise.resolve(null)));
    const { container } = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await waitFor(() => expect(getBoardRankMock).toHaveBeenCalledWith('auction', { kind: 'global' }, undefined));
    expect(container.querySelector('[data-lb-game]')).toBeNull();
    expect(container.querySelector('[data-lb-games-skeleton]')).not.toBeNull();
    answer({ ...row('me', 'Me', 1), total: 50 });
    await screen.findByRole('radio', { name: 'Auction' });
    expect(stripOrder(container)[0]).toBe('auction');
  });

  it('orders a guest\'s strip by popularity alone, without rank lookups', async () => {
    useAuthStore.setState({ status: 'anonymous', user: null });
    const { container } = render(<LeaderboardScreen />, { wrapper });
    await screen.findByRole('radio', { name: 'Kick Off' });
    expect(stripOrder(container)).toEqual(['match', 'auction', 'mini-football-grid']);
    expect(getBoardRankMock).not.toHaveBeenCalled();
  });
});
