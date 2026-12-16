import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock the head-to-head query — the real one hits react-query + the API
// client. Returning `{ data: undefined }` keeps the "MATCH COMPLETE" label
// path (no h2h record yet). Per-test overrides drive the "N GAMES PLAYED"
// branch.
const useHeadToHeadMock = vi.fn().mockReturnValue({ data: undefined });
vi.mock('@/lib/queries/stats.queries', () => ({
  useHeadToHead: (...args: unknown[]) => useHeadToHeadMock(...args),
}));

// Pin analytics emits so we can assert "fire once on mount" semantics.
const trackMatchResultsViewedMock = vi.fn();
const trackLevelUpMock = vi.fn();
const trackDivisionPromotedMock = vi.fn();
vi.mock('@/lib/analytics/game-events', () => ({
  trackMatchResultsViewed: (...args: unknown[]) => trackMatchResultsViewedMock(...args),
  trackLevelUp: (...args: unknown[]) => trackLevelUpMock(...args),
  trackDivisionPromoted: (...args: unknown[]) => trackDivisionPromotedMock(...args),
}));

// Mock AchievementUnlockStrip — it does its own internal animation /
// store reads that would pull in unrelated mocks. We only need to verify
// it's rendered (not what it renders) for these regression tests.
vi.mock('@/components/match/AchievementUnlockStrip', () => ({
  AchievementUnlockStrip: ({ achievements }: { achievements: unknown[] }) => (
    <div data-testid="achievement-strip" data-count={achievements.length} />
  ),
}));

// Mock AvatarDisplay — it loads SVG assets through Next.js Image which
// vitest doesn't resolve. Stub it to a div so the layout still renders.
vi.mock('@/components/AvatarDisplay', () => ({
  AvatarDisplay: ({ size }: { size?: string }) => (
    <div data-testid="avatar" data-size={size} />
  ),
}));

import { RealtimeResultsScreen } from '../RealtimeResultsScreen';
import type { RankedMatchOutcomePayload } from '@/lib/realtime/socket.types';
import { queryKeys } from '@/lib/queries/queryKeys';
import type { FriendRequestsDTO, SocialPlayer } from '@/lib/queries/social.queries';

const SELF_ID = 'user-self';
const OPP_ID = 'user-opp';

function renderResults(overrides: Partial<Parameters<typeof RealtimeResultsScreen>[0]> = {}) {
  const onPlayAgain = vi.fn();
  const onMainMenu = vi.fn();
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  queryClient.setQueryData<SocialPlayer[]>(queryKeys.social.friends(), []);
  queryClient.setQueryData<FriendRequestsDTO>(queryKeys.social.requests(), {
    incoming: [],
    outgoing: [],
    incomingCount: 0,
  });
  const utils = render(
    <QueryClientProvider client={queryClient}>
      <RealtimeResultsScreen
        matchType="friendly"
        playerUsername="Player One"
        playerAvatar="avatar-1"
        opponentUsername="Opponent"
        opponentAvatar="avatar-2"
        playerScore={3}
        opponentScore={1}
        playerCorrect={9}
        opponentCorrect={5}
        totalQuestions={12}
        selfUserId={SELF_ID}
        opponentId={OPP_ID}
        onPlayAgain={onPlayAgain}
        onMainMenu={onMainMenu}
        {...overrides}
      />
    </QueryClientProvider>,
  );
  return { ...utils, onPlayAgain, onMainMenu, queryClient };
}

beforeEach(() => {
  useHeadToHeadMock.mockReturnValue({ data: undefined });
  trackMatchResultsViewedMock.mockClear();
  trackLevelUpMock.mockClear();
  trackDivisionPromotedMock.mockClear();
});

