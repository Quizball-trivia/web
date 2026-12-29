import { act, fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';

import { ReportFoot } from '@/features/report';
import { GameStageRouter } from '../GameStageRouter';

// GameStageRouter's child hooks use TanStack Query, so renders need a QueryClientProvider.
function render(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = rtlRender(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
  return {
    ...view,
    rerender: (nextUi: ReactElement) =>
      view.rerender(<QueryClientProvider client={queryClient}>{nextUi}</QueryClientProvider>),
  };
}

const router = {
  push: vi.fn(),
  replace: vi.fn(),
};

const socket = {
  connected: true,
  id: 'socket-1',
  on: vi.fn(),
  off: vi.fn(),
  emit: vi.fn(),
};

type RealtimeResultsScreenMockProps = {
  finalWinnerId?: string | null;
  onMainMenu?: () => void;
  onPlayAgain?: () => void | Promise<void>;
};

const realtimeResultsRenderProps = vi.hoisted(() => [] as RealtimeResultsScreenMockProps[]);
const analyticsMocks = vi.hoisted(() => ({
  trackResultsMainMenuClicked: vi.fn(),
  trackExitToPlayStarted: vi.fn(),
  markExitToPlayPending: vi.fn(),
  markRankedQueueIntent: vi.fn(),
  trackRankedPlayAgainClicked: vi.fn(),
}));
const toastMocks = vi.hoisted(() => ({
  error: vi.fn(),
  info: vi.fn(),
}));

function createInitialGameSessionState() {
  return {
    stage: 'showdown',
    config: { mode: 'ranked', matchType: 'friendly', categoryName: 'Football', categoryIcon: '⚽' },
    questions: [],
    startSession: vi.fn(),
    setStage: vi.fn(),
    reset: vi.fn(),
  };
}

function createInitialRealtimeMatchState() {
  return {
    lobby: null,
    draft: null,
    match: {
      matchId: 'match-1',
      variant: 'friendly_party_quiz',
      opponent: { id: 'opp-1', username: 'Opponent', avatarUrl: null, rp: 1200 },
      participants: [
        { userId: 'self-1', username: 'Player One', avatarUrl: null, seat: 1 },
        { userId: 'opp-1', username: 'Opponent', avatarUrl: null, seat: 2 },
      ],
    },
    error: null,
    cancelledMatch: null as { matchId: string } | null,
    sessionState: { state: 'READY' },
    selfUserId: 'self-1',
    exitCompletedMatchToLobby: vi.fn(),
    reset: vi.fn(),
    suppressAutoRejoin: vi.fn(),
  };
}

function createInitialRankedMatchmakingState() {
  return {
    rankedSearching: false,
    rankedSearchDurationMs: 0,
    rankedSearchStartedAt: null,
    rankedFoundOpponent: null,
    rankedCancelRequestedAt: null,
    rankedQueueLeftAt: null,
    rankedQueueLeftSeq: 0,
    rankedQueueLeftSource: null,
    markRankedSearchRequested: vi.fn(),
    markRankedCancelRequested: vi.fn(),
    clearRankedMatchmaking: vi.fn(),
  };
}

const gameSessionState = createInitialGameSessionState();

const realtimeMatchState = createInitialRealtimeMatchState();

const rankedMatchmakingState = createInitialRankedMatchmakingState();

const playerState = {
  player: {
    id: 'self-1',
    username: 'Player One',
    avatar: 'avatar-1',
    avatarCustomization: { base: 'avatar-1' },
    rankPoints: 1000,
    level: 7,
  },
};

const authState = {
  status: 'authenticated',
  user: {
    id: 'self-1',
    avatar_url: null,
    progression: null,
    country: 'US',
    favorite_club: 'Chelsea',
  },
};

const rankedProfileData = {
  rp: 1000,
  placementStatus: 'placed',
};

vi.mock('next/navigation', () => ({
  useRouter: () => router,
}));

const kickOff = vi.hoisted(() => ({ on: false }));
vi.mock('@/lib/config', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/config')>();
  return new Proxy(real, { get: (t, k) => (k === 'RANKED_V2_ENABLED' || k === 'ZONE_BOT_ENABLED' ? kickOff.on : Reflect.get(t, k)) });
});

vi.mock('@/stores/gameSession.store', () => ({
  useGameSessionStore: (selector: (state: typeof gameSessionState) => unknown) => selector(gameSessionState),
}));

vi.mock('@/contexts/PlayerContext', () => ({
  usePlayer: () => playerState,
}));

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (selector: (state: typeof authState) => unknown) => selector(authState),
}));

