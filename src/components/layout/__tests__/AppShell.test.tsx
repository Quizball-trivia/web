import { cleanup, fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';

// AppShell reads the wallet/RP via TanStack Query, so renders need a
// QueryClientProvider. A fresh client per render keeps tests isolated.
function render(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return rtlRender(ui, {
    wrapper: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
  });
}

// ---------------------------------------------------------------------------
// External deps — every hook the AppShell touches is mocked here. The tests
// focus on observable behavior: which banners render, which callbacks fire,
// which sub-component receives what.
// ---------------------------------------------------------------------------

// next/navigation: usePathname + useRouter
vi.mock('@/components/i18n/LanguageSwitcher', () => ({ LanguageSwitcher: () => null, InPlaceLanguageSwitcher: () => null }));
vi.mock('@/lib/i18n/useChangeLanguage', () => ({ useChangeLanguage: () => ({ changeLanguage: vi.fn(), savePreference: vi.fn() }) }));
const pathnameMock = vi.fn(() => '/');
const routerPushMock = vi.fn();
const routerReplaceMock = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => pathnameMock(),
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: routerPushMock, replace: routerReplaceMock }),
}));

vi.mock('@/features/live-event/useShowsEventsTab', () => ({ useShowsEventsTab: () => true }));

// next/link
vi.mock('next/link', () => ({
  default: ({ children, href, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
  useLinkStatus: () => ({ pending: false }),
}));

// next/image
vi.mock('next/image', () => ({
  default: ({ alt, src }: { alt?: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt ?? ''} src={src} />
  ),
}));

// Locale context — t() echoes the key so tests can match on it.
vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params ? `${key}|${JSON.stringify(params)}` : key,
    locale: 'en',
  }),
}));

// Player context
vi.mock('@/contexts/PlayerContext', () => ({
  usePlayer: () => ({
    player: {
      username: 'Tester',
      avatar: 'avatar-1',
      avatarCustomization: null,
      level: 5,
      rankPoints: 1234,
    },
  }),
}));

// Store/queries
const useAuthStoreMock = vi.fn();
vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (selector?: (state: unknown) => unknown) => useAuthStoreMock(selector),
}));

const realtimeStoreState = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock('@/stores/realtimeMatch.store', () => ({
  useRealtimeMatchStore: (selector?: (state: Record<string, unknown>) => unknown) =>
    selector ? selector(realtimeStoreState.current) : realtimeStoreState.current,
}));

const clearRankedMatchmakingMock = vi.fn();
vi.mock('@/stores/rankedMatchmaking.store', () => ({
  useRankedMatchmakingStore: {
    getState: () => ({ clearRankedMatchmaking: clearRankedMatchmakingMock }),
  },
}));

const startSessionMock = vi.fn();
const setGameStageMock = vi.fn();
vi.mock('@/stores/gameSession.store', () => ({
  useGameSessionStore: (selector?: (state: unknown) => unknown) => {
    const state = { startSession: startSessionMock, setStage: setGameStageMock };
    return selector ? selector(state) : state;
  },
}));

vi.mock('@/lib/queries/store.queries', () => ({
  useStoreWallet: () => ({ data: { coins: 1500 } }),
}));

vi.mock('@/lib/queries/social.queries', () => ({
  useIncomingFriendRequestCount: () => ({ data: 2 }),
}));

vi.mock('@/lib/queries/ranked.queries', () => ({
  useRankedProfile: () => ({ data: { tier: 'Academy', rp: 0, placementStatus: 'placed' } }),
}));

// Socket + realtime connection
const socketEmitMock = vi.fn();
const socketHandlers: Record<string, Array<(...args: unknown[]) => void>> = {};
function pushHandler(event: string, handler: (...args: unknown[]) => void) {
  socketHandlers[event] ??= [];
  socketHandlers[event].push(handler);
}
const socketStub = {
  connected: true,
  on: (event: string, handler: (...args: unknown[]) => void) => {
    pushHandler(event, handler);
    return socketStub;
  },
  off: () => socketStub,
  emit: socketEmitMock,
  timeout: () => socketStub,
  emitWithAck: vi.fn(async () => ({ ok: true, friends: [] as unknown[] })),
};
vi.mock('@/lib/realtime/socket-client', () => ({
  connectSocket: () => socketStub,
  getSocket: () => socketStub,
}));

vi.mock('@/lib/realtime/useRealtimeConnection', () => ({
  useRealtimeConnection: () => undefined,
}));