describe('RealtimeResultsScreen — result heading branches', () => {
  it('renders DEFEAT when finalWinnerId is the opponent', () => {
    renderResults({ finalWinnerId: OPP_ID, playerScore: 1, opponentScore: 3 });
    expect(screen.getByRole('heading', { level: 1, name: /defeat/i })).toBeInTheDocument();
  });

  it('renders DRAW when finalWinnerId is null (authoritative draw)', () => {
    renderResults({ finalWinnerId: null, playerScore: 2, opponentScore: 2 });
    expect(screen.getByRole('heading', { level: 1, name: /draw/i })).toBeInTheDocument();
  });

  it('renders a penalty-shootout draw with +10 RP, coins and no win/loss cues', async () => {
    renderResults({
      matchType: 'ranked',
      finalWinnerId: null,
      winnerDecisionMethod: 'draw',
      isDraw: true,
      playerScore: 3,
      opponentScore: 3,
      winStreakCount: 4,
      rankedOutcome: {
        isPlacement: false,
        byUserId: {
          [SELF_ID]: {
            userId: SELF_ID,
            oldRp: 1900,
            newRp: 1910,
            deltaRp: 10,
            coinsAwarded: 475,
            oldTier: 'Key Player',
            newTier: 'Key Player',
            placementStatus: 'placed',
            placementPlayed: 3,
            placementRequired: 3,
            isPlacement: false,
          },
          [OPP_ID]: {
            userId: OPP_ID,
            oldRp: 1900,
            newRp: 1910,
            deltaRp: 10,
            coinsAwarded: 475,
            oldTier: 'Key Player',
            newTier: 'Key Player',
            placementStatus: 'placed',
            placementPlayed: 3,
            placementRequired: 3,
            isPlacement: false,
          },
        },
      },
    });

    expect(screen.getByRole('heading', { level: 1, name: /^draw$/i })).toBeInTheDocument();
    expect(screen.getByText("Level after the penalties — it's a draw.")).toBeInTheDocument();
    expect(screen.getByText('+10')).toBeInTheDocument();
    // Coin chip counts up via AnimatedCounter after a 1.25s delay (1.1 + 0.15).
    expect(await screen.findByText('475', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.queryByTestId('win-streak-prompt')).not.toBeInTheDocument();
    expect(screen.queryByText(/one win can erase/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /defeat/i })).not.toBeInTheDocument();
  });

  it('renders Cancelled for cancelled no-contest results', () => {
    renderResults({
      matchType: 'ranked',
      finalWinnerId: null,
      winnerDecisionMethod: 'forfeit',
      cancelledNoContest: true,
      playerScore: 0,
      opponentScore: 0,
    });

    expect(screen.getByRole('heading', { level: 1, name: /cancelled/i })).toBeInTheDocument();
    expect(screen.getByText(/no contest/i)).toBeInTheDocument();
    expect(screen.getByRole('status', { name: /ranked ticket refunded/i })).toBeInTheDocument();
    expect(screen.getByText('+1')).toBeInTheDocument();
  });

  it('falls back to score comparison when finalWinnerId is undefined', () => {
    renderResults({ finalWinnerId: undefined, playerScore: 5, opponentScore: 2 });
    expect(screen.getByRole('heading', { level: 1, name: /victory/i })).toBeInTheDocument();
  });
});

describe('RealtimeResultsScreen — ranked vs friendly branching', () => {
  it('offers the opponent action for a ranked result only', () => {
    const ranked = renderResults({ matchType: 'ranked' });
    expect(screen.getByRole('button', { name: /add friend opponent/i })).toBeEnabled();
    ranked.unmount();
    const cancelled = renderResults({ matchType: 'ranked', cancelledNoContest: true });
    expect(screen.queryByRole('button', { name: /add friend/i })).toBeNull();
    cancelled.unmount();
    renderResults({ matchType: 'friendly' });
    expect(screen.queryByRole('button', { name: /add friend/i })).toBeNull();
  });

  const buildRankedOutcome = (
    overrides: Partial<RankedMatchOutcomePayload['byUserId'][string]> = {},
  ): RankedMatchOutcomePayload => ({
    isPlacement: false,
    byUserId: {
      [SELF_ID]: {
        userId: SELF_ID,
        oldRp: 1900,
        newRp: 1925,
        deltaRp: 25,
        oldTier: 'Key Player',
        newTier: 'Key Player',
        placementStatus: 'placed',
        placementPlayed: 3,
        placementRequired: 3,
        isPlacement: false,
        ...overrides,
      },
      [OPP_ID]: {
        userId: OPP_ID,
        oldRp: 1900,
        newRp: 1875,
        deltaRp: -25,
        oldTier: 'Key Player',
        newTier: 'Key Player',
        placementStatus: 'placed',
        placementPlayed: 3,
        placementRequired: 3,
        isPlacement: false,
      },
    },
  });

  it('shows the ranked RP card when matchType=ranked and a non-placement outcome arrives', () => {
    renderResults({
      matchType: 'ranked',
      finalWinnerId: SELF_ID,
      rankedOutcome: buildRankedOutcome(),
      preMatchRp: 1900,
    });
    // The RP card renders the delta as a standalone chip ("+25") next to
    // the animated RP counter (starts at oldRp, animates to newRp).
    expect(screen.getByText('+25')).toBeInTheDocument();
  });
});
