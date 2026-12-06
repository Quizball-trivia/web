import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';

import { SocialScreen } from '../SocialScreen';
import { LocaleProvider } from '@/contexts/LocaleContext';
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
        <LocaleProvider>
          <SocialScreen />
        </LocaleProvider>
      </QueryClientProvider>
    );
  }

  it('disables delete button while request is in progress', async () => {
    (socialRepo.removeFriend as ReturnType<typeof vi.fn>).mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve({ success: true }), 100);
        })
    );

    renderScreen();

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

    fireEvent.click(screen.getByText('Challenge'));

    expect(mockSocket.emit).toHaveBeenCalledWith('lobby:challenge', { toUserId: 'friend-id-123' });
    expect(mockPush).not.toHaveBeenCalledWith('/profile/friend-id-123');
    expect(toast.info).toHaveBeenCalledWith('Creating challenge...');
  });
});
