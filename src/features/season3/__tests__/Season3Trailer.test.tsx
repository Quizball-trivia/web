import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Season3Trailer } from '../Season3Trailer';

const fixture = vi.hoisted(() => ({
  desktop: true, status: 'authenticated', match: false, claim: vi.fn(), track: vi.fn(),
}));
vi.mock('@/hooks/useIsDesktop', () => ({ useIsDesktop: () => fixture.desktop }));
vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (select: (s: unknown) => unknown) => select({ status: fixture.status, user: { id: 'member' } }),
}));
vi.mock('@/stores/realtimeMatch.store', () => ({ useRealtimeMatchStore: () => fixture.match }));
vi.mock('@/stores/auctionActiveMatch.store', () => ({ useAuctionActiveMatchStore: () => false }));
vi.mock('@/lib/posthog', () => ({ trackEvent: fixture.track }));
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ t: (key: string) => key }) }));
vi.mock('../trailer', () => ({
  claimTrailer: fixture.claim, trailerAssets: 'https://example.org', trailerEnds: Date.parse('2026-12-20T20:00:00Z'),
}));

async function settle() {
  await act(async () => { await vi.advanceTimersByTimeAsync(1800); });
}

describe('Season 3 trailer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T10:00:00Z'));
    fixture.status = 'authenticated';
    fixture.desktop = true;
    fixture.match = false;
    fixture.claim.mockResolvedValue(true);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('shows only a poster, allows a skip, then plays Full HD from the banner', async () => {
    render(<Season3Trailer />);
    await settle();
    expect(fixture.claim).toHaveBeenCalledWith('member');
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(document.querySelector('video')).toBeNull();
    fireEvent.click(screen.getByText('season3Trailer.later'));
    expect(fixture.track).toHaveBeenCalledWith('season3_trailer_skip', expect.objectContaining({ source: 'popup' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /season3Trailer.watch/ }));
    const video = document.querySelector('video')!;
    expect(video.src).toContain('teaser-1080-v1.mp4');
    expect(fixture.track).toHaveBeenCalledWith('season3_trailer_click', expect.objectContaining({ source: 'banner' }));
    fireEvent.error(video);
    fireEvent.click(screen.getByText('common.tryAgain'));
    expect(document.querySelector('video')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.querySelector('video')).toBeNull();
  });

  it('reports a start and each playback milestone once, even after pause and resume', async () => {
    render(<Season3Trailer />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /season3Trailer.watch/ }));
    const video = document.querySelector('video')!;
    Object.defineProperty(video, 'duration', { value: 53 });
    let secondsPlayed = 0;
    Object.defineProperty(video, 'played', { value: { length: 1, start: () => 0, end: () => secondsPlayed } });
    fireEvent.playing(video);
    fireEvent.playing(video);
    video.currentTime = 53;
    fireEvent.timeUpdate(video);
    fireEvent.ended(video);
    expect(fixture.track.mock.calls.flatMap(([, p]) => p.percent ?? [])).toEqual([]);
    for (const seconds of [1, 14, 14, 27, 41, 47]) {
      secondsPlayed = seconds;
      video.currentTime = seconds;
      fireEvent.timeUpdate(video);
    }
    secondsPlayed = 53;
    fireEvent.ended(video);
    expect(fixture.track.mock.calls.filter(([e]) => e === 'season3_trailer_started')).toHaveLength(1);
    expect(fixture.track.mock.calls.flatMap(([, p]) => p.percent ?? [])).toEqual([25, 50, 75, 100]);
    expect(fixture.track).toHaveBeenCalledWith('season3_trailer_completed', expect.objectContaining({ source: 'popup' }));
  });

  it.each(['anonymous', 'authenticated'])('leaves only the banner for a returning %s visitor', async status => {
    fixture.status = status;
    fixture.claim.mockResolvedValue(false);
    render(<Season3Trailer />);
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button')).toBeVisible();
    expect(fixture.claim).toHaveBeenCalledTimes(status === 'anonymous' ? 0 : 1);
  });

  it.each(['anonymous', 'authenticated'])('keeps mobile %s visits out of the trailer campaign', async status => {
    fixture.status = status;
    fixture.desktop = false;
    const { rerender } = render(<Season3Trailer />);
    await settle();
    expect(screen.queryByRole('button')).toBeNull();
    expect(fixture.claim).not.toHaveBeenCalled();
    expect(fixture.track).not.toHaveBeenCalled();
    fixture.desktop = true;
    rerender(<Season3Trailer />);
    expect(screen.getByRole('button')).toBeVisible();
  });

  it('does not interrupt a match or show a stale launch date after midnight in Tbilisi', async () => {
    fixture.match = true;
    const { rerender } = render(<Season3Trailer />);
    await settle();
    expect(screen.queryByRole('button')).toBeNull();
    fixture.match = false;
    vi.setSystemTime(new Date('2026-12-20T20:00:00Z'));
    fireEvent(document, new Event('visibilitychange'));
    rerender(<Season3Trailer />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(fixture.claim).not.toHaveBeenCalled();
  });
});
