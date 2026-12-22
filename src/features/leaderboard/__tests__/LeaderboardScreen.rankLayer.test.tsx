import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/stores/auth.store';
import { LeaderboardScreen } from '../LeaderboardScreen';
import { forgetLeaderboardOrder } from '../useGameOrder';
import '../components/GameSelector';

const flags = vi.hoisted(() => ({ season3: true }));
vi.mock('@/lib/config', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/config')>()),
  get SEASON_3_ENABLED() { return flags.season3; },
  API_BASE_URL: 'https://api.test',
}));
vi.mock('@/lib/auth/supabase', () => ({ getSupabaseAccessToken: async () => null }));

const rankState = vi.hoisted(() => ({ games: [] as string[], fetchRankState: vi.fn() }));
vi.mock('@/features/online-kit/useRankState', () => ({ fetchRankState: rankState.fetchRankState, lastRankState: () => null }));

// Like Next: a URL written in place changes the browser's URL at once and reaches useSearchParams a moment later
// (`held` keeps them back, to test a pick made before the previous one is published). Setting `nav.search` is a
// navigation: the browser's URL and useSearchParams both move.
const nav = vi.hoisted(() => ({
  published: '',
  listeners: new Set<() => void>(),
  held: null as string[] | null,
  replace: vi.fn(),
  push: vi.fn(),
  get search() { return this.published; },
  set search(value: string) {
    this.published = value;
    window.History.prototype.replaceState.call(window.history, null, '', `/leaderboard${value ? `?${value}` : ''}`);
  },
  publish(value: string) { this.published = value; this.listeners.forEach((listener) => listener()); },
}));
vi.mock('next/navigation', async () => {
  const { useSyncExternalStore } = await import('react');
  const subscribe = (listener: () => void) => { nav.listeners.add(listener); return () => nav.listeners.delete(listener); };
  return {
    useRouter: () => ({ push: nav.push, replace: nav.replace }),
    usePathname: () => '/leaderboard',
    useSearchParams: () => new URLSearchParams(useSyncExternalStore(subscribe, () => nav.search)),
  };
});
const replaceState = vi.spyOn(window.history, 'replaceState');

const getBoardMock = vi.fn();
const getBoardRankMock = vi.fn();
const getStandingsMock = vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => ({ standings: [], viewer: null }));
vi.mock('@/lib/repositories/leaderboard.repo', () => ({
  getBoard: (...args: unknown[]) => getBoardMock(...args),
  getBoardRank: (...args: unknown[]) => getBoardRankMock(...args),
  getStandings: (...args: unknown[]) => getStandingsMock(...args),
  getLeaderboardSeasons: vi.fn(async () => ({
    data: { seasons: [{ id: 'season-2', seasonNumber: 2, startedAt: '2026-06-01', endedAt: '2026-11-01' }], currentSeasonNumber: 3 },
    error: null,
  })),
}));

const row = (userId: string, username: string, rank: number) => ({
  userId, rank, username, avatarUrl: null, avatarCustomization: null, rp: 2000 - rank, tier: 'Captain', country: 'GE', trend: 'same' as const, trendValue: 0,
});

const fetchMock = vi.fn<(url: string) => Promise<Response>>();
const layerUrls = () => fetchMock.mock.calls.map(([url]) => String(url)).filter((url) => url.includes('/api/v1/rank/games/'));
const boardModes = () => getBoardMock.mock.calls.map(([mode]) => mode);

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  vi.clearAllMocks();
  forgetLeaderboardOrder();
  flags.season3 = true;
  nav.search = '';
  window.localStorage.clear();
  rankState.games = [];
  rankState.fetchRankState.mockImplementation(async () => ({ season: { number: 3 }, games: rankState.games, placementGames: 3 }));
  getBoardMock.mockResolvedValue([row('p1', 'LegacyOne', 1), row('p2', 'LegacyTwo', 2), row('p3', 'LegacyThree', 3)]);
  getBoardRankMock.mockResolvedValue(null);
  fetchMock.mockImplementation((url) => {
    const body = String(url).includes('/board/me') ? null : { entries: [row('z1', 'LayerOne', 1), row('z2', 'LayerTwo', 2), row('z3', 'LayerThree', 3)], bands: [], season: 3 };
    return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }));
  });
  vi.stubGlobal('fetch', fetchMock);
  nav.held = null;
  replaceState.mockImplementation((data, unused, url) => {
    window.History.prototype.replaceState.call(window.history, data, unused, url);
    const value = String(url).split('?')[1] ?? '';
    if (nav.held) nav.held.push(value);
    else setTimeout(() => act(() => nav.publish(value)), 0);
  });
  useAuthStore.setState({ status: 'authenticated', user: { id: 'me', country: 'GE', favorite_club: null } as never });
});
afterEach(() => vi.unstubAllGlobals());

