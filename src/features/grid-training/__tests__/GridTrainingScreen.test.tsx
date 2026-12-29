import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/stores/auth.store';
import { GridTrainingScreen } from '../GridTrainingScreen';
import { GRID_TRAINING_MATCHED_MS, GRID_TRAINING_SEARCH_MS } from '../data/gridTrainingScript';

// The training search runs without a live locker or an authenticated API.
vi.mock('@/features/stadiums/HomeStadiumBackdrop', () => ({ HomeStadiumBackdrop: () => null }));
vi.mock('@/features/play-redesign/cosmetics/quizMatchItems', () => ({
  useMyCosmetics: () => ({ celebration: 'classic' }),
}));
const trackEvent = vi.fn();
vi.mock('@/lib/posthog', () => ({
  registerAccessType: vi.fn(), trackEvent: (...args: unknown[]) => trackEvent(...args) }));
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));
vi.mock('@/contexts/PlayerContext', () => ({ usePlayer: () => ({ player: { username: 'Taz', avatar: 'avatar-1', level: 3 } }) }));
vi.mock('@/lib/football-grid/typeahead', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/football-grid/typeahead')>();
  return { ...actual, loadGridTypeaheadRoster: () => Promise.resolve([]) };
});
Element.prototype.scrollIntoView = vi.fn();
// jsdom ships no matchMedia; the shell's mobile hook needs one.
window.matchMedia = ((query: string) => ({ matches: false, media: query, onchange: null, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;

const tick = async (ms: number) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
const gotIt = () => act(() => { fireEvent.click(screen.getByText('training.gotIt')); });
const tooltip = (title: string) => screen.queryByText(title);

describe('GridTrainingScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    trackEvent.mockClear();
    useAuthStore.setState({ status: 'authenticated', user: { id: 'user-1' } } as never);
  });
  afterEach(() => vi.useRealTimers());

  it('survives StrictMode effect replay: the search still resolves after GOT IT', async () => {
    render(<StrictMode><GridTrainingScreen onComplete={vi.fn()} /></StrictMode>);
    expect(tooltip('training.tipGridMatchmakingTitle')).toBeInTheDocument();
    gotIt();
    await tick(GRID_TRAINING_SEARCH_MS + GRID_TRAINING_MATCHED_MS);
    expect(tooltip('training.tipGridShowdownTitle')).toBeInTheDocument();
  });
});
