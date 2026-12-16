import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';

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

  it('disables delete button while request is in progress', async () => {
    (socialRepo.removeFriend as ReturnType<typeof vi.fn>).mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve({ success: true }), 100);
        }),
    );

    renderScreen();
    expect(screen.queryByText('Challenge')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Friends.*1/i, expanded: false }));

    const deleteButton = screen.getAllByRole('button').find((btn) => btn.title === 'Remove friend');
    expect(deleteButton).not.toBeDisabled();

    fireEvent.click(deleteButton!);

    await waitFor(() => {
      expect(deleteButton).toBeDisabled();
    });
    await waitFor(() => {
      expect(deleteButton).not.toBeDisabled();
    });
  });

  it('emits lobby challenge instead of navigating to profile', () => {
    renderScreen();
    expect(screen.queryByText('Challenge')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Friends.*1/i, expanded: false }));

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
    fireEvent.click(screen.getByRole('button', { name: /Friends.*1/i, expanded: false }));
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
    fireEvent.click(screen.getByRole('button', { name: /Friends.*1/i, expanded: false }));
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

  it('shows requests and online friends first, then restores expanded sections after search', async () => {
    const player = (nickname: string) => ({ ...mockFriend, id: nickname, nickname });
    const [nika, gio, ana, luka, mariam, marko] = ['Nika', 'Gio', 'Ana', 'Luka', 'Mariam', 'Marko'].map(
      player,
    );
    vi.mocked(socialQueries.useSocialFriends).mockReturnValue({
      data: [gio, nika],
      isSuccess: true,
    } as unknown as ReturnType<typeof socialQueries.useSocialFriends>);
    queryClient.setQueryData(['friend-activity', 'me'], [{ friendId: 'Nika', status: 'online' }]);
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
              : [],
        }) as unknown as ReturnType<typeof socialQueries.useSocialSearch>,
    );
    const { container } = renderScreen();
    const field = screen.getByRole('textbox', { name: /search by username/i });
    expect(screen.getAllByRole('button', { name: 'Accept' })).toHaveLength(2);
    expect(screen.queryByText('Ana')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Sent Requests/i, expanded: false }));
    fireEvent.click(screen.getByRole('button', { name: /Friends.*2/i, expanded: false }));
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(container.textContent).toMatch(/Nika.*Gio/);
    fireEvent.change(field, { target: { value: 'ma' } });
    expect(await screen.findByText('Marko')).toBeInTheDocument();
    expect(screen.queryByText('Ana')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(field).toHaveFocus();
    expect(screen.queryByText('Marko')).toBeNull();
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Gio')).toBeInTheDocument();
  });
});