describe('LeaderboardScreen: Kick Off / Tic Tac Toe on the rank layer', () => {
  it('zone_match listed: Kick Off shows the rank-layer table instead of the legacy one, and no legacy standings', async () => {
    rankState.games = ['tenable', 'zone_match'];
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect((await screen.findAllByText('LayerOne')).length).toBeGreaterThan(0);
    expect(layerUrls()).toContain('https://api.test/api/v1/rank/games/zone_match/board?scope=global&limit=50&offset=0');
    expect(layerUrls()).toContain('https://api.test/api/v1/rank/games/zone_match/board/me?scope=global');
    expect(boardModes()).not.toContain('ranked');
    expect(screen.queryByText('LegacyOne')).not.toBeInTheDocument();
    expect(getStandingsMock).not.toHaveBeenCalled();
  });

  it('zone_match not listed: today\'s legacy Kick Off table', async () => {
    rankState.games = ['tenable', 'football_grid'];
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect((await screen.findAllByText('LegacyOne')).length).toBeGreaterThan(0);
    expect(getBoardMock).toHaveBeenCalledWith('ranked', { kind: 'global' }, 50, 0, undefined);
    expect(layerUrls().filter((url) => url.includes('zone_match'))).toEqual([]);
  });

  it('holds the Kick Off table until the rank state is known, so the legacy rows never flash first', async () => {
    rankState.games = ['zone_match'];
    let answer: (value: unknown) => void = () => {};
    const pending = new Promise((resolve) => { answer = resolve; });
    rankState.fetchRankState.mockImplementation(() => pending);
    const { container } = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await waitFor(() => expect(rankState.fetchRankState).toHaveBeenCalled());
    expect(container.querySelectorAll('[data-lb-skeleton-row]').length).toBeGreaterThan(0);
    expect(boardModes()).not.toContain('ranked');
    answer({ season: { number: 3 }, games: ['zone_match'], placementGames: 3 });
    expect((await screen.findAllByText('LayerOne')).length).toBeGreaterThan(0);
    expect(boardModes()).not.toContain('ranked');
  });

  it('football_grid listed: Tic Tac Toe reads the rank-layer table in RP, not the TP board', async () => {
    rankState.games = ['football_grid'];
    nav.search = 'game=mini-football-grid';
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect((await screen.findAllByText('LayerOne')).length).toBeGreaterThan(0);
    expect(layerUrls()).toContain('https://api.test/api/v1/rank/games/football_grid/board?scope=global&limit=50&offset=0');
    expect(boardModes()).not.toContain('ticTacToe');
    expect(screen.queryAllByText(/\bTP\b/)).toHaveLength(0);
  });

  it('a finished Kick Off season stays the legacy archive while zone_match is listed', async () => {
    rankState.games = ['zone_match'];
    const user = userEvent.setup();
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect((await screen.findAllByText('LayerOne')).length).toBeGreaterThan(0);
    await user.click(await screen.findByRole('button', { name: 'Select season' }));
    await user.click(await screen.findByRole('option', { name: /Season 2/ }));
    await waitFor(() => expect(getBoardMock).toHaveBeenCalledWith('ranked', { kind: 'global' }, 50, 0, 'season-2'));
    expect((await screen.findAllByText('LegacyOne')).length).toBeGreaterThan(0);
  });

  it('Season 3 flag off: today\'s leaderboard, the rank state never asked', async () => {
    flags.season3 = false;
    rankState.games = ['zone_match', 'football_grid'];
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect((await screen.findAllByText('LegacyOne')).length).toBeGreaterThan(0);
    expect(getBoardMock).toHaveBeenCalledWith('ranked', { kind: 'global' }, 50, 0, undefined);
    expect(rankState.fetchRankState).not.toHaveBeenCalled();
    expect(layerUrls()).toEqual([]);
  });

  it('a country board on the rank layer offers no Nations standings (the layer has none); the legacy board still does', async () => {
    rankState.games = ['zone_match'];
    nav.search = 'game=match&board=country&country=GE';
    const first = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect((await screen.findAllByText('LayerOne')).length).toBeGreaterThan(0);
    expect(layerUrls()).toContain('https://api.test/api/v1/rank/games/zone_match/board?scope=country&country=GE&limit=50&offset=0');
    expect(screen.queryByRole('tab', { name: 'Nations' })).not.toBeInTheDocument();
    first.unmount();

    rankState.games = [];
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect(await screen.findByRole('tab', { name: 'Nations' })).toBeInTheDocument();
  });

  it('a view=standings link on a replaced board opens the players view and drops view=standings from the URL', async () => {
    rankState.games = ['football_grid'];
    nav.search = 'game=mini-football-grid&board=country&country=GE&view=standings';
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect((await screen.findAllByText('LayerOne')).length).toBeGreaterThan(0);
    expect(layerUrls()).toContain('https://api.test/api/v1/rank/games/football_grid/board?scope=country&country=GE&limit=50&offset=0');
    expect(getStandingsMock).not.toHaveBeenCalled();
    await waitFor(() => expect(String(replaceState.mock.calls.at(-1)?.[2])).toBe('/leaderboard?game=mini-football-grid&board=country&country=GE'));
  });

  it('the game strip orders Kick Off by its place on the table shown: the rank layer\'s once listed', async () => {
    rankState.games = ['zone_match'];
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await waitFor(() => expect(layerUrls()).toContain('https://api.test/api/v1/rank/games/zone_match/board/me?scope=global'));
    expect(getBoardRankMock.mock.calls.map(([mode]) => mode)).not.toContain('ranked');
    expect(getBoardRankMock.mock.calls.map(([mode]) => mode)).toContain('ticTacToe');
  });

  it('a view=standings link to the same mounted rank-layer board: the players view, and the link rewritten', async () => {
    rankState.games = ['zone_match'];
    nav.search = 'game=match&board=country&country=GE';
    const { rerender } = render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    expect((await screen.findAllByText('LayerOne')).length).toBeGreaterThan(0);
    replaceState.mockClear();
    nav.search = 'game=match&board=country&country=GE&view=standings';
    rerender(<LeaderboardScreen currentPlayerId="me" />);
    await waitFor(() => expect(String(replaceState.mock.calls.at(-1)?.[2])).toBe('/leaderboard?game=match&board=country&country=GE'));
    expect(screen.getAllByText('LayerOne').length).toBeGreaterThan(0);
    expect(getStandingsMock).not.toHaveBeenCalled();
  });

  it('from legacy Tic Tac Toe country standings, picking Kick Off on the rank layer lands on its players view, with no loop', async () => {
    rankState.games = ['zone_match'];
    nav.search = 'game=mini-football-grid&board=country&country=GE&view=standings';
    const user = userEvent.setup();
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await waitFor(() => expect(getStandingsMock).toHaveBeenCalledWith('ticTacToe', 'country'));
    expect(screen.getByRole('tab', { name: 'Nations' })).toHaveAttribute('aria-selected', 'true');
    replaceState.mockClear();

    await user.click(await screen.findByRole('radio', { name: 'Kick Off' }));
    expect((await screen.findAllByText('LayerOne')).length).toBeGreaterThan(0);
    await waitFor(() => expect(nav.search).toBe('game=match&board=country&country=GE'));
    expect(screen.getByRole('radio', { name: 'Kick Off' })).toHaveAttribute('aria-checked', 'true');
    expect(layerUrls()).toContain('https://api.test/api/v1/rank/games/zone_match/board?scope=country&country=GE&limit=50&offset=0');
    // One write for the click, and the URL is never sent back to the old board.
    await new Promise((r) => setTimeout(r, 50));
    expect(replaceState.mock.calls.map((call) => String(call[2]))).toEqual(['/leaderboard?game=match&board=country&country=GE']);
  });

  it('picking Kick Off, then Tic Tac Toe again before the first URL is published: Tic Tac Toe stays, the URL too', async () => {
    rankState.games = ['zone_match'];
    nav.search = 'game=mini-football-grid';
    const user = userEvent.setup();
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await waitFor(() => expect(getBoardMock).toHaveBeenCalledWith('ticTacToe', { kind: 'global' }, 50, 0, undefined));
    replaceState.mockClear();

    nav.held = [];
    await user.click(await screen.findByRole('radio', { name: 'Kick Off' }));
    await user.click(screen.getByRole('radio', { name: 'Tic-Tac-Toe' }));
    expect(window.location.search).toBe('?game=mini-football-grid');
    expect(replaceState.mock.calls.map((call) => String(call[2]))).toEqual(['/leaderboard?game=match', '/leaderboard?game=mini-football-grid']);

    // Next now hands back both writes, the superseded one first.
    const held = nav.held;
    nav.held = null;
    for (const value of held) act(() => nav.publish(value));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByRole('radio', { name: 'Tic-Tac-Toe' })).toHaveAttribute('aria-checked', 'true');
    expect(window.location.search).toBe('?game=mini-football-grid');
    expect(nav.search).toBe('game=mini-football-grid');
    // No further writes: no loop.
    expect(replaceState).toHaveBeenCalledTimes(2);
  });

  it('an outside navigation after the echoes still moves the screen', async () => {
    rankState.games = ['zone_match'];
    nav.search = 'game=mini-football-grid';
    const user = userEvent.setup();
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await user.click(await screen.findByRole('radio', { name: 'Kick Off' }));
    await waitFor(() => expect(nav.search).toBe('game=match'));
    act(() => { nav.search = 'game=auction'; nav.publish('game=auction'); });
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Auction' })).toHaveAttribute('aria-checked', 'true'));
  });

  const TTT = 'Tic-Tac-Toe';
  const checked = (name: string) => expect(screen.getByRole('radio', { name })).toHaveAttribute('aria-checked', 'true');
  /** Back/forward: the browser's URL moves, the event fires, and Next hands the search over afterwards. */
  const popTo = async (value: string, publish = true) => {
    await act(async () => {
      window.History.prototype.replaceState.call(window.history, null, '', `/leaderboard${value ? `?${value}` : ''}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
      if (publish) nav.publish(value);
    });
  };

  it('Tic Tac Toe, Kick Off, Tic Tac Toe with only the last write published: a later outside link to Kick Off still moves the screen', async () => {
    rankState.games = ['zone_match'];
    nav.search = 'game=mini-football-grid';
    const user = userEvent.setup();
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await waitFor(() => expect(getBoardMock).toHaveBeenCalledWith('ticTacToe', { kind: 'global' }, 50, 0, undefined));
    nav.held = [];
    await user.click(await screen.findByRole('radio', { name: 'Kick Off' }));
    await user.click(screen.getByRole('radio', { name: TTT }));
    // Next coalesces: only the final search is handed over.
    const last = nav.held.at(-1)!;
    nav.held = null;
    act(() => nav.publish(last));
    checked(TTT);
    act(() => { nav.search = 'game=match'; nav.publish('game=match'); });
    await waitFor(() => checked('Kick Off'));
    expect(window.location.search).toBe('?game=match');
  });

  it('back/forward moves the screen, also back to the search Next last handed over', async () => {
    rankState.games = ['zone_match'];
    nav.search = 'game=mini-football-grid';
    const user = userEvent.setup();
    render(<LeaderboardScreen currentPlayerId="me" />, { wrapper });
    await user.click(await screen.findByRole('radio', { name: 'Kick Off' }));
    await waitFor(() => expect(nav.search).toBe('game=match'));
    // Back after a published pick.
    await popTo('game=mini-football-grid');
    await waitFor(() => checked(TTT));

    // A pick Next has not published yet, then back to the search it still holds (no new search arrives at all).
    nav.held = [];
    await user.click(screen.getByRole('radio', { name: 'Kick Off' }));
    expect(window.location.search).toBe('?game=match');
    nav.held = null;
    await popTo('game=mini-football-grid', false);
    await waitFor(() => checked(TTT));
    await new Promise((r) => setTimeout(r, 50));
    checked(TTT);
    expect(window.location.search).toBe('?game=mini-football-grid');
  });
});
