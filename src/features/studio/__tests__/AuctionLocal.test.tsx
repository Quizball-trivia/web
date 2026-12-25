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
  afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('shows the pack, takes a fold and then a guess, and plays on lot after lot', () => {
    // The lots before this one go to whoever the dice say: the same dice every run, so the lot on show is always one
    // the player can still bid on.
    let dice = 7;
    vi.spyOn(Math, 'random').mockImplementation(() => { dice = (dice * 16807) % 2147483647; return dice / 2147483647; });
    const { container } = render(<AuctionLocal start="bidding" onExit={vi.fn()} />);
    // The market: players left per line; the lots to come are not shown.
    expect(screen.queryByText('auction2.nextUp')).toBeNull();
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

  it('holds the silent auction: announced, one number each, opened together, sold', () => {
    const { container } = render(<AuctionLocal start="silent" onExit={vi.fn()} />);
    expect(container.querySelector('[data-silent-announcement]')).toBeTruthy();
    pass(3_600);
    fireEvent.change(screen.getByLabelText('auction2.silentWrite'), { target: { value: '30' } });
    fireEvent.click(screen.getByText('auction2.silentSend'));
    expect(container.querySelector('[data-silent-written]')).toBeTruthy();
    // The clock runs out at the latest: every number is opened.
    for (let at = 0; at < 16_000 && !container.querySelector('[data-silent-reveal]'); at += 150) pass(150);
    expect(container.querySelector('[data-silent-reveal]')!.textContent).toContain('€30M');
    pass(9_000);
    expect(container.textContent).toContain('auction2.lotProgress');
  });

  it('plays a friendly league at the speed its host sets', () => {
    const { container } = render(<AuctionLocal start="friendly" onExit={vi.fn()} />);
    pass(27_000);
    expect(container.textContent).toContain('auction2.matchday {"n":1}');
    fireEvent.click(screen.getByText('3×'));
    expect(container.querySelector('[data-league-speed="3"]')).toBeTruthy();
    expect(container.textContent).toContain('auction2.matchday {"n":1}');
    // Forty seconds of football in a third of the time.
    pass(13_500);
    expect(container.textContent).toContain('auction2.leagueTable');
  });
});
