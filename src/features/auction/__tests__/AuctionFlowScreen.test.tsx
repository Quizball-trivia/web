import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UseRealtimeAuctionMatchParams } from '../realtime/useRealtimeAuctionMatch';
import { AuctionFlowScreen } from '../AuctionFlowScreen';

const pushMock = vi.fn();
vi.mock('@/lib/realtime/realtime-principal', () => ({
  useRealtimePrincipal: () => authSnapshot.current.guest ? { kind: 'guest', userId: 'guest-1' } : authSnapshot.current.status === 'authenticated' && authSnapshot.current.user ? { kind: 'member', userId: authSnapshot.current.user.id } : { kind: 'none', userId: null },
  useEnsureGuestPrincipal: () => 'refused',
}));
vi.mock('@/features/friend/components/GuestResultsCta', () => ({ GuestResultsCta: () => null }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: pushMock }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({
    locale: 'en',
    t: (key: string, params?: Record<string, unknown>) => {
      if (key === 'auctionGame.startAuction') return 'Start Auction';
      if (key === 'auctionGame.findingPlayers') return 'Finding players';
      if (key === 'auctionGame.lookingForOpponents') return `Looking for ${String(params?.count ?? 0)} opponents`;
      if (key === 'auctionGame.searchStatus') return `${String(params?.count ?? 0)}/3 players found`;
      if (key === 'auctionGame.connectingPlayers') return 'Connecting players...';
      if (key === 'auctionGame.auctionUnavailable') return 'Auction unavailable';
      if (key === 'auctionGame.signInToPlay') return 'Sign in to play Auction.';
      if (key === 'auctionGame.youLabel') return 'You';
      if (key === 'common.cancel') return 'Cancel';
      if (key === 'common.reconnecting') return 'Reconnecting...';
      if (key === 'common.connectionBad') return 'Connection problem';
      if (key === 'auctionGame.auctionPaused') return 'Auction paused';
      if (key === 'auctionGame.playerDisconnected') return 'Player disconnected';
      if (key === 'auctionGame.playerDisconnectedContinueIfNotReturn') return `Continues in ${String(params?.seconds ?? 0)}s`;
      if (key === 'auctionGame.lastReconnect') return 'Last reconnect';
      if (key === 'auctionGame.reconnectsLeftOne') return `${String(params?.count ?? 0)} reconnect left`;
      if (key === 'auctionGame.reconnectsLeftMany') return `${String(params?.count ?? 0)} reconnects left`;
      return key;
    },
  }),
}));

const connectionHealth = vi.hoisted(() => ({
  current: {
    phase: 'connected' as 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected' | 'error',
    tier: 'good' as 'unknown' | 'good' | 'unstable' | 'bad',
    connected: true,
    rttMs: 32,
    sampleCount: 3,
    missedPongs: 0,
    lastDisconnectReason: null,
    lastError: null,
    recoveredUntilMs: null,
    updatedAtMs: 0,
  },
}));

vi.mock('@/lib/realtime/connection-health', () => ({
  useRealtimeConnectionHealth: () => connectionHealth.current,
}));

const authSnapshot = vi.hoisted(() => ({
  current: {
    status: 'authenticated' as 'authenticated' | 'anonymous' | 'loading',
    user: { id: 'user-1' } as { id: string } | null,
    guest: undefined as true | undefined,
  },
}));

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: <T,>(selector: (store: typeof authSnapshot.current) => T): T =>
    selector(authSnapshot.current),
}));

const realtimeMock = vi.hoisted(() => ({
  calls: [] as UseRealtimeAuctionMatchParams[],
  cancelSearch: vi.fn(),
  result: null as null | {
    state: {
      phase: string;
      players: Array<{ id: string; isBot: boolean }>;
    } | null;
    humanPlayerId: string | null;
    status?: string;
    error?: string | null;
    blockedBy?: 'match' | 'lobby' | 'elsewhere' | null;
    versionGapDetected?: boolean;
    search?: {
      phase: 'starting' | 'queued' | 'match_found' | 'cancelled';
      searchId: string | null;
      locale: 'en' | 'ka';
      queuedUserCount: number;
      seatsNeeded: number;
      fallbackAt: string | null;
      fallbackAtMs: number | null;
      queuedPlayers?: Array<{ userId: string; displayName: string }>;
      botCount?: number;
      botPlayers?: Array<{ seatId: string; displayName: string }>;
      matchId?: string | null;
      lineupEndsAtMs?: number | null;
      showdownEndsAtMs?: number | null;
      countdownEndsAtMs?: number | null;
    } | null;
    pause?: {
      matchId: string;
      seatId: string;
      userId: string;
      pauseUntil: string;
      pauseUntilMs: number;
      graceMs: number;
      remainingReconnects: number;
      reason: 'disconnect' | 'reconnect_limit' | 'disconnect_timeout';
    } | null;
    selfForfeited?: boolean;
  },
}));

