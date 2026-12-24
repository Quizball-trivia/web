import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({ locale: 'en', t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key) }),
}));
vi.mock('@/components/AvatarPreview', () => ({ AvatarPreview: () => null }));
vi.mock('@/components/match/QuitMatchModal', () => ({ QuitMatchModal: () => null }));
vi.mock('@/features/zone-match/AvatarFullBody', () => ({ AvatarFullBody: () => null, applyFullBodyPose: () => {} }));
vi.mock('@/features/auction/components/shared/ScreenBackdrop', () => ({ ScreenBackdrop: () => null, SCREEN_GLOW: { bidding: '', win: '' } }));
vi.mock('@/features/friend/components/GuestResultsCta', () => ({ GuestResultsCta: () => null }));
vi.mock('@/features/auction2/components/MatchPitch', async (original) => ({ ...(await original<object>()), MatchPitch: () => <div data-testid="pitch" /> }));
vi.mock('@/features/auction2/useAuction2Audio', () => ({ useAuction2Audio: () => {} }));
vi.mock('@/lib/realtime/connection-health', async (original) => ({ ...(await original<object>()), useRealtimeConnectionHealth: () => ({ phase: 'connected' }) }));

import { AuctionLocal } from '../AuctionLocal';

/** The Studio's clock ticks every 150 ms; this lets that much time pass, a tick at a time. */
const pass = (ms: number) => { for (let at = 0; at < ms; at += 150) act(() => { vi.advanceTimersByTime(150); }); };

describe('the Game Studio auction plays by the live game\'s rules', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    // The signing's flight to the squad asks the browser these; here nothing moves.
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal('CSS', { escape: (value: string) => value });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'] });
    window.localStorage.clear();
  });
  afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('shows the pack and what is next, takes a fold and then a guess, and plays on lot after lot', () => {
    const { container } = render(<AuctionLocal start="bidding" onExit={vi.fn()} />);
    // The market: players left per line, and the next lots of this one.
    expect(screen.getAllByText('auction2.nextUp').length).toBeGreaterThan(0);
    expect(container.textContent).toContain('GK');
    // You fold: the lot is no longer yours to bid on, so you are asked what he will go for.
    fireEvent.click(screen.getAllByText('auction2.fold')[0]);
    expect(screen.getAllByText('auction2.youFolded').length).toBeGreaterThan(0);
    const bands = container.querySelectorAll('button.h-11');
    expect(screen.getAllByText('auction2.guessTitle').length).toBeGreaterThan(0);
    expect(bands.length).toBe(4);
    fireEvent.click(bands[0]);
    expect(container.textContent).toContain('auction2.guessLocked');
    // A minute of auction: lots open and close on the new clocks without anything breaking.
    pass(60_000);
    expect(container.textContent).toContain('auction2.lotProgress');
  });

  it('has a rival lose his connection: the table is told, his seat folds for him, and he comes back', () => {
    const { container } = render(<AuctionLocal start="away" onExit={vi.fn()} />);
    pass(9_000);
    expect(container.textContent).toContain('auction2.seatAway');
    pass(31_000);
    expect(container.textContent).toContain('auction2.seatBack');
  });

  it('fast forwards the league a moment after you ask, and settles it at once when you leave', () => {
    const { container } = render(<AuctionLocal start="tournament" onExit={vi.fn()} />);
    pass(27_000);
    expect(container.textContent).toContain('auction2.matchday {"n":1}');
    fireEvent.click(container.querySelector('[data-league-skip="league"]')!);
    // First you, then the computer managers one after another, then the screens are at the final table.
    expect(container.textContent).toContain('auction2.skipVotes {"count":1,"total":4}');
    pass(3_200);
    expect(container.textContent).toContain('auction2.leagueTable');
    expect(container.textContent).not.toContain('auction2.matchday {"n":1}');
    expect(container.querySelector('[data-league-skip="final"]')).toBeTruthy();
    // Leave and get the result: nobody else is watching, so the result is there.
    fireEvent.click(container.querySelector('[data-league-leave]')!);
    fireEvent.click(screen.getAllByText('auction2.leaveForResultConfirm').at(-1)!);
    pass(300);
    expect(container.textContent).toContain('auction2.finalStandings');
    expect(container.textContent).toContain('auction2.playAgain');
    // A table with no server pays nothing, and says why.
    expect(container.querySelector('[data-coins-note]')).toBeTruthy();
  });
});