vi.mock('@/stores/realtimeMatch.store', () => ({
  useRealtimeMatchStore: Object.assign(
    (selector: (state: typeof realtimeMatchState) => unknown) => selector(realtimeMatchState),
    { getState: () => realtimeMatchState },
  ),
}));

vi.mock('@/stores/rankedMatchmaking.store', () => ({
  useRankedMatchmakingStore: Object.assign(
    (selector: (state: typeof rankedMatchmakingState) => unknown) => selector(rankedMatchmakingState),
    { getState: () => rankedMatchmakingState },
  ),
}));

vi.mock('@/lib/realtime/useRealtimeConnection', () => ({
  useRealtimeConnection: () => socket,
  useRealtimeMatchSocket: () => socket,
}));

vi.mock('@/lib/realtime/socket-client', () => ({
  getSocket: () => socket,
}));

const transitionMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/match/useGameStageTransitions', () => ({
  useGameStageTransitions: transitionMock,
}));

vi.mock('@/lib/analytics/game-events', () => analyticsMocks);

vi.mock('sonner', () => ({
  toast: toastMocks,
}));

vi.mock('@/lib/queries/ranked.queries', () => ({
  useRankedProfile: () => ({ data: rankedProfileData }),
}));

vi.mock('@/lib/avatars', () => ({
  resolveAvatarUrl: (value: string | null | undefined) => value ?? 'avatar-fallback',
}));

vi.mock('@/components/match/MatchmakingMapScreen', () => ({
  MatchmakingMapScreen: (props: { onCancel: () => void; notice?: { message: string } | null }) => (
    <div>
      <div>Matchmaking Map</div>
      {props.notice ? <div role="status">{props.notice.message}</div> : null}
      <button type="button" onClick={props.onCancel}>Cancel Matchmaking</button>
    </div>
  ),
}));

vi.mock('@/components/ShowdownScreen', () => ({
  ShowdownScreen: (props: { matchType: string }) => <div>Showdown {props.matchType}</div>,
}));

vi.mock('@/features/play/RankedCategoryBlockingScreen', () => ({
  RankedCategoryBlockingScreen: () => <div>Ranked Category Blocking</div>,
}));

vi.mock('@/features/game/RealtimeResultsScreen', () => ({
  RealtimeResultsScreen: (props: RealtimeResultsScreenMockProps) => {
    realtimeResultsRenderProps.push(props);
    return (
      <div>
        <div>Realtime Results {String(props.finalWinnerId)}</div>
        <button type="button" onClick={props.onMainMenu}>Main Menu</button>
      </div>
    );
  },
}));

vi.mock('@/features/game/CancelledMatchScreen', () => ({
  CancelledMatchScreen: (props: { onPlayAgain: () => void; onReturnToPlay: () => void }) => (
    <div>
      <div>Match Cancelled</div>
      <button type="button" onClick={props.onPlayAgain}>Play Again</button>
      <button type="button" onClick={props.onReturnToPlay}>Return to Play</button>
    </div>
  ),
}));

vi.mock('@/features/possession/RealtimePossessionMatchScreen', () => ({
  RealtimePossessionMatchScreen: (props: { onForfeit: () => void }) => (
    <div>
      <div>Realtime Possession Match</div>
      <button type="button" onClick={props.onForfeit}>Forfeit Match</button>
    </div>
  ),
}));

vi.mock('@/features/party/RealtimePartyQuizScreen', () => ({
  RealtimePartyQuizScreen: () => <div>Realtime Party Quiz</div>,
}));

vi.mock('@/features/party/PartyQuizResultsScreen', () => ({
  PartyQuizResultsScreen: (props: { onMainMenu: () => void }) => (
    <div>
      <div>Party Quiz Results</div>
      <ReportFoot />
      <button type="button" onClick={props.onMainMenu}>Party Main Menu</button>
    </div>
  ),
}));