// Auction 2.0 has its own hook and tests; here it reports "no 2.0 match" so the
// classic flow under test is what renders.
const auction2State = vi.hoisted(() => ({ current: null as unknown, lost: null as 'away' | 'left' | 'over' | null }));
const toastMock = vi.hoisted(() => Object.assign(vi.fn(), { error: vi.fn() }));
vi.mock('sonner', () => ({ toast: toastMock }));
const rankStakes = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('@/features/online-kit/useRankStakes', () => ({ useRankStakesAnswer: () => rankStakes.current }));
vi.mock('@/features/auction2/Auction2Flow', () => ({ Auction2Flow: ({ onPlayAgain }: { onPlayAgain?: () => void }) => <div>auction 2 flow<button onClick={onPlayAgain}>play again</button></div> }));
vi.mock('@/features/auction2/useAuction2Match', async (importOriginal) => ({
  useAuction2Match: () => ({
    state: auction2State.current, lost: auction2State.lost, selfSeat: null, lastEvent: null, serverOffsetMs: 0, finished: null, error: null,
    bid: vi.fn(), out: vi.fn(), forfeit: vi.fn(), reset: vi.fn(),
  }),
  // The real ticking clock: the introduction has to end by itself.
  useServerNow: (await importOriginal<typeof import('@/features/auction2/useAuction2Match')>()).useServerNow,
}));

vi.mock('../realtime/useRealtimeAuctionMatch', () => ({
  useRealtimeAuctionMatch: (params: UseRealtimeAuctionMatchParams) => {
    realtimeMock.calls.push(params);
    if (realtimeMock.result) {
      return {
        actions: {
          startGame: vi.fn(),
          placeBid: vi.fn(),
          fold: vi.fn(),
          confirmReveal: vi.fn(),
          pickSoloOption: vi.fn(),
          setPhase: vi.fn(),
          cancelSearch: realtimeMock.cancelSearch,
        },
        matchId: 'match-1',
        isConnected: true,
        status: 'connected',
        error: null,
        versionGapDetected: false,
        pause: null,
        search: null,
        ...realtimeMock.result,
      };
    }
    return {
      state: null,
      actions: {
        startGame: vi.fn(),
        placeBid: vi.fn(),
        fold: vi.fn(),
        confirmReveal: vi.fn(),
        pickSoloOption: vi.fn(),
        setPhase: vi.fn(),
        cancelSearch: realtimeMock.cancelSearch,
      },
      humanPlayerId: null,
      matchId: null,
      status: params.enabled ? 'searching' : 'auth_required',
      error: null,
      isConnected: params.enabled,
      versionGapDetected: false,
      pause: null,
      search: null,
    };
  },
}));

vi.mock('../components/screens/FormationReveal', () => ({
  FormationReveal: ({
    state,
    onContinue,
  }: {
    state: { formation: { name: string } };
    onContinue: () => void;
  }) => (
    <button type="button" data-testid="formation-start" onClick={onContinue}>
      Start {state.formation.name}
    </button>
  ),
}));

