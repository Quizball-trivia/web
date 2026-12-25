import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '@/stores/auth.store';
import { useFootballGridStore } from '@/stores/footballGrid.store';
import type { FootballGridState } from '@/lib/realtime/socket.types';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams('source=friend_lobby'),
  usePathname: () => '/tic-tac-toe',
}));
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));
vi.mock('@/contexts/PlayerContext', () => ({ usePlayer: () => ({ player: { id: 'self', username: 'Self', avatar: 'a', avatarCustomization: null } }) }));
vi.mock('@/lib/realtime/realtime-principal', () => ({
  useRealtimePrincipal: () => ({ kind: 'member', userId: 'self' }),
  useEnsureGuestPrincipal: () => 'ready',
}));
vi.mock('../hooks/useFootballGridBoardPreload', () => ({ useFootballGridBoardPreload: () => ({ ready: true, progress: 1 }) }));
vi.mock('../hooks/useFootballGridAudio', () => ({ useFootballGridAudio: () => {} }));
vi.mock('../hooks/useFootballGridAnalytics', () => ({ useFootballGridAnalytics: () => {} }));
vi.mock('@/lib/realtime/socket-client', async (original) => ({
  ...(await original<object>()),
  getSocket: () => ({ connected: true, emit: vi.fn(), on: vi.fn(), off: vi.fn(), once: vi.fn() }),
}));

import { FootballGridFlowScreen } from '../FootballGridFlowScreen';

const open = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } })}><FootballGridFlowScreen /></QueryClientProvider>);
const criterion = (id: string) => ({ id, key: id, family: 'club' as const, labelEn: id, labelKa: id, assetKey: null, difficulty: 'normal' as const });
const player = (userId: string, seat: 1 | 2) => ({ userId, seat, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 30_000 });
let version = 0;
const show = (matchId: string, turnNumber: number, extra: Partial<FootballGridState> = {}) => act(() => {
  version += 1;
  const state = {
    matchId, status: 'active', phase: 'turn',
    board: { boardId: matchId, boardVersion: 1, checksum: matchId, rows: ['r1', 'r2', 'r3'].map(criterion), columns: ['c1', 'c2', 'c3'].map(criterion) },
    players: [player('self', 1), player('rival', 2)],
    openerUserId: 'self', currentPlayerUserId: turnNumber % 2 === 1 ? 'self' : 'rival', winnerUserId: null, turnNumber, stateVersion: version, claims: [],
    phaseDeadlineAt: null, turnDeadlineAt: new Date(Date.now() + 40_000).toISOString(), turnRemainingMs: 40_000,
    pausedAt: null, pausedFromPhase: null, reconnectDeadlineAt: null, completionReason: null, ...extra,
  } as unknown as FootballGridState;
  const series = { seriesId: 's1', format: 'bo3', gameIndex: Number(matchId.slice(-1)), targetWins: 2, wins: {}, draws: 0, winnerUserId: null, finished: false };
  useFootballGridStore.getState().setState({ matchId, state, series, serverNow: new Date().toISOString() } as never);
  // The store refuses a board it takes for an old one: then the screen would still show the first.
  expect(useFootballGridStore.getState().state?.matchId).toBe(matchId);
});
const square = () => document.querySelector<HTMLButtonElement>('[data-grid-anchor="cell-2"]')!;
const answerBox = () => document.querySelector<HTMLInputElement>('[data-grid-anchor="answer-input"]');

describe('the answer box in a Tic Tac Toe match', () => {
  beforeEach(() => { act(() => { useAuthStore.setState({ status: 'authenticated' }); useFootballGridStore.getState().clear(); }); version = 0; });

  it('stays closed on the next board until a square is tapped there', async () => {
    open();
    show('board-1', 1);
    fireEvent.click(square());
    expect(answerBox()).not.toBeNull();
    show('board-2', 1);
    await waitFor(() => expect(answerBox()).toBeNull());
    fireEvent.click(square());
    expect(answerBox()).not.toBeNull();
  });

  it('stays closed on the player\'s next turn after one that ended without a claim, and keeps what was typed for that square', async () => {
    open();
    show('board-1', 1);
    fireEvent.click(square());
    fireEvent.change(answerBox()!, { target: { value: 'half a na' } });
    show('board-1', 2);
    show('board-1', 3);
    await waitFor(() => expect(answerBox()).toBeNull());
    fireEvent.click(square());
    // The turn ran out on it: the name is still there, and only there.
    expect(answerBox()!.value).toBe('half a na');
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]);
    fireEvent.click(document.querySelector<HTMLButtonElement>('[data-grid-anchor="cell-5"]')!);
    await waitFor(() => expect(answerBox()?.value).toBe(''));
  });

  it('starts the next board with empty squares, whatever was typed on the last', async () => {
    open();
    show('board-1', 1);
    fireEvent.click(square());
    fireEvent.change(answerBox()!, { target: { value: 'half a na' } });
    show('board-2', 1);
    await waitFor(() => expect(answerBox()).toBeNull());
    fireEvent.click(square());
    expect(answerBox()!.value).toBe('');
  });

  it('stays open, with what was typed, while the same turn is paused and goes on', async () => {
    open();
    show('board-1', 1);
    fireEvent.click(square());
    fireEvent.change(answerBox()!, { target: { value: 'half a na' } });
    show('board-1', 1, { phase: 'paused', pausedFromPhase: 'turn', pausedAt: new Date().toISOString() });
    show('board-1', 1);
    // A closing box stays in the page, text and all, until it has slid away.
    await act(() => new Promise((done) => { setTimeout(done, 900); }));
    expect(answerBox()?.value).toBe('half a na');
  });

  it('does not repeat the last board\'s answer result on the next one', async () => {
    open();
    show('board-1', 1);
    act(() => useFootballGridStore.setState({ lastCommandResult: { matchId: 'board-1', commandId: 'c1', outcome: 'correct', stateVersion: 1, resolvedPlayerId: null, attemptId: null, duplicate: false } }));
    expect(screen.queryByText(/that square is yours|square claimed/i)).not.toBeNull();
    show('board-2', 1);
    await waitFor(() => expect(screen.queryByText(/that square is yours|square claimed/i)).toBeNull());
  });
});