const launcher = vi.hoisted(() => ({ released: true }));
const config = vi.hoisted(() => ({ season3: false }));
vi.mock('@/lib/config', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/config')>()),
  get SEASON_3_ENABLED() { return config.season3; },
}));
vi.mock('@/components/layout/app-shell/appShell.helpers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/components/layout/app-shell/appShell.helpers')>()),
  get FRIENDS_LAUNCHER_RELEASED() { return launcher.released; },
}));

// Heavy children
vi.mock('@/features/social/LiveFriendsLauncher', () => ({
  LiveFriendsLauncher: ({ viewer, requests, chatOnly }: { viewer: string; requests: number; chatOnly?: boolean }) =>
    <button data-testid="friends-launcher" data-chat-only={String(!!chatOnly)}>{viewer} {requests}</button>,
}));
vi.mock('@/components/layout/Sidebar', () => ({
  Sidebar: ({ currentPath, socialBadgeCount, prefetchRoutes }: { currentPath: string; socialBadgeCount: number; prefetchRoutes?: boolean }) => (
    <aside
      data-testid="sidebar"
      data-current-path={currentPath}
      data-social-badge={socialBadgeCount}
      data-prefetch-routes={String(prefetchRoutes)}
    />
  ),
}));
vi.mock('@/components/layout/NotificationsDropdown', () => ({
  NotificationsDropdown: ({ badgeCount }: { badgeCount: number }) => (
    <div data-testid="notifications" data-badge={badgeCount} />
  ),
}));
vi.mock('@/components/layout/ChallengeInvitePrompt', () => ({
  ChallengeInvitePrompt: () => <div data-testid="challenge-invite-prompt" />,
}));

vi.mock('@/components/AvatarDisplay', () => ({
  AvatarDisplay: () => <div data-testid="avatar" />,
  AvatarFlag: () => null,
}));