vi.mock('@/features/auction2/components/Auction2Search', () => ({
  // Stub the 3D search screen (the real one needs WebGL, unavailable in
  // jsdom). Renders the testable surface.
  Auction2Search: ({
    joined,
    total,
    players,
    botCount,
    botPlayers,
    onCancel,
  }: {
    joined: number;
    total: number;
    players?: Array<{ userId: string; displayName: string; rp?: number | null; country?: string | null }>;
    botCount?: number;
    botPlayers?: Array<{ seatId: string; displayName: string }>;
    onCancel?: () => void;
  }) => (
    <div data-testid="lottie-search">
      <span>Finding players</span>
      <span>
        {joined}/{total} players found
      </span>
      {players?.map((player) => <span key={player.userId}>{player.displayName}</span>)}
      <output>{players?.map((player) => `${player.rp ?? '-'}/${player.country ?? '-'}`).join(' ')}</output>
      {botPlayers?.map((player) => <span key={player.seatId}>{player.displayName}</span>)}
      {botCount && !botPlayers?.length ? <span>AI bidder</span> : null}
      {onCancel && (
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      )}
    </div>
  ),
}));

vi.mock('../components/AuctionGameScreen', () => ({
  AuctionGameScreen: ({ serverDrivenTransitions }: { serverDrivenTransitions?: boolean }) => (
    <div
      data-testid="auction-game"
      data-server-driven-transitions={String(Boolean(serverDrivenTransitions))}
    />
  ),
}));

vi.mock('../components/AuctionResultsScreen', () => ({
  AuctionResultsScreen: ({
    forfeited,
    removed,
  }: {
    forfeited?: boolean;
    removed?: boolean;
  }) => (
    <div
      data-testid="auction-results"
      data-forfeited={String(Boolean(forfeited))}
      data-removed={String(Boolean(removed))}
    />
  ),
}));

