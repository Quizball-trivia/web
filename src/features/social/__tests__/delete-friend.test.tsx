import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import userEvent from '@testing-library/user-event';

import { useRealtimeMatchStore } from '@/stores/realtimeMatch.store';
import type { LobbyState } from '@/lib/realtime/socket.types';
import { SocialScreen } from '../SocialScreen';
import { FixedLocaleProvider } from '@/contexts/LocaleContext';
import * as socialQueries from '@/lib/queries/social.queries';
import * as socialRepo from '@/lib/repositories/social.repo';

const { mockPush, mockSocket } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockSocket: {
    connected: true,
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  },
}));

// Mock toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

// Mock router
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  // LocaleContext calls usePathname() to derive the active SEO locale
  // (see src/contexts/LocaleContext.tsx). For this test we don't care
  // about the URL — anything non-localized falls back to "en".
  usePathname: () => '/',
}));

vi.mock('@/lib/realtime/socket-client', () => ({
  getSocket: () => mockSocket,
}));

vi.mock('@/lib/realtime/realtime-principal', () => ({
  useRealtimePrincipal: () => ({ kind: 'member', userId: 'me' }),
}));

// Mock queries
vi.mock('@/lib/queries/social.queries', () => ({
  useSocialFriends: vi.fn(),
  useFriendRequests: vi.fn(),
  useSocialSearch: vi.fn(),
  SEARCH_MIN_CHARS: 2,
}));

// Mock repository
vi.mock('@/lib/repositories/social.repo', () => ({
  createFriendRequest: vi.fn(),
  acceptFriendRequest: vi.fn(),
  declineFriendRequest: vi.fn(),
  removeFriend: vi.fn(),
}));