// shadcn dropdown / dialog — render the children directly so the menu items are
// always discoverable. Default-open the dialog when its `open` prop is true.
vi.mock('@/components/ui/dropdown-menu', () => {
  const Frag = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  return {
    DropdownMenu: Frag,
    DropdownMenuContent: Frag,
    DropdownMenuItem: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
      <button type="button" onClick={onClick} data-dropdown-item>
        {children}
      </button>
    ),
    DropdownMenuLabel: Frag,
    DropdownMenuSeparator: () => null,
    DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

vi.mock('@/components/ui/alert-dialog', () => {
  const Frag = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  return {
    AlertDialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
      open ? <div role="alertdialog">{children}</div> : null,
    AlertDialogAction: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
      <button type="button" onClick={onClick} data-testid="logout-confirm">
        {children}
      </button>
    ),
    AlertDialogCancel: ({ children }: { children: React.ReactNode }) => <button type="button">{children}</button>,
    AlertDialogContent: Frag,
    AlertDialogDescription: Frag,
    AlertDialogFooter: Frag,
    AlertDialogHeader: Frag,
    AlertDialogTitle: Frag,
  };
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface AuthState {
  status: 'authenticated' | 'anonymous' | 'loading';
  user: { id: string; country?: string } | null;
  logout: () => Promise<void>;
}
const defaultAuth = {
  status: 'authenticated' as const,
  user: { id: 'self-user', country: 'us' },
  logout: vi.fn(async () => {}),
};

interface RealtimeStateSeed {
  lobby?: unknown;
  draft?: unknown;
  match?: unknown;
  remainingReconnects?: number | null;
  sessionState?: { state: string; waitingLobbyId?: string | null; activeMatchId?: string | null } | null;
  rejoinMatch?: unknown;
  autoRejoinSuppressedMatchId?: string | null;
  forfeitPending?: { matchId: string; reason: string; message: string } | null;
  partyDropout?: { matchId: string; reason: string; message: string } | null;
  challengeInvites?: unknown[];
  suppressLobbyBannerUntil?: number | null;
  suppressLobbyBannerReason?: string | null;
  clearLobbyBannerSuppression?: () => void;
  clearRejoinAvailable?: () => void;
  setForfeitPending?: (payload: { matchId: string; reason: string; message: string }) => void;
  clearPartyDropout?: () => void;
  reset?: () => void;
}
function seedRealtime(overrides: RealtimeStateSeed = {}) {
  realtimeStoreState.current = {
    lobby: null,
    draft: null,
    match: null,
    remainingReconnects: null,
    sessionState: null,
    rejoinMatch: null,
    autoRejoinSuppressedMatchId: null,
    forfeitPending: null,
    partyDropout: null,
    challengeInvites: [],
    suppressLobbyBannerUntil: null,
    suppressLobbyBannerReason: null,
    clearLobbyBannerSuppression: vi.fn(),
    clearRejoinAvailable: vi.fn(),
    setForfeitPending: vi.fn(),
    clearPartyDropout: vi.fn(),
    reset: vi.fn(),
    ...overrides,
  };
  return realtimeStoreState.current;
}

function seedAuth(state: Partial<AuthState> = {}) {
  const merged: AuthState = { ...defaultAuth, ...state };
  useAuthStoreMock.mockImplementation((selector?: (state: AuthState) => unknown) =>
    selector ? selector(merged) : merged,
  );
  return merged;
}

beforeEach(() => {
  pathnameMock.mockReset();
  pathnameMock.mockReturnValue('/');
  routerPushMock.mockClear();
  routerReplaceMock.mockClear();
  socketEmitMock.mockClear();
  socketEmitMock.mockImplementation((event: string, payload?: unknown, ack?: (result: unknown) => void) => {
    if (event === 'lobby:leave' && typeof ack === 'function') {
      ack({
        ok: true,
        lobbyId: 'L1',
        closed: false,
        correlationId:
          payload && typeof payload === 'object' && 'correlationId' in payload
            ? String((payload as { correlationId: unknown }).correlationId)
            : 'test-correlation',
      });
    }
  });
  clearRankedMatchmakingMock.mockClear();
  startSessionMock.mockClear();
  setGameStageMock.mockClear();
  useAuthStoreMock.mockReset();
  for (const k of Object.keys(socketHandlers)) delete socketHandlers[k];
  socketStub.connected = true;
  seedAuth();
  seedRealtime();
});

afterEach(() => {
  vi.useRealTimers();
});

// Import after all mocks are registered.
import { AppShell } from '../AppShell';
import { peekPostAuthRedirect } from '@/lib/auth/postAuthRedirect';
import { useAuthPromptStore } from '@/stores/authPrompt.store';
import { useImmersiveStore } from '@/stores/immersive.store';

function renderShell(children: React.ReactNode = <div data-testid="page-children">Page</div>) {
  return render(<AppShell>{children}</AppShell>);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('AppShell — children + chrome', () => {
  it.each(['anonymous'] as const)('does not load member invitations or notifications for %s guests', (status) => {
    seedAuth({ status, user: null });
    renderShell();
    expect(screen.queryByTestId('friends-launcher')).not.toBeInTheDocument();
    expect(screen.queryByTestId('challenge-invite-prompt')).not.toBeInTheDocument();
    expect(screen.queryByTestId('notifications')).not.toBeInTheDocument();
  });
});

describe('AppShell — a menu tap before the account has loaded', () => {
  const SESSION = 'sb-test-auth-token';
  const SAVED = JSON.stringify({ user: { id: 'u1' } });
  // True when the tap may go on to the tab, false when the guest guard keeps it and asks to sign in.
  const tapFriends = (keys = {}, href = '/social') => {
    useAuthPromptStore.getState().close();
    renderShell();
    let goesOn = false;
    const seen = (event: MouseEvent) => { goesOn = !event.defaultPrevented; event.preventDefault(); };
    window.addEventListener('click', seen, { once: true });
    const link = document.querySelector('nav a[href="/social"]')!;
    link.setAttribute('href', href);
    fireEvent.click(link, keys);
    window.removeEventListener('click', seen);
    return goesOn;
  };
  afterEach(() => { localStorage.removeItem(SESSION); useAuthPromptStore.setState({ isOpen: false, earlyTap: null }); });

  it('takes a member with a saved sign-in to the tab', () => {
    localStorage.setItem(SESSION, SAVED);
    seedAuth({ status: 'loading', user: null });
    expect(tapFriends()).toBe(true);
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
    expect(useAuthPromptStore.getState().earlyTap).toEqual({ path: '/social', intent: 'social' });
  });

  it.each([
    ['opened in a new tab', { metaKey: true }, '/social'],
    ['to another site', {}, 'https://example.com/quizball'],
  ])('leaves this tab where it is for a link %s', (_, keys, href) => {
    localStorage.setItem(SESSION, SAVED);
    seedAuth({ status: 'loading', user: null });
    expect(tapFriends(keys, href)).toBe(true);
    expect(useAuthPromptStore.getState().earlyTap).toBeNull();
  });

  it('keeps the first tap when a link is then opened in a new tab', () => {
    localStorage.setItem(SESSION, SAVED);
    seedAuth({ status: 'loading', user: null });
    tapFriends();
    const stop = (event: MouseEvent) => event.preventDefault();
    window.addEventListener('click', stop, { once: true });
    fireEvent.click(document.querySelector('nav a[href="/store"]')!, { ctrlKey: true });
    expect(useAuthPromptStore.getState().earlyTap?.path).toBe('/social');
  });

  it.each([['/leaderboard', '/leaderboard'], ['/ka', undefined]])('after a tap on %s remembers %s', (href, kept) => {
    localStorage.setItem(SESSION, SAVED);
    seedAuth({ status: 'loading', user: null });
    useAuthPromptStore.getState().setEarlyTap({ path: '/social', intent: 'social' });
    expect(tapFriends({}, href)).toBe(true);
    expect(useAuthPromptStore.getState().earlyTap?.path).toBe(kept);
  });

  it('leaves a visitor on their way to an open page', () => {
    seedAuth({ status: 'loading', user: null });
    expect(tapFriends({}, '/events')).toBe(true);
    expect(useAuthPromptStore.getState()).toMatchObject({ isOpen: false, earlyTap: null });
  });

  it('lets a visitor open our Discord without signing in', () => {
    seedAuth({ status: 'anonymous', user: null });
    expect(tapFriends({}, 'https://discord.gg/EFQQYqg2GY')).toBe(true);
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
  });

  it('follows the last tab tapped', () => {
    localStorage.setItem(SESSION, SAVED);
    seedAuth({ status: 'loading', user: null });
    tapFriends();
    const stop = (event: MouseEvent) => event.preventDefault();
    window.addEventListener('click', stop, { once: true });
    fireEvent.click(document.querySelector('nav a[href="/events"]')!);
    expect(useAuthPromptStore.getState().earlyTap?.path).toBe('/events');
  });

  it('asks a visitor whose saved sign-in cannot be read', () => {
    localStorage.setItem(SESSION, '{}');
    seedAuth({ status: 'loading', user: null });
    expect(tapFriends()).toBe(false);
    expect(useAuthPromptStore.getState().isOpen).toBe(true);
  });

  it.each(['loading', 'anonymous'] as const)('asks a visitor without one to sign in (%s)', (status) => {
    seedAuth({ status, user: null });
    expect(tapFriends()).toBe(false);
    expect(useAuthPromptStore.getState().isOpen).toBe(true);
  });

  it('asks to sign in once the saved sign-in turned out to be over', () => {
    localStorage.setItem(SESSION, SAVED);
    seedAuth({ status: 'anonymous', user: null });
    expect(tapFriends()).toBe(false);
    expect(useAuthPromptStore.getState().isOpen).toBe(true);
  });
});

describe('AppShell — Friends tab badge', () => {
  it('adds unread friend messages to friend requests', async () => {
    socketStub.emitWithAck.mockResolvedValueOnce({
      ok: true,
      friends: [
        { friendId: 'a', status: 'online', unread: { count: 3, last: 'again' } },
        { friendId: 'b', status: 'offline' },
      ],
    });
    pathnameMock.mockReturnValue('/play');
    renderShell();
    await waitFor(() => expect(screen.getByTestId('sidebar')).toHaveAttribute('data-social-badge', '5'));
  });
});

describe('AppShell — floating friends', () => {
  it('ships switched off in this release', async () => {
    const actual = await vi.importActual<typeof import('@/components/layout/app-shell/appShell.helpers')>('@/components/layout/app-shell/appShell.helpers');
    expect(actual.FRIENDS_LAUNCHER_RELEASED).toBe(false);
  });
  it('stays hidden while the launcher is not released', () => {
    launcher.released = false;
    try {
      pathnameMock.mockReturnValue('/play');
      renderShell();
      expect(screen.queryByTestId('friends-launcher')).not.toBeInTheDocument();
    } finally {
      launcher.released = true;
    }
  });
  it('keeps the chat panel for the Friends page Message button while the launcher is not released', async () => {
    launcher.released = false;
    try {
      pathnameMock.mockReturnValue('/social');
      renderShell();
      expect(await screen.findByTestId('friends-launcher')).toHaveAttribute('data-chat-only', 'true');
    } finally {
      launcher.released = true;
    }
  });
  it('mounts the full launcher, not chat-only, once released', async () => {
    pathnameMock.mockReturnValue('/social');
    renderShell();
    expect(await screen.findByTestId('friends-launcher')).toHaveAttribute('data-chat-only', 'false');
  });
  it.each(['/play', '/social', '/play/friend', '/profile/alpha', '/leaderboard', '/settings', '/store', '/collection', '/events', '/daily/challenges'])('mounts one launcher on %s', async (path) => {
    pathnameMock.mockReturnValue(path);
    renderShell();
    expect(await screen.findByTestId('friends-launcher')).toHaveTextContent('self-user 2');
  });
  it.each(['/game', '/play/game/kick-off', '/daily/challenges/test', '/missing-xi', '/sky-shot', '/football-draft', '/en/games/auction'])('excludes %s', (path) => {
    pathnameMock.mockReturnValue(path);
    renderShell();
    expect(screen.queryByTestId('friends-launcher')).not.toBeInTheDocument();
  });
  it('removes the launcher during a live takeover without a route change', async () => {
    pathnameMock.mockReturnValue('/events');
    const { enter, leave } = useImmersiveStore.getState();
    enter();
    try {
      const { unmount } = renderShell();
      expect(screen.queryByTestId('friends-launcher')).not.toBeInTheDocument();
      unmount();
    } finally {
      leave();
    }
    renderShell();
    expect(await screen.findByTestId('friends-launcher')).toBeInTheDocument();
  });
  it('supports waiting rooms and hides when play begins', async () => {
    pathnameMock.mockReturnValue('/friend/room/ROOM1');
    seedRealtime({ lobby: { status: 'waiting', hostUserId: 'self-user', members: [{ userId: 'self-user' }] } });
    const {unmount} = renderShell();
    expect(await screen.findByTestId('friends-launcher')).toBeInTheDocument();
    unmount();
    seedRealtime({ lobby: { status: 'active', members: [] } });
    renderShell();
    expect(screen.queryByTestId('friends-launcher')).not.toBeInTheDocument();
  });
});

describe('AppShell — lobby banner', () => {
  it('hides a stale lobby banner when the current auth user is not a member', () => {
    pathnameMock.mockReturnValue('/leaderboard');
    seedRealtime({
      lobby: {
        status: 'waiting',
        mode: 'friendly',
        inviteCode: 'OLD123',
        lobbyId: 'L-old',
        displayName: 'Other Account Lobby',
        members: [{ userId: 'old-user' }],
      },
    });
    renderShell();
    expect(screen.queryByText(/appShell.stillInLobby/)).not.toBeInTheDocument();
  });
});

describe('AppShell — rejoin / completed / forfeit / draft banners', () => {
  it('falls back to active-match banner when match exists with no finalResults', () => {
    pathnameMock.mockReturnValue('/leaderboard');
    seedRealtime({
      match: {
        matchId: 'M2',
        mode: 'friendly',
        opponent: { id: 'opp', username: 'Friend', avatarUrl: null },
        finalResults: null,
      },
    });
    renderShell();
    expect(screen.getAllByText(/appShell.matchStillActiveAgainst/).length).toBeGreaterThan(0);
  });

  it('hides the rejoin banner while forfeit is pending for that active match', () => {
    pathnameMock.mockReturnValue('/leaderboard');
    seedRealtime({
      match: {
        matchId: 'M5',
        mode: 'ranked',
        opponent: { id: 'opp', username: 'Opp', avatarUrl: null },
        finalResults: null,
      },
      forfeitPending: { matchId: 'M5', reason: 'self_forfeit', message: 'Finalizing' },
    });
    renderShell();
    expect(screen.getAllByText('forfeit.matchForfeited').length).toBeGreaterThan(0);
    expect(screen.queryByText(/appShell.matchStillActiveAgainst/)).not.toBeInTheDocument();
    expect(screen.queryByText(/appShell.forfeit/)).not.toBeInTheDocument();
  });

  it('hides the rejoin banner while a lobby room is handing off to an active match', () => {
    pathnameMock.mockReturnValue('/friend/room/ROOM1');
    seedRealtime({
      match: {
        matchId: 'M-HANDOFF',
        mode: 'friendly',
        opponent: { id: 'opp', username: 'Opp', avatarUrl: null },
        finalResults: null,
      },
      sessionState: {
        state: 'IN_WAITING_LOBBY',
        waitingLobbyId: 'L1',
      },
    });
    renderShell();
    expect(screen.queryByText(/appShell.matchStillActiveAgainst/)).not.toBeInTheDocument();
    expect(screen.queryByText(/appShell.rejoinMatch/)).not.toBeInTheDocument();
    expect(screen.queryByText(/appShell.forfeit/)).not.toBeInTheDocument();
  });

  it('shows party-dropout banner and hides rejoin for the dropped match', () => {
    pathnameMock.mockReturnValue('/leaderboard');
    seedRealtime({
      match: {
        matchId: 'P1',
        mode: 'friendly',
        opponent: { id: 'opp', username: 'Opp', avatarUrl: null },
        finalResults: null,
      },
      partyDropout: { matchId: 'P1', reason: 'disconnect_timeout', message: 'You left this quiz' },
    });
    renderShell();
    expect(screen.getAllByText('appShell.partyQuizLeft').length).toBeGreaterThan(0);
    expect(screen.getAllByText('You left this quiz').length).toBeGreaterThan(0);
    expect(screen.queryByText(/appShell.matchStillActiveAgainst/)).not.toBeInTheDocument();
  });
});

describe('AppShell — banner callbacks fire the right store / socket actions', () => {
  it('rejoin banner → handleRejoinMatch emits match:rejoin and routes to /game', () => {
    pathnameMock.mockReturnValue('/leaderboard');
    const clearRejoin = vi.fn();
    seedRealtime({
      rejoinMatch: {
        matchId: 'M1',
        mode: 'ranked',
        opponent: { id: 'opp', username: 'Opp', avatarUrl: null },
        remainingReconnects: 2,
      },
      clearRejoinAvailable: clearRejoin,
    });
    renderShell();
    // The desktop banner button label is appShell.rejoinMatch
    const rejoinButtons = screen.getAllByText(/appShell.rejoinMatch/);
    fireEvent.click(rejoinButtons[0]);
    expect(startSessionMock).toHaveBeenCalledTimes(1);
    expect(setGameStageMock).toHaveBeenCalledWith('playing');
    expect(socketEmitMock).toHaveBeenCalledWith('match:rejoin', { matchId: 'M1' });
    expect(clearRejoin).toHaveBeenCalledTimes(1);
    expect(routerPushMock).toHaveBeenCalledWith('/game');
  });

  it('auto-rejoins without a click when the server confirms a live match for this session', () => {
    pathnameMock.mockReturnValue('/play');
    const clearRejoin = vi.fn();
    seedRealtime({
      rejoinMatch: {
        matchId: 'M-AUTO',
        mode: 'ranked',
        opponent: { id: 'opp', username: 'Opp', avatarUrl: null },
        remainingReconnects: 2,
      },
      sessionState: { state: 'IN_ACTIVE_MATCH', activeMatchId: 'M-AUTO' },
      clearRejoinAvailable: clearRejoin,
    });
    renderShell();
    expect(startSessionMock).toHaveBeenCalledTimes(1);
    expect(setGameStageMock).toHaveBeenCalledWith('playing');
    expect(socketEmitMock).toHaveBeenCalledWith('match:rejoin', { matchId: 'M-AUTO' });
    expect(clearRejoin).toHaveBeenCalledTimes(1);
    expect(routerPushMock).toHaveBeenCalledWith('/game');
  });

  it('does NOT auto-rejoin when the session state does not confirm the active match', () => {
    pathnameMock.mockReturnValue('/play');
    seedRealtime({
      rejoinMatch: {
        matchId: 'M-NOSESSION',
        mode: 'ranked',
        opponent: { id: 'opp', username: 'Opp', avatarUrl: null },
        remainingReconnects: 2,
      },
      sessionState: null,
    });
    renderShell();
    expect(socketEmitMock).not.toHaveBeenCalledWith('match:rejoin', { matchId: 'M-NOSESSION' });
    expect(routerPushMock).not.toHaveBeenCalledWith('/game');
    // The manual rejoin banner is still offered.
    expect(screen.getAllByText(/appShell.rejoinMatch/).length).toBeGreaterThan(0);
  });

  it('does NOT auto-rejoin a match the user intentionally left', () => {
    pathnameMock.mockReturnValue('/play');
    seedRealtime({
      rejoinMatch: {
        matchId: 'M-LEFT',
        mode: 'ranked',
        opponent: { id: 'opp', username: 'Opp', avatarUrl: null },
        remainingReconnects: 2,
      },
      sessionState: { state: 'IN_ACTIVE_MATCH', activeMatchId: 'M-LEFT' },
      autoRejoinSuppressedMatchId: 'M-LEFT',
    });
    renderShell();
    expect(socketEmitMock).not.toHaveBeenCalledWith('match:rejoin', { matchId: 'M-LEFT' });
    expect(routerPushMock).not.toHaveBeenCalledWith('/game');
  });

  it('rejoin banner forfeit button → emits match:forfeit', () => {
    pathnameMock.mockReturnValue('/leaderboard');
    const setForfeitPending = vi.fn();
    seedRealtime({
      rejoinMatch: {
        matchId: 'MX',
        mode: 'ranked',
        opponent: { id: 'opp', username: 'Opp', avatarUrl: null },
        remainingReconnects: 0,
      },
      setForfeitPending,
    });
    renderShell();
    const buttons = screen.getAllByText(/appShell.forfeit/);
    fireEvent.click(buttons[0]);
    expect(setForfeitPending).toHaveBeenCalledWith({
      matchId: 'MX',
      reason: 'self_forfeit',
      message: 'forfeit.finalizingResult',
    });
    expect(socketEmitMock).toHaveBeenCalledWith('match:forfeit', { matchId: 'MX' });
  });

  it('can leave two different waiting rooms in one shell without reloading', async () => {
    pathnameMock.mockReturnValue('/leaderboard');
    const reset = vi.fn();
    seedRealtime({
      lobby: {
        status: 'waiting',
        mode: 'friendly',
        inviteCode: 'ROOM2',
        lobbyId: 'L1',
        displayName: 'L',
        members: [{ userId: 'self-user' }],
      },
      reset,
    });
    const view = renderShell();
    const leaves = screen.getAllByText(/appShell.leave/);
    fireEvent.click(leaves[0]);
    expect(socketEmitMock).toHaveBeenCalledWith('lobby:leave', {
      correlationId: expect.any(String),
    }, expect.any(Function));
    await waitFor(() => {
      expect(reset).toHaveBeenCalled();
      expect(clearRankedMatchmakingMock).toHaveBeenCalled();
    });
    seedRealtime({
      lobby: {
        status: 'waiting', mode: 'friendly', inviteCode: 'ROOM3', lobbyId: 'L2',
        displayName: 'Second', members: [{ userId: 'self-user' }],
      },
      reset,
    });
    view.rerender(<AppShell>Second room</AppShell>);
    fireEvent.click(screen.getAllByText(/appShell.leave/)[0]);
    await waitFor(() => expect(reset).toHaveBeenCalledTimes(2));
    expect(socketEmitMock.mock.calls.filter(([event]) => event === 'lobby:leave')).toHaveLength(2);
  });

  it('completed-match banner View Results → routes to /game with finalResults stage', () => {
    pathnameMock.mockReturnValue('/leaderboard');
    seedRealtime({
      match: {
        matchId: 'M9',
        mode: 'friendly',
        variant: 'friendly_possession',
        opponent: { id: 'opp', username: 'Winner', avatarUrl: null },
        finalResults: { winnerDecisionMethod: 'goals' },
      },
    });
    renderShell();
    const view = screen.getAllByText(/appShell.viewResults/);
    fireEvent.click(view[0]);
    expect(setGameStageMock).toHaveBeenCalledWith('finalResults');
    expect(routerPushMock).toHaveBeenCalledWith('/game');
  });

  it('draft banner Return to Draft → starts session with skipDraftShowdown and routes to /game', () => {
    pathnameMock.mockReturnValue('/leaderboard');
    seedRealtime({
      lobby: {
        status: 'active',
        mode: 'ranked',
        inviteCode: '',
        lobbyId: 'L4',
        displayName: 'L',
        members: [
          { userId: 'self-user', username: 'me', avatarUrl: null },
          { userId: 'opp', username: 'DraftOpp', avatarUrl: null },
        ],
      },
      draft: { state: 'in_progress' },
    });
    renderShell();
    const returns = screen.getAllByText(/appShell.returnToDraft/);
    fireEvent.click(returns[0]);
    expect(startSessionMock).toHaveBeenCalledTimes(1);
    const callArgs = startSessionMock.mock.calls[0][0] as Record<string, unknown>;
    expect(callArgs.mode).toBe('ranked');
    expect(callArgs.matchType).toBe('ranked');
    expect(callArgs.skipDraftShowdown).toBe(true);
    expect(setGameStageMock).toHaveBeenCalledWith('categoryBlocking');
    expect(routerPushMock).toHaveBeenCalledWith('/game');
  });
});

describe('AppShell — logout dialog wiring', () => {
  it('confirming the logout calls the auth store logout and routes home', async () => {
    const logoutSpy = vi.fn(async () => {});
    seedAuth({ logout: logoutSpy });
    renderShell();
    const logoutItems = screen.getAllByText(/accountMenu.logOut$/);
    fireEvent.click(logoutItems[0]);
    fireEvent.click(screen.getByTestId('logout-confirm'));
    // logout is async; wait a microtask for the await to settle.
    await Promise.resolve();
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(routerReplaceMock).toHaveBeenCalledWith('/play');
  });
});

describe('AppShell — Season 3 header', () => {
  // Loaded on demand by the shell: ready beforehand, so a busy machine cannot time these tests out.
  beforeAll(async () => { await import('@/components/layout/app-shell/NavbarAccountMenu'); });

  // Owner 12-21: the avatar, name and RP leave the header. Owner 12-27: Profile and Log out come back to it, behind a menu button.
  it('keeps coins, the bell and the account menu in both headers, away from Play too', async () => {
    config.season3 = true;
    try {
      pathnameMock.mockReturnValue('/leaderboard');
      renderShell();
      expect(await screen.findAllByRole('button', { name: 'accountMenu.open' })).toHaveLength(2);
      expect(screen.queryByTestId('avatar')).toBeNull();
      expect(screen.getAllByText('1,500').length).toBeGreaterThan(0);
      expect(screen.getAllByTestId('notifications').length).toBeGreaterThan(0);
    } finally {
      config.season3 = false;
    }
  });

  it('gives guests no account menu', async () => {
    config.season3 = true;
    try {
      seedAuth({ status: 'anonymous', user: null });
      pathnameMock.mockReturnValue('/play');
      renderShell();
      expect((await screen.findAllByRole('button', { name: 'welcome.signInTab' })).length).toBeGreaterThan(0);
      expect(screen.queryByRole('button', { name: 'accountMenu.open' })).toBeNull();
    } finally {
      config.season3 = false;
    }
  });

  it("a guest who signs in from the header comes back to the friend's day of that country", async () => {
    config.season3 = true;
    try {
      seedAuth({ status: 'anonymous', user: null });
      pathnameMock.mockReturnValue('/daily-grid');
      window.history.replaceState(null, '', '/daily-grid?dia=2027-01-08&c=tr');
      renderShell();
      fireEvent.click((await screen.findAllByRole('button', { name: 'welcome.signInTab' }))[0]!);
      expect(peekPostAuthRedirect()).toBe('/daily-grid?dia=2027-01-08&c=tr');
      // They close the window on the sign-in page and press the header's button instead.
      cleanup();
      pathnameMock.mockReturnValue('/play');
      window.history.replaceState(null, '', `/play?signin=1&next=${encodeURIComponent('/horserace?dia=2027-01-08&c=tr')}`);
      renderShell();
      fireEvent.click((await screen.findAllByRole('button', { name: 'welcome.signInTab' }))[0]!);
      expect(peekPostAuthRedirect()).toBe('/horserace?dia=2027-01-08&c=tr');
      // From a page nobody returns to: nothing of that earlier sign-in is left either.
      cleanup();
      pathnameMock.mockReturnValue('/ranked2');
      renderShell();
      fireEvent.click((await screen.findAllByRole('button', { name: 'welcome.signInTab' }))[0]!);
      expect(peekPostAuthRedirect()).toBeNull();
    } finally {
      config.season3 = false;
      window.history.replaceState(null, '', '/');
    }
  });

  it("the header's sign-in opens also where the browser keeps nothing", async () => {
    config.season3 = true;
    const blocked = () => { throw new DOMException('blocked', 'SecurityError'); };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
    try {
      useAuthPromptStore.setState({ isOpen: false });
      seedAuth({ status: 'anonymous', user: null });
      pathnameMock.mockReturnValue('/play');
      renderShell();
      fireEvent.click((await screen.findAllByRole('button', { name: 'welcome.signInTab' }))[0]!);
      expect(useAuthPromptStore.getState().isOpen).toBe(true);
    } finally {
      vi.unstubAllGlobals();
      useAuthPromptStore.setState({ isOpen: false });
      config.season3 = false;
    }
  });

  it('drops the log-out question when another account takes over', async () => {
    config.season3 = true;
    try {
      pathnameMock.mockReturnValue('/play');
      const { rerender } = render(<AppShell><div /></AppShell>);
      fireEvent.click((await screen.findAllByText(/accountMenu.logOut$/))[0]);
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();
      seedAuth({ user: { ...defaultAuth.user!, id: 'someone-else' } });
      rerender(<AppShell><div /></AppShell>);
      expect(screen.queryByRole('alertdialog')).toBeNull();
    } finally {
      config.season3 = false;
    }
  });

  it('logs out from the menu only after the question is confirmed', async () => {
    config.season3 = true;
    try {
      const logoutSpy = vi.fn(async () => {});
      seedAuth({ logout: logoutSpy });
      pathnameMock.mockReturnValue('/store');
      renderShell();
      fireEvent.click((await screen.findAllByText(/accountMenu.logOut$/))[0]);
      expect(logoutSpy).not.toHaveBeenCalled();
      fireEvent.click(screen.getByTestId('logout-confirm'));
      await waitFor(() => expect(logoutSpy).toHaveBeenCalledTimes(1));
    } finally {
      config.season3 = false;
    }
  });

});

describe('AppShell — chrome details', () => {
  it('renders the navbar coins from the wallet query and no ticket pill', () => {
    renderShell();
    expect(screen.getAllByText('1,500').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /ticket/i })).toBeNull();
  });
});