describe('AuctionFlowScreen live mode', () => {
  beforeEach(() => {
    pushMock.mockClear();
    realtimeMock.calls = [];
    realtimeMock.cancelSearch.mockClear();
    realtimeMock.result = null;
    connectionHealth.current = {
      phase: 'connected',
      tier: 'good',
      connected: true,
      rttMs: 32,
      sampleCount: 3,
      missedPongs: 0,
      lastDisconnectReason: null,
      lastError: null,
      recoveredUntilMs: null,
      updatedAtMs: 0,
    };
    authSnapshot.current = {
      status: 'authenticated',
      user: { id: 'user-1' },
      guest: undefined,
    };
  });

  it('a guest back in a practice table gets another practice table from Play Again, not the friend page', () => {
    authSnapshot.current = { status: 'anonymous', user: null, guest: true };
    const startGame = vi.fn();
    auction2State.current = { seats: [] } as never;
    realtimeMock.result = { state: null, humanPlayerId: null, status: 'connected', actions: { startGame, cancelSearch: vi.fn() } } as never;
    try {
      const view = render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      expect(realtimeMock.calls.at(-1)).toMatchObject({ matchmakingMode: 'practice', autoStart: false });
      fireEvent.click(screen.getByRole('button', { name: 'play again' }));
      expect(startGame).toHaveBeenCalled();
      auction2State.current = null;
      view.rerender(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      expect(realtimeMock.calls.at(-1)).toMatchObject({ matchmakingMode: 'practice', autoStart: true });
      expect(pushMock).not.toHaveBeenCalledWith('/play/friend');
      // A reload during the wait searches on.
      expect(window.location.search).toBe('?source=practice_bot');
    } finally {
      window.history.replaceState(null, '', '/');
      auction2State.current = null;
    }
  });

  it('a guest with no table to come back to still goes to the friend page', () => {
    authSnapshot.current = { status: 'anonymous', user: null, guest: true };
    render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
    expect(pushMock).toHaveBeenCalledWith('/play/friend');
  });

  it('shows auth-required copy for unauthenticated live Auction users', () => {
    authSnapshot.current = {
      status: 'anonymous',
      user: null,
      guest: undefined,
    };

    render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);

    expect(screen.getByText('Auction unavailable')).toBeInTheDocument();
    expect(screen.getByText('Sign in to play Auction.')).toBeInTheDocument();
    expect(realtimeMock.calls.at(-1)).toMatchObject({
      enabled: false,
      matchmakingMode: 'search',
      selfUserId: null,
      formation: '2-2-2',
    });
  });

  it('passes live server-driven transitions and shows reconnect health while in a match', () => {
    vi.useFakeTimers();
    try {
      realtimeMock.result = {
        state: {
          phase: 'bidding',
          players: [{ id: 'seat-human', isBot: false }],
        },
        humanPlayerId: 'seat-human',
      };
      connectionHealth.current = {
        ...connectionHealth.current,
        phase: 'reconnecting',
        tier: 'bad',
        connected: false,
      };

      render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);

      expect(screen.getByTestId('auction-game')).toHaveAttribute('data-server-driven-transitions', 'true');
      // A move to another server takes about a second: only a longer loss is told.
      act(() => { vi.advanceTimersByTime(1_499); });
      expect(screen.queryByText('Reconnecting...')).not.toBeInTheDocument();
      act(() => { vi.advanceTimersByTime(1); });
      expect(screen.getByText('Reconnecting...')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders a rehydrated active match immediately after reload instead of blocking on formation', () => {
    realtimeMock.result = {
      state: {
        phase: 'bidding',
        players: [{ id: 'seat-human', isBot: false }],
      },
      humanPlayerId: 'seat-human',
    };

    render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);

    expect(screen.queryByTestId('formation-start')).not.toBeInTheDocument();
    expect(screen.getByTestId('auction-game')).toBeInTheDocument();
    expect(realtimeMock.calls.at(-1)).toMatchObject({
      enabled: true,
      autoStart: true,
      matchmakingMode: 'search',
      selfUserId: 'user-1',
    });
  });

  it('shows live matchmaking queue status and lets the user cancel back to play', () => {
    realtimeMock.result = {
      state: null,
      humanPlayerId: null,
      search: {
        phase: 'queued',
        searchId: 'search-1',
        locale: 'en',
        queuedUserCount: 2,
        seatsNeeded: 1,
        fallbackAt: '2026-06-20T10:00:12.000Z',
        fallbackAtMs: Date.parse('2026-06-20T10:00:12.000Z'),
        queuedPlayers: [
          { userId: 'user-1', displayName: 'Player' },
          { userId: 'user-2', displayName: 'Mobile Rival' },
        ],
        botCount: 0,
      },
    };

    render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);

    // Search shows immediately on mount (no formation gate to click through).
    expect(screen.getByText('Finding players')).toBeInTheDocument();
    expect(screen.getByText('2/3 players found')).toBeInTheDocument();
    expect(screen.getByText('Player')).toBeInTheDocument();
    expect(screen.getByText('Mobile Rival')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(realtimeMock.cancelSearch).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith('/play');
  });

  it('introduces an Auction 2.0 table in the search room, then hands over to the match', () => {
    vi.useFakeTimers();
    try {
      const now = Date.now();
      const search = {
        phase: 'match_found' as const, searchId: 's', locale: 'en' as const, queuedUserCount: 1, seatsNeeded: 3, fallbackAt: null, fallbackAtMs: null,
        queuedPlayers: [{ userId: 'user-1', displayName: 'Me', rp: 1200 }], botCount: 3, botPlayers: [{ seatId: 'x', displayName: 'Early Name' }],
        matchId: 'match-1', lineupEndsAtMs: now, showdownEndsAtMs: now + 9_500, countdownEndsAtMs: now + 12_500,
      };
      realtimeMock.result = { state: null, humanPlayerId: null, status: 'searching', search };
      const view = render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      const room = screen.getByTestId('lottie-search');
      expect(screen.queryByText('Early Name')).toBeNull();
      auction2State.current = {
        matchId: 'match-1', phase: 'created',
        seats: ['Me', 'Second', 'Third', 'Fourth'].map((displayName, index) => ({ seatId: `seat-${index}`, userId: index ? null : 'user-1', displayName, rp: 999, card: { country: 'FR', clubId: null, flair: null } })),
      };
      view.rerender(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      expect(screen.getByTestId('lottie-search')).toBe(room);
      expect(screen.getByText('Fourth')).toBeTruthy();
      // The queue's own rank until the table's is known, never a seat's old points.
      expect(screen.getByText('1200/FR -/FR -/FR -/FR')).toBeTruthy();
      rankStakes.current = { state: 'rated', rivals: [{ userId: 'x', elo: 1300 }, { userId: 'y' }, { userId: 'z', elo: 1500 }, { userId: 'w', elo: 1600 }] };
      view.rerender(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      expect(screen.getByText('1300/FR -/FR 1500/FR 1600/FR')).toBeTruthy();
      act(() => { vi.advanceTimersByTime(12_600); });
      expect(screen.getByText('auction 2 flow')).toBeTruthy();
    } finally {
      auction2State.current = null;
      rankStakes.current = null;
      vi.useRealTimers();
    }
  });

  it('introduces the managers of a friendly table until its state says they have been, and a bigger one not at all', () => {
    vi.useFakeTimers();
    try {
      const table = (count: number, introEndsAt?: string) => ({
        matchId: 'friends-1', phase: 'created', friendly: true, introEndsAt,
        seats: Array.from({ length: count }, (_, index) => ({ seatId: `seat-${index}`, userId: `user-${index + 1}`, displayName: `Friend ${index + 1}`, rp: null })),
      });
      realtimeMock.result = { state: null, humanPlayerId: null, status: 'idle' };
      auction2State.current = table(2, new Date(Date.now() + 7_000).toISOString());
      const view = render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      expect(screen.getByTestId('lottie-search')).toBeTruthy();
      expect(screen.getByText('Friend 2')).toBeTruthy();
      act(() => { vi.advanceTimersByTime(6_700); });
      expect(screen.getByTestId('lottie-search')).toBeTruthy();
      act(() => { vi.advanceTimersByTime(600); });
      expect(screen.getByText('auction 2 flow')).toBeTruthy();
      auction2State.current = table(6);
      view.rerender(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      expect(screen.getByText('auction 2 flow')).toBeTruthy();
    } finally {
      auction2State.current = null;
      vi.useRealTimers();
    }
  });

  it('a search blocked by a running match keeps trying to return to it, then offers a way out', () => {
    vi.useFakeTimers();
    try {
      realtimeMock.result = { state: null, humanPlayerId: null, status: 'error', error: 'Already in a match', blockedBy: 'match' };
      render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      expect(screen.queryByText('Auction unavailable')).toBeNull();
      for (let tries = 0; tries < 3; tries += 1) act(() => { vi.advanceTimersByTime(2_100); });
      expect(screen.getByText('We could not get you back into your match yet.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'common.tryAgain' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'matchmaking.backToPlay' }));
      expect(pushMock).toHaveBeenCalledWith('/play');
    } finally {
      vi.useRealTimers();
    }
  });

  it('a retry that comes back with another error shows it, instead of spinning on', () => {
    vi.useFakeTimers();
    try {
      realtimeMock.result = { state: null, humanPlayerId: null, status: 'error', error: 'Already in a match', blockedBy: 'match' };
      const view = render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      act(() => { vi.advanceTimersByTime(2_100); });
      realtimeMock.result = { state: null, humanPlayerId: null, status: 'error', error: 'Too many tries', blockedBy: null, search: { phase: 'starting' } } as never;
      view.rerender(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      expect(screen.getByText('Too many tries')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'common.tryAgain' })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('a table that arrived after a retry leaves nothing behind for the next search', () => {
    vi.useFakeTimers();
    try {
      realtimeMock.result = { state: null, humanPlayerId: null, status: 'error', error: 'Already in a match', blockedBy: 'match' };
      const view = render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      act(() => { vi.advanceTimersByTime(2_100); });
      auction2State.current = { seats: [] } as never;
      realtimeMock.result = { state: null, humanPlayerId: null, status: 'searching', error: null, blockedBy: null, search: null } as never;
      view.rerender(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      auction2State.current = null;
      realtimeMock.result = { state: null, humanPlayerId: null, status: 'searching', error: null, blockedBy: null, search: { phase: 'starting', queuedUserCount: 1, seatsNeeded: 2, queuedPlayers: [], botPlayers: [], botCount: 0 } } as never;
      view.rerender(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      expect(screen.getByTestId('lottie-search')).toBeInTheDocument();
    } finally {
      auction2State.current = null;
      vi.useRealTimers();
    }
  });

  it('the tries it makes by itself are marked so; the button is the player asking', () => {
    vi.useFakeTimers();
    const retry = vi.fn();
    try {
      realtimeMock.result = { state: null, humanPlayerId: null, status: 'error', error: 'Already in a match', blockedBy: 'match', actions: { retry } } as never;
      render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      for (let tries = 0; tries < 3; tries += 1) act(() => { vi.advanceTimersByTime(2_100); });
      expect(retry.mock.calls).toEqual([[{ automatic: true }], [{ automatic: true }], [{ automatic: true }]]);
      fireEvent.click(screen.getByRole('button', { name: 'common.tryAgain' }));
      expect(retry).toHaveBeenLastCalledWith();
    } finally {
      vi.useRealTimers();
    }
  });

  it('a classic table that arrives before the retry is not searched over', () => {
    vi.useFakeTimers();
    const retry = vi.fn();
    try {
      realtimeMock.result = { state: null, humanPlayerId: null, status: 'error', error: 'Already in a match', blockedBy: 'match', actions: { retry } } as never;
      const view = render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      realtimeMock.result = { ...(realtimeMock.result as unknown as object), state: { phase: 'matchmaking', players: [] } } as never;
      view.rerender(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      act(() => { vi.advanceTimersByTime(2_100); });
      expect(retry).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('a search cancelled in another tab lets this one go to Play, unless a reason follows', () => {
    vi.useFakeTimers();
    try {
      const search = { phase: 'cancelled', searchId: 's1', locale: 'en', queuedUserCount: 0, seatsNeeded: 0, fallbackAt: null, fallbackAtMs: null } as const;
      realtimeMock.result = { state: null, humanPlayerId: null, search };
      const view = render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      expect(pushMock).not.toHaveBeenCalled();
      realtimeMock.result = { state: null, humanPlayerId: null, search: null, status: 'error', error: 'In a room', blockedBy: 'lobby' };
      view.rerender(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      act(() => { vi.advanceTimersByTime(2_000); });
      expect(pushMock).not.toHaveBeenCalled();
      realtimeMock.result = { state: null, humanPlayerId: null, search };
      view.rerender(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      act(() => { vi.advanceTimersByTime(2_000); });
      expect(pushMock).toHaveBeenCalledWith('/play');
    } finally { vi.useRealTimers(); }
  });

  it('a match of another game: back to Play, where the way into it is, and no error on the way', () => {
    realtimeMock.result = { state: null, humanPlayerId: null, status: 'error', error: 'Already in a match', blockedBy: 'elsewhere' };
    render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
    expect(pushMock).toHaveBeenCalledWith('/play');
    expect(screen.queryByText('Auction unavailable')).toBeNull();
    // Nor the search room, for the moment it takes to leave.
    expect(screen.getByRole('status').textContent).toBe('common.loading');
  });

  it.each([['away', 1], ['over', 1], ['left', 0]] as const)('a seat that is gone (%s): back to Play, no new search, said only when it was taken away', (lost, told) => {
    toastMock.mockClear();
    auction2State.lost = lost;
    try {
      render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
      expect(pushMock).toHaveBeenCalledWith('/play');
      expect(screen.getByRole('status').textContent).toBe('common.loading');
      expect(toastMock).toHaveBeenCalledTimes(told);
      expect(realtimeMock.calls.at(-1)?.externalMatchActive).toBe(true);
    } finally {
      auction2State.lost = null;
    }
  });

  it('a search blocked by a friend room says so and opens the room', () => {
    realtimeMock.result = { state: null, humanPlayerId: null, status: 'error', error: 'Already in a lobby', blockedBy: 'lobby' };
    render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);
    expect(screen.getByText('You are still in a friend room. Leave it to play online.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open the room' }));
    expect(pushMock).toHaveBeenCalledWith('/play/friend');
  });

  it('shows the removed result after the reconnect grace period expires', () => {
    realtimeMock.result = {
      state: {
        phase: 'bidding',
        players: [{ id: 'seat-human', isBot: false }],
      },
      humanPlayerId: 'seat-human',
      selfForfeited: true,
    };

    render(<AuctionFlowScreen username="Player" avatarSeed="avatar-1" mode="live" />);

    expect(screen.getByTestId('auction-results')).toHaveAttribute('data-forfeited', 'true');
    expect(screen.getByTestId('auction-results')).toHaveAttribute('data-removed', 'true');
    expect(screen.queryByTestId('lottie-search')).not.toBeInTheDocument();
  });
});