vi.mock('@/components/shared/LoadingScreen', () => ({
  LoadingScreen: () => <div>Loading Screen</div>,
}));

vi.mock('@/features/training/TrainingMatchScreen', () => ({
  TrainingMatchScreen: () => <div>Training Match</div>,
}));

describe('GameStageRouter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    kickOff.on = false;
    realtimeResultsRenderProps.length = 0;
    Object.assign(gameSessionState, createInitialGameSessionState());
    Object.assign(realtimeMatchState, createInitialRealtimeMatchState());
    Object.assign(rankedMatchmakingState, createInitialRankedMatchmakingState());
  });

  it('renders the party quiz screen for party matches during playing', () => {
    gameSessionState.stage = 'playing';
    realtimeMatchState.match = {
      ...realtimeMatchState.match,
      variant: 'friendly_party_quiz',
    };

    render(<GameStageRouter />);

    expect(screen.getByText('Realtime Party Quiz')).toBeInTheDocument();
  });

  it('ends a party quiz with the report flag, for the questions that were asked', () => {
    gameSessionState.stage = 'finalResults';
    realtimeMatchState.match = {
      ...realtimeMatchState.match,
      variant: 'friendly_party_quiz',
      finalResults: {
        matchId: 'match-1', winnerId: null, players: {}, totalQuestions: 5, durationMs: 1, resultVersion: 1,
        questionResults: { 'self-1': ['correct', null, null, null, null], 'opp-1': [null, 'wrong', null, null, null] },
      },
    } as never;

    render(<GameStageRouter />);

    expect(screen.getByText('Party Quiz Results')).toBeInTheDocument();
    const flag = document.querySelector('[data-report-flag="party-quiz"]')!;
    fireEvent.click(flag);
    const rounds = [...document.querySelectorAll('[data-report-sheet] [aria-pressed]')].map((button) => button.textContent);
    expect(rounds).toEqual(['1', '2']);
  });

  it('shows the cancelled terminal screen and requeues ranked Play Again with clean state', async () => {
    gameSessionState.stage = 'playing';
    gameSessionState.config = {
      mode: 'ranked',
      matchType: 'ranked',
      categoryName: 'Football',
      categoryIcon: '⚽',
    };
    realtimeMatchState.match = null as never;
    realtimeMatchState.cancelledMatch = { matchId: 'match-abandoned' };

    render(<GameStageRouter />);
    fireEvent.click(screen.getByRole('button', { name: 'Play Again' }));

    expect(screen.getByText('Match Cancelled')).toBeInTheDocument();
    await waitFor(() => expect(analyticsMocks.markRankedQueueIntent).toHaveBeenCalledWith('play_again'));
    expect(realtimeMatchState.reset).toHaveBeenCalledTimes(1);
    expect(rankedMatchmakingState.clearRankedMatchmaking).toHaveBeenCalledTimes(1);
    expect(gameSessionState.setStage).toHaveBeenCalledWith('matchmaking');
  });

  it('returns a reloaded dead match stage to play when the server session is idle', async () => {
    gameSessionState.stage = 'playing';
    realtimeMatchState.match = null as never;
    realtimeMatchState.sessionState = {
      state: 'IDLE',
      activeMatchId: null,
      waitingLobbyId: null,
      queueSearchId: null,
      openLobbyIds: [],
      resolvedAt: '2026-07-10T00:00:00.000Z',
    } as never;

    render(<GameStageRouter />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/play'));
    expect(realtimeMatchState.reset).toHaveBeenCalledTimes(1);
    expect(rankedMatchmakingState.clearRankedMatchmaking).toHaveBeenCalledTimes(1);
    expect(gameSessionState.reset).toHaveBeenCalledTimes(1);
  });

  it('ranked matchmaking cancel marks the search cancelled before emitting leave', () => {
    gameSessionState.stage = 'matchmaking';
    gameSessionState.config = {
      mode: 'ranked',
      matchType: 'ranked',
      categoryName: 'Football',
      categoryIcon: '⚽',
    };
    realtimeMatchState.match = {
      ...realtimeMatchState.match,
      matchId: '',
    };

    render(<GameStageRouter />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel Matchmaking' }));

    expect(rankedMatchmakingState.markRankedCancelRequested).toHaveBeenCalledTimes(1);
    expect(socket.emit).toHaveBeenCalledWith('ranked:queue_leave');
    expect(socket.emit).toHaveBeenCalledWith('lobby:leave');
    expect(router.push).toHaveBeenCalledWith('/play');
  });

  it('recovers a live ranked draft immediately when ranked:queue_left lands', async () => {
    gameSessionState.stage = 'categoryBlocking';
    gameSessionState.config = {
      mode: 'ranked',
      matchType: 'ranked',
      categoryName: 'Football',
      categoryIcon: '⚽',
    };
    realtimeMatchState.match = null as never;
    realtimeMatchState.lobby = {
      lobbyId: 'lobby-1',
      mode: 'ranked',
      status: 'active',
      inviteCode: null,
      displayName: 'Ranked',
      isPublic: false,
      hostUserId: 'self-1',
      settings: { gameMode: 'ranked_sim' },
      members: [],
    } as never;
    realtimeMatchState.draft = {
      lobbyId: 'lobby-1',
      categories: [],
      bans: {},
      turnUserId: null,
      halfOneCategoryId: 'category-1',
    } as never;
    realtimeMatchState.sessionState = {
      state: 'IN_ACTIVE_MATCH',
      activeMatchId: 'pending-match-1',
      waitingLobbyId: 'lobby-1',
      queueSearchId: null,
      openLobbyIds: ['lobby-1'],
      resolvedAt: '2026-07-07T00:00:00.000Z',
    } as never;

    const { rerender } = render(<GameStageRouter />);

    const rankedMutableState = rankedMatchmakingState as {
      rankedQueueLeftAt: number | null;
      rankedQueueLeftSeq: number;
      rankedQueueLeftSource: 'server_event' | 'socket_error' | null;
    };
    rankedMutableState.rankedQueueLeftAt = Date.now();
    rankedMutableState.rankedQueueLeftSeq += 1;
    rankedMutableState.rankedQueueLeftSource = 'server_event';
    rerender(<GameStageRouter />);

    await waitFor(() => {
      expect(gameSessionState.setStage).toHaveBeenCalledWith('matchmaking');
    });
    expect(analyticsMocks.markRankedQueueIntent).toHaveBeenCalledWith('recovery');
    expect(toastMocks.info).toHaveBeenCalledWith("Opponent didn't show up");
  });

  it('returns to /play when ranked boot preparation exceeds the client timeout', async () => {
    vi.useFakeTimers();
    try {
      gameSessionState.stage = 'categoryBlocking';
      gameSessionState.config = {
        mode: 'ranked',
        matchType: 'ranked',
        categoryName: 'Football',
        categoryIcon: '⚽',
      };
      realtimeMatchState.match = null as never;
      realtimeMatchState.lobby = null;
      realtimeMatchState.draft = null;
      realtimeMatchState.sessionState = {
        state: 'IN_ACTIVE_MATCH',
        activeMatchId: 'pending-match-1',
        waitingLobbyId: null,
        queueSearchId: null,
        openLobbyIds: [],
        resolvedAt: '2026-07-07T00:00:00.000Z',
      } as never;

      render(<GameStageRouter />);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(90_000);
      });

      expect(toastMocks.info).toHaveBeenCalledWith("Opponent didn't show up");
      expect(router.push).toHaveBeenCalledWith('/play');
      expect(analyticsMocks.markRankedQueueIntent).not.toHaveBeenCalledWith('recovery');
      expect(gameSessionState.setStage).not.toHaveBeenCalledWith('matchmaking');
    } finally {
      vi.useRealTimers();
    }
  });

  it('forfeit emits match:forfeit and moves the forfeiting player to the settling/results stage without navigating away', () => {
    gameSessionState.stage = 'playing';
    realtimeMatchState.match = {
      ...realtimeMatchState.match,
      matchId: 'match-forfeit-1',
      variant: 'friendly_possession',
    };

    render(<GameStageRouter />);

    fireEvent.click(screen.getByRole('button', { name: 'Forfeit Match' }));

    // The forfeit is reported and the trailing rejoin offer is suppressed.
    expect(socket.emit).toHaveBeenCalledWith('match:forfeit', { matchId: 'match-forfeit-1' });
    expect(realtimeMatchState.suppressAutoRejoin).toHaveBeenCalledWith('match-forfeit-1');

    // The forfeiter stays on the game route and is dropped into the
    // finalResults stage (the "match settling" loading screen), where the
    // authoritative match:final_results then renders the real results — rather
    // than being reset and bounced to /play/home where the result only showed
    // up later as a clickable badge.
    expect(gameSessionState.setStage).toHaveBeenCalledWith('finalResults');
    expect(realtimeMatchState.reset).not.toHaveBeenCalled();
    expect(gameSessionState.reset).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalledWith('/');
  });

  it('retries match:forfeit while final results are missing after a forfeit, then stops at 3 attempts', () => {
    vi.useFakeTimers();
    try {
      gameSessionState.stage = 'playing';
      realtimeMatchState.match = {
        ...realtimeMatchState.match,
        matchId: 'match-forfeit-2',
        variant: 'friendly_possession',
      };

      const { rerender } = render(<GameStageRouter />);
      fireEvent.click(screen.getByRole('button', { name: 'Forfeit Match' }));
      socket.emit.mockClear();

      gameSessionState.stage = 'finalResults';
      rerender(<GameStageRouter />);

      act(() => {
        vi.advanceTimersByTime(5_000);
      });
      expect(socket.emit).not.toHaveBeenCalledWith('match:forfeit', { matchId: 'match-forfeit-2' });

      act(() => {
        vi.advanceTimersByTime(30_000);
      });
      const retryEmits = socket.emit.mock.calls.filter(
        ([event, payload]) =>
          event === 'match:forfeit' && (payload as { matchId?: string }).matchId === 'match-forfeit-2',
      );
      expect(retryEmits).toHaveLength(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('never retries match:forfeit when finalResults is entered without a forfeit (normal match end)', () => {
    vi.useFakeTimers();
    try {
      gameSessionState.stage = 'finalResults';
      realtimeMatchState.match = {
        ...realtimeMatchState.match,
        matchId: 'match-normal-end',
        variant: 'friendly_possession',
      };

      render(<GameStageRouter />);
      act(() => {
        vi.advanceTimersByTime(30_000);
      });
      expect(socket.emit).not.toHaveBeenCalledWith(
        'match:forfeit',
        expect.objectContaining({ matchId: 'match-normal-end' }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows loading instead of possession final results until authoritative final payload arrives', () => {
    gameSessionState.stage = 'finalResults';
    realtimeMatchState.match = {
      ...realtimeMatchState.match,
      variant: 'friendly_possession',
      possessionState: {
        phase: 'COMPLETED',
        goals: { seat1: 1, seat2: 1 },
      },
      finalResults: null,
    } as typeof realtimeMatchState.match & {
      possessionState: { phase: string; goals: { seat1: number; seat2: number } };
      finalResults: null;
    };

    render(<GameStageRouter />);

    expect(screen.getByText('Loading Screen')).toBeInTheDocument();
    expect(screen.queryByText(/Realtime Results/)).not.toBeInTheDocument();
  });

  it('tracks results main-menu exits and marks the /play landing pending', () => {
    gameSessionState.stage = 'finalResults';
    gameSessionState.config = {
      mode: 'ranked',
      matchType: 'ranked',
      categoryName: 'Football',
      categoryIcon: '⚽',
    };
    realtimeMatchState.match = {
      ...realtimeMatchState.match,
      mode: 'ranked',
      variant: 'ranked_sim',
      finalResults: {
        matchId: 'match-results-1',
        resultVersion: 42,
        winnerId: 'self-1',
        winnerDecisionMethod: 'goals',
        players: {
          'self-1': { userId: 'self-1', goals: 2, correctAnswers: 9 },
          'opp-1': { userId: 'opp-1', goals: 1, correctAnswers: 7 },
        },
        unlockedAchievements: {},
        rankedOutcome: null,
      },
    } as unknown as typeof realtimeMatchState.match & {
      mode: 'ranked';
      finalResults: unknown;
    };

    render(<GameStageRouter />);

    fireEvent.click(screen.getByRole('button', { name: 'Main Menu' }));

    const expectedAnalytics = expect.objectContaining({
      source: 'results_main_menu',
      matchId: 'match-results-1',
      matchType: 'ranked',
      mode: 'ranked',
      variant: 'ranked_sim',
      resultVersion: 42,
      hadFinalResults: true,
      finalResultsAckSent: true,
      stage: 'finalResults',
    });
    expect(analyticsMocks.trackResultsMainMenuClicked).toHaveBeenCalledWith(expectedAnalytics);
    expect(analyticsMocks.trackExitToPlayStarted).toHaveBeenCalledWith(expectedAnalytics);
    expect(analyticsMocks.markExitToPlayPending).toHaveBeenCalledWith(expectedAnalytics);
    expect(socket.emit).toHaveBeenCalledWith('match:final_results_ack', {
      matchId: 'match-results-1',
      resultVersion: 42,
    });
    expect(realtimeMatchState.reset).toHaveBeenCalled();
    expect(rankedMatchmakingState.clearRankedMatchmaking).toHaveBeenCalled();
    expect(gameSessionState.reset).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith('/play');
  });

  it('rebuilds a ranked session for Play Again when a reload cleared the config', async () => {
    gameSessionState.stage = 'idle';
    gameSessionState.config = null as never;
    realtimeMatchState.match = {
      ...realtimeMatchState.match,
      mode: 'ranked',
      variant: 'ranked_sim',
      finalResults: {
        matchId: 'match-1',
        winnerId: 'opp-1',
        winnerDecisionMethod: 'forfeit',
        players: {
          'self-1': { totalPoints: 0, goals: 0, correctAnswers: 0 },
          'opp-1': { totalPoints: 100, goals: 1, correctAnswers: 1 },
        },
        unlockedAchievements: {},
        rankedOutcome: null,
      },
    } as typeof realtimeMatchState.match & {
      mode: 'ranked';
      finalResults: unknown;
    };

    render(<GameStageRouter />);

    expect(screen.getByText('Realtime Results opp-1')).toBeInTheDocument();
    await act(async () => { await realtimeResultsRenderProps.at(-1)?.onPlayAgain?.(); });
    expect(gameSessionState.startSession).toHaveBeenCalledWith({
      mode: 'ranked', matchType: 'ranked', questionCount: 10,
    });
    expect(router.replace).not.toHaveBeenCalledWith('/play');
  });

  describe('Play Again without tickets', () => {
    function rankedResults() {
      gameSessionState.stage = 'finalResults';
      gameSessionState.config = { ...gameSessionState.config, matchType: 'ranked' };
      realtimeMatchState.match = {
        ...realtimeMatchState.match,
        variant: 'ranked_sim',
        currentQuestion: null,
        questions: {},
        finalResults: {
          matchId: 'match-1',
          winnerId: 'self-1',
          winnerDecisionMethod: 'goals',
          players: { 'self-1': { totalPoints: 200, goals: 1, correctAnswers: 2 } },
          unlockedAchievements: {},
        },
      } as unknown as typeof realtimeMatchState.match;
    }

    it('requeues a ranked result straight away with no ticket props or wallet check', async () => {
      rankedResults();

      render(<GameStageRouter />);
      const props = realtimeResultsRenderProps.at(-1) as Record<string, unknown> | undefined;
      expect(props).not.toHaveProperty('playAgainDisabled');
      expect(props).not.toHaveProperty('playAgainHint');
      expect(props).not.toHaveProperty('ticketsOff');

      await act(async () => {
        await realtimeResultsRenderProps.at(-1)?.onPlayAgain?.();
      });
      expect(toastMocks.error).not.toHaveBeenCalled();
      expect(analyticsMocks.markRankedQueueIntent).toHaveBeenCalledWith('play_again');
      expect(analyticsMocks.trackRankedPlayAgainClicked).toHaveBeenCalledWith(
        expect.not.objectContaining({ cachedTickets: expect.anything() }),
      );
      expect(gameSessionState.setStage).toHaveBeenCalledWith('matchmaking');
    });

    it('requeues a cancelled ranked match on Play Again', () => {
      gameSessionState.stage = 'playing';
      gameSessionState.config = { ...gameSessionState.config, matchType: 'ranked' };
      realtimeMatchState.match = null as never;
      realtimeMatchState.cancelledMatch = { matchId: 'match-x' };

      render(<GameStageRouter />);
      fireEvent.click(screen.getByRole('button', { name: 'Play Again' }));
      expect(gameSessionState.setStage).toHaveBeenCalledWith('matchmaking');
      expect(router.replace).not.toHaveBeenCalled();
    });

    describe('with Kick Off as the website\'s ranked quiz', () => {
      beforeEach(() => { kickOff.on = true; });
      const opensKickOff = () => {
        expect(router.replace).toHaveBeenCalledWith('/ranked2');
        expect(gameSessionState.reset).toHaveBeenCalled();
        expect(realtimeMatchState.reset).toHaveBeenCalled();
        expect(gameSessionState.setStage).not.toHaveBeenCalledWith('matchmaking');
        expect(gameSessionState.startSession).not.toHaveBeenCalled();
      };

      it('Play Again on an old quiz result opens Kick Off', async () => {
        rankedResults();
        render(<GameStageRouter />);
        await act(async () => { await realtimeResultsRenderProps.at(-1)?.onPlayAgain?.(); });
        opensKickOff();
      });

      it('never bounces to the Play page while Kick Off opens', async () => {
        rankedResults();
        gameSessionState.reset.mockImplementation(() => { gameSessionState.stage = 'idle'; });
        realtimeMatchState.reset.mockImplementation(() => { realtimeMatchState.match = null as never; });
        const view = render(<GameStageRouter />);
        await act(async () => { await realtimeResultsRenderProps.at(-1)?.onPlayAgain?.(); });
        view.rerender(<GameStageRouter />);
        opensKickOff();
        expect(router.replace).not.toHaveBeenCalledWith('/play');
      });

      it('Play Again on a cancelled old quiz opens Kick Off', () => {
        gameSessionState.stage = 'playing';
        gameSessionState.config = { ...gameSessionState.config, matchType: 'ranked' };
        realtimeMatchState.match = null as never;
        realtimeMatchState.cancelledMatch = { matchId: 'match-x' };
        render(<GameStageRouter />);
        fireEvent.click(screen.getByRole('button', { name: 'Play Again' }));
        opensKickOff();
      });

      it('an old quiz search the server refuses goes to Play: no error, and no new search nobody asked for', async () => {
        gameSessionState.stage = 'matchmaking';
        gameSessionState.config = { ...gameSessionState.config, matchType: 'ranked' };
        realtimeMatchState.match = null as never;
        render(<GameStageRouter />);
        const blocked = (transitionMock.mock.calls.at(-1) as unknown as [{ onRankedBlocked?: (reason: string) => void }] | undefined)?.[0].onRankedBlocked;
        act(() => blocked?.('unavailable'));
        expect(router.push).toHaveBeenCalledWith('/play');
        expect(router.replace).not.toHaveBeenCalledWith('/ranked2');
        expect(toastMocks.error).not.toHaveBeenCalled();
      });

      it('a partner page (Freecroco) keeps its ranked quiz', () => {
        gameSessionState.stage = 'matchmaking';
        gameSessionState.config = { ...gameSessionState.config, matchType: 'ranked' };
        realtimeMatchState.match = null as never;
        const onExit = vi.fn();
        render(<GameStageRouter partner={{ onExit, renderResult: () => null }} />);
        const blocked = (transitionMock.mock.calls.at(-1) as unknown as [{ onRankedBlocked?: (reason: string) => void }] | undefined)?.[0].onRankedBlocked;
        act(() => blocked?.('unavailable'));
        expect(router.replace).not.toHaveBeenCalledWith('/ranked2');
        expect(onExit).toHaveBeenCalled();
      });
    });
  });
});
