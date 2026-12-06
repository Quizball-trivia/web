import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/stores/auth.store';
import { AuctionTrainingScreen } from '../AuctionTrainingScreen';
import { AUCTION_TRAINING_SEARCH_MS } from '../data/auctionTrainingScript';

const trackEvent = vi.fn();
vi.mock('@/lib/posthog', () => ({
  registerAccessType: vi.fn(), trackEvent: (...args: unknown[]) => trackEvent(...args) }));
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));
vi.mock('@/contexts/PlayerContext', () => ({ usePlayer: () => ({ player: { username: 'Taz', avatar: 'avatar-1' } }) }));
vi.mock('@/hooks/usePlayerAvatar', () => ({ usePlayerAvatar: () => ({ avatarUrl: '', avatarCustomization: null, username: 'Taz' }) }));
vi.mock('@/hooks/useIsDesktop', () => ({ useIsDesktop: () => false }));

const tick = async (ms: number) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
const gotIt = () => act(() => { fireEvent.click(screen.getByText('training.gotIt')); });
const tooltip = (title: string) => screen.queryByText(title);

describe('AuctionTrainingScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    trackEvent.mockClear();
    useAuthStore.setState({ status: 'authenticated', user: { id: 'user-1' } } as never);
  });
  afterEach(() => vi.useRealTimers());

  it('survives StrictMode effect replay: the search still resolves after GOT IT', async () => {
    render(<StrictMode><AuctionTrainingScreen onComplete={vi.fn()} /></StrictMode>);
    gotIt();
    await tick(AUCTION_TRAINING_SEARCH_MS);
    expect(tooltip('training.tipAuctionShowdownTitle')).toBeInTheDocument();
  });

  it('labels the guest seat and marks the guest slot on skip', () => {
    useAuthStore.setState({ status: 'unauthenticated', user: null } as never);
    const onComplete = vi.fn();
    render(<AuctionTrainingScreen onComplete={onComplete} variant="guest" />);
    expect(trackEvent).toHaveBeenCalledWith('training_started', { game: 'auction', access: 'guest' });
    act(() => { fireEvent.click(screen.getByText('training.skipTraining')); });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(JSON.parse(localStorage.getItem('quizball_training_auction_complete') ?? 'null')).toEqual({ guest: true });
  });
});