describe('Delete Friend Feature', () => {
  let queryClient: QueryClient;

  const mockFriend = {
    id: 'friend-id-123',
    nickname: 'TestFriend',
    avatarUrl: null,
    level: 15,
    friendStatus: 'friends' as const,
    ranked: null,
  };

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();
    useRealtimeMatchStore.setState(useRealtimeMatchStore.getInitialState());
    mockSocket.connected = true;
    mockSocket.on.mockReturnValue(mockSocket);
    mockSocket.off.mockReturnValue(mockSocket);

    // useSocialFriends returns SocialPlayer[] directly (not { friends: [...] })
    (socialQueries.useSocialFriends as ReturnType<typeof vi.fn>).mockReturnValue({
      data: [mockFriend],
      isLoading: false,
      isError: false,
    });

    (socialQueries.useFriendRequests as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { incoming: [], outgoing: [], incomingCount: 0 },
      isLoading: false,
      isError: false,
    });

    (socialQueries.useSocialSearch as ReturnType<typeof vi.fn>).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    });
  });

  function renderScreen() {
    return render(
      <QueryClientProvider client={queryClient}>
        <FixedLocaleProvider locale="en">
          <SocialScreen />
        </FixedLocaleProvider>
      </QueryClientProvider>,
    );
  }

  it('removes a friend only after confirming, from the more menu', async () => {
    const user = userEvent.setup();
    let finish!: (value: { success: true }) => void;
    vi.mocked(socialRepo.removeFriend).mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    renderScreen();

    const more = screen.getByRole('button', { name: 'More options for TestFriend' });
    await user.click(more);
    await user.click(await screen.findByRole('menuitem', { name: 'Remove friend' }));
    expect(await screen.findByText('Remove TestFriend from your friends?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(socialRepo.removeFriend).not.toHaveBeenCalled();

    await user.click(more);
    await user.click(await screen.findByRole('menuitem', { name: 'Remove friend' }));
    await user.click(await screen.findByRole('button', { name: 'Remove' }));
    expect(socialRepo.removeFriend).toHaveBeenCalledWith('friend-id-123');
    await waitFor(() => expect(more).toBeDisabled());
    await act(async () => finish({ success: true }));
    await waitFor(() => expect(more).not.toBeDisabled());
  });

  it('emits lobby challenge instead of navigating to profile', () => {
    renderScreen();
    fireEvent.click(screen.getByText('Challenge'));

    expect(mockSocket.emit).toHaveBeenCalledWith('lobby:challenge', {
      toUserId: 'friend-id-123',
      requireIdle: true,
    });
    expect(mockPush).not.toHaveBeenCalledWith('/profile/friend-id-123');
    expect(toast.info).toHaveBeenCalledWith('Creating challenge...');
  });

  function socketEvent(event: string, payload?: unknown) {
    const callback = mockSocket.on.mock.calls.findLast(([name]) => name === event)?.[1];
    expect(callback).toBeDefined();
    act(() => callback(payload));
  }

  it('invites into the current waiting room and returns the host to it', () => {
    useRealtimeMatchStore.setState({
      lobby: { hostUserId: 'me', lobbyId: 'room', mode: 'friendly', status: 'waiting', members: [] } as unknown as LobbyState,
    });
    renderScreen();
    fireEvent.click(screen.getByText('Challenge'));
    expect(mockSocket.emit).toHaveBeenCalledTimes(1);
    expect(mockSocket.emit).toHaveBeenCalledWith('lobby:invite_friend', {
      existingLobbyId: 'room', toUserId: mockFriend.id,
    });
    socketEvent('lobby:challenge_created', {
      lobbyId: 'room', toUserId: mockFriend.id, invitationId: 'invitation', inviteCode: 'ABC123',
    });
    expect(mockPush).toHaveBeenCalledWith('/friend/room/ABC123?source=challenge');
    expect(screen.getByText('Challenge').closest('button')).toBeDisabled();
  });

  it('clears a pending challenge on disconnect and allows a retry after reconnect', () => {
    renderScreen();
    const challenge = screen.getByText('Challenge').closest('button')!;
    fireEvent.click(challenge);
    expect(challenge).toBeDisabled();
    mockSocket.connected = false;
    socketEvent('disconnect');
    expect(useRealtimeMatchStore.getState().suppressLobbyBannerUntil).toBeNull();
    fireEvent.click(challenge);
    expect(mockSocket.emit).toHaveBeenCalledTimes(1);
    mockSocket.connected = true;
    fireEvent.click(challenge);
    expect(mockSocket.emit).toHaveBeenCalledTimes(2);
  });

  it('shows requests, then online and offline friends with what each one is doing', async () => {
    const player = (nickname: string) => ({ ...mockFriend, id: nickname, nickname });
    const [nika, gio, ana, luka, mariam, marko, dato, eka, lasha] = [
      'Nika', 'Gio', 'Ana', 'Luka', 'Mariam', 'Marko', 'Dato', 'Eka', 'Lasha',
    ].map(player);
    vi.mocked(socialQueries.useSocialFriends).mockReturnValue({
      data: [gio, nika, dato, eka, lasha],
      isSuccess: true,
    } as unknown as ReturnType<typeof socialQueries.useSocialFriends>);
    queryClient.setQueryData(['friend-activity', 'me'], [
      { friendId: 'Nika', status: 'online', idle: true, unread: { count: 2, last: 'again' } },
      { friendId: 'Gio', status: 'offline', lastSeenAt: Date.now() - 2 * 3_600_000, unread: { count: 12, last: 'game' } },
      { friendId: 'Dato', status: 'playing', stage: 'playing', mode: 'ranked', game: 'football_grid' },
      { friendId: 'Eka', status: 'hosting', game: 'friendly_possession', inviteCode: 'ROOM42' },
      { friendId: 'Lasha', status: 'online' },
    ]);
    vi.mocked(socialQueries.useFriendRequests).mockReturnValue({
      data: {
        incoming: [mariam, luka].map((user) => ({ requestId: user.id, user })),
        outgoing: [{ requestId: ana.id, user: ana }],
        incomingCount: 2,
      },
      isSuccess: true,
    } as unknown as ReturnType<typeof socialQueries.useFriendRequests>);
    vi.mocked(socialQueries.useSocialSearch).mockImplementation(
      (q) =>
        ({
          data:
            q === 'ma'
              ? [
                  { ...marko, friendStatus: 'none' },
                  { ...mariam, friendStatus: 'pending_received' },
                ]
              : q === 'ni'
                ? [{ ...nika, friendStatus: 'friends' }]
                : [],
        }) as unknown as ReturnType<typeof socialQueries.useSocialSearch>,
    );
    const { container } = renderScreen();
    const field = screen.getByRole('textbox', { name: /search by username/i });
    expect(screen.queryByRole('button', { name: 'Accept' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Friend requests/i, expanded: false }));
    expect(screen.getAllByRole('button', { name: 'Accept' })).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Online (4)' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Offline (1)' })).toBeInTheDocument();
    expect(container.textContent).toMatch(/Eka.*Lasha.*Dato.*Nika.*Gio/);
    expect(screen.getByText('Hosting a room · Kick Off')).toBeInTheDocument();
    expect(screen.getByText('Playing ranked · Football Tic-Tac-Toe')).toBeInTheDocument();
    expect(screen.getByText('Idle')).toBeInTheDocument();
    expect(screen.getByText('Last seen 2h ago')).toBeInTheDocument();
    expect(screen.getAllByText('Challenge')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Chat with Nika · 2' })).toHaveTextContent('2');
    expect(screen.getByRole('button', { name: 'Chat with Gio · 12' })).toHaveTextContent('9+');
    expect(screen.getByRole('button', { name: 'Chat with Lasha' })).not.toHaveTextContent(/\d/);
    expect(screen.getAllByTestId('friend-chat-unread')).toHaveLength(2);
    expect([...container.querySelectorAll('[data-presence]')].map((line) => line.getAttribute('data-presence'))).toEqual([
      'join',
      'online',
      'ranked',
      'idle',
      'offline',
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Join' }));
    expect(mockPush).toHaveBeenCalledWith('/friend/room/ROOM42?source=public_lobby');

    expect(screen.queryByText('Ana')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Sent Requests/i, expanded: false }));
    expect(screen.getByText('Ana')).toBeInTheDocument();

    fireEvent.change(field, { target: { value: 'ni' } });
    expect(screen.getByRole('heading', { name: 'Your friends' })).toBeInTheDocument();
    expect(screen.getAllByText('Nika')).toHaveLength(1);
    fireEvent.change(field, { target: { value: 'ma' } });
    expect(await screen.findByText('Marko')).toBeInTheDocument();
    expect(screen.queryByText('Ana')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(field).toHaveFocus();
    expect(screen.queryByText('Marko')).toBeNull();
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Gio')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Friend requests/i, expanded: true }));
    expect(screen.queryByRole('button', { name: 'Accept' })).toBeNull();
    fireEvent.change(field, { target: { value: 'ma' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Respond' }));
    expect(screen.getByRole('button', { name: /Friend requests/i, expanded: true })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Accept' })).toHaveLength(2);
  });

  it('never offers a challenge to a friend an older server marks as seated, and lists every offline friend', () => {
    const offline = Array.from({ length: 35 }, (_, i) => ({ ...mockFriend, id: 'off' + i, nickname: 'Away' + i }));
    vi.mocked(socialQueries.useSocialFriends).mockReturnValue({
      data: [mockFriend, ...offline],
      isSuccess: true,
    } as unknown as ReturnType<typeof socialQueries.useSocialFriends>);
    queryClient.setQueryData(['friend-activity', 'me'], [{ friendId: mockFriend.id, status: 'online', canInvite: false }]);
    renderScreen();
    expect(screen.getByText('In a lobby')).toBeInTheDocument();
    expect(screen.queryByText('Challenge')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Offline (35)' })).toBeInTheDocument();
    expect(screen.getByText('Away34')).toBeInTheDocument();
  });

  it('opens the friends panel chat from Message', () => {
    const opened = vi.fn();
    window.addEventListener('quizball:friend-chat', opened);
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Chat with TestFriend' }));
    expect((opened.mock.calls[0][0] as CustomEvent).detail).toBe('friend-id-123');
    window.removeEventListener('quizball:friend-chat', opened);
  });
});
