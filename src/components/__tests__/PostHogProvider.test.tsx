import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const navigationMocks = vi.hoisted(() => ({
  pathname: '/game',
  searchParams: new URLSearchParams(),
}));

const analyticsMocks = vi.hoisted(() => ({
  consumeExitToPlayPending: vi.fn(),
  trackExitToPlayLanded: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => navigationMocks.pathname,
  useSearchParams: () => navigationMocks.searchParams,
}));

vi.mock('posthog-js', () => ({
  default: {
    capture: vi.fn(),
  },
}));

vi.mock('@/lib/analytics/game-events', () => analyticsMocks);

const recordingMocks = vi.hoisted(() => ({
  startSessionRecording: vi.fn(),
  stopSessionRecording: vi.fn(),
}));

const campaignAttributionMocks = vi.hoisted(() => ({
  hasRecentCampaignAttribution: vi.fn(() => false),
}));

vi.mock('@/lib/posthog', () => recordingMocks);
vi.mock('@/features/campaign-quiz/campaignAttribution', () => campaignAttributionMocks);

import { PostHogPageView } from '../PostHogProvider';

describe('PostHogPageView', () => {
  beforeEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    navigationMocks.pathname = '/game';
    navigationMocks.searchParams = new URLSearchParams();
    campaignAttributionMocks.hasRecentCampaignAttribution.mockReturnValue(false);
  });

  it.each(['/en/football-quiz/liverpool'])('starts delayed recording on %s', async (path) => {
    vi.useFakeTimers();
    navigationMocks.pathname = path;

    render(<PostHogPageView />);

    expect(recordingMocks.startSessionRecording).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(recordingMocks.startSessionRecording).toHaveBeenCalled();
    expect(recordingMocks.stopSessionRecording).not.toHaveBeenCalled();
  });

  it('stops session recording everywhere else', async () => {
    navigationMocks.pathname = '/play';

    render(<PostHogPageView />);

    await waitFor(() => {
      expect(recordingMocks.stopSessionRecording).toHaveBeenCalled();
    });
    expect(recordingMocks.startSessionRecording).not.toHaveBeenCalled();
  });

  it('does not record lookalike or non-locale football-quiz paths', async () => {
    for (const path of ['/en/football-quiz-tips', '/foo/football-quiz', '/en/xfootball-quiz']) {
      navigationMocks.pathname = path;

      render(<PostHogPageView />);

      await waitFor(() => {
        expect(recordingMocks.stopSessionRecording).toHaveBeenCalled();
      });
      expect(recordingMocks.startSessionRecording).not.toHaveBeenCalled();
      vi.clearAllMocks();
    }
  });
});
