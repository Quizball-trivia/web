import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';

import { SocialScreen } from '../SocialScreen';
import { FixedLocaleProvider } from '@/contexts/LocaleContext';
import * as socialQueries from '@/lib/queries/social.queries';
import * as socialRepo from '@/lib/repositories/social.repo';

const { mockPush, mockSocket } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockSocket: {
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

  it('shows requests and online friends first, then restores expanded sections after search', async () => {
    const player = (nickname: string) => ({ ...mockFriend, id: nickname, nickname });
    const [nika, gio, ana, luka, mariam, marko] = ['Nika', 'Gio', 'Ana', 'Luka', 'Mariam', 'Marko'].map(
      player,
    );
    vi.mocked(socialQueries.useSocialFriends).mockReturnValue({
      data: [gio, nika],
      isSuccess: true,
    } as unknown as ReturnType<typeof socialQueries.useSocialFriends>);
    queryClient.setQueryData(['friend-activity', null], [{ friendId: 'Nika', status: 'online' }]);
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
