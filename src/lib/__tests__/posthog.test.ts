import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const posthogMocks = vi.hoisted(() => ({
  get_property: vi.fn(),
  identify: vi.fn(),
  reset: vi.fn(),
  capture: vi.fn(),
  get_distinct_id: vi.fn(),
}));

vi.mock('posthog-js', () => ({
  default: posthogMocks,
}));

async function loadStarted() {
  const analytics = await import('../posthog');
  await (await import('../analytics/posthogClient')).startPostHog(vi.fn());
  return analytics;
}

let identifyUser: typeof import('../posthog').identifyUser;
let resetUser: typeof import('../posthog').resetUser;
let trackEvent: typeof import('../posthog').trackEvent;

describe('PostHog identity', () => {
  beforeEach(async () => {
    vi.resetAllMocks();
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'phc_test');
    ({ identifyUser, resetUser, trackEvent } = await loadStarted());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('preserves a guest across fresh page runtimes without counting each reload as a new identity', async () => {
    let anonymousId = 'persisted-browser-guest';
    posthogMocks.reset.mockImplementation(() => { anonymousId = 'incorrectly-new-guest'; });
    const capturedIds: string[] = [];
    posthogMocks.capture.mockImplementation(() => { capturedIds.push(anonymousId); });
    for (let boot = 0; boot < 10; boot += 1) {
      vi.resetModules();
      const analytics = await loadStarted();
      analytics.resetUser();
      analytics.trackEvent('game_start');
    }
    expect(new Set(capturedIds)).toEqual(new Set(['persisted-browser-guest']));
    expect(posthogMocks.reset).not.toHaveBeenCalled();
    expect(posthogMocks.capture).toHaveBeenCalledTimes(10);
  });

  it('detaches a restored member once when its login expires in a fresh page runtime', async () => {
    let persistedUser: string | undefined = 'expired-member';
    posthogMocks.get_property.mockImplementation(() => persistedUser);
    posthogMocks.reset.mockImplementation(() => { persistedUser = undefined; });
    for (let boot = 0; boot < 3; boot += 1) {
      vi.resetModules();
      (await loadStarted()).resetUser();
    }
    expect(posthogMocks.reset).toHaveBeenCalledTimes(1);
  });

  it('labels gameplay through guest, login and logout without mixing the audiences', () => {
    resetUser();
    trackEvent('game_complete', { mode_id: 'freeKicks' });
    identifyUser('member-transition');
    trackEvent('mini_game_round_settled', { game: 'free_kicks' });
    resetUser();
    trackEvent('wl_tab_viewed', { mode_id: 'freeKicks' });
    expect(posthogMocks.capture.mock.calls.map(([event, props]) => [event, props.access_type, props.event_source])).toEqual([
      ['game_complete', 'guest', 'web'],
      ['mini_game_round_settled', 'member', 'web'],
      ['wl_tab_viewed', 'guest', 'web'],
    ]);
  });

  it('identifies again after logout even if the SDK has lost its persisted member marker', () => {
    posthogMocks.get_property.mockReturnValue(undefined);
    const properties = { email: 'user@example.com' };
    const setOnce = { signup_date: '2026-08-10' };

    identifyUser('user-1', properties, setOnce);
    resetUser();
    identifyUser('user-1', properties, setOnce);

    expect(posthogMocks.reset).toHaveBeenCalledTimes(1);
    expect(posthogMocks.identify).toHaveBeenCalledTimes(2);
  });
});
