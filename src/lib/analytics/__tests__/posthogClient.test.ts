import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({ capture: vi.fn(), identify: vi.fn(), get_property: vi.fn(), reset: vi.fn(), get_distinct_id: vi.fn() }));
vi.mock('posthog-js', () => ({ default: sdk }));

let client: typeof import('../posthogClient');
let analytics: typeof import('@/lib/posthog');

beforeEach(async () => {
  vi.clearAllMocks();
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'phc_test');
  window.history.replaceState({}, '', '/play');
  client = await import('../posthogClient');
  analytics = await import('@/lib/posthog');
});
afterEach(() => { vi.unstubAllEnvs(); });

describe('calls made before the SDK has loaded', () => {
  it('run in order once it has, each event with its own page, time and audience', async () => {
    const started = client.startPostHog(() => { expect(sdk.capture).not.toHaveBeenCalled(); });
    const before = Date.now();
    analytics.resetUser();
    analytics.trackEvent('game_start', { mode_id: 'minuto' });
    analytics.identifyUser('member-1');
    window.history.replaceState({}, '', '/store');
    analytics.trackEvent('store_viewed');
    expect(sdk.capture).not.toHaveBeenCalled();
    await started;

    expect(sdk.capture.mock.calls.map(([name, props]) => [name, props.$pathname, props.access_type])).toEqual([
      ['game_start', '/play', 'guest'],
      ['store_viewed', '/store', 'member'],
    ]);
    const { timestamp } = sdk.capture.mock.calls[0]![2];
    expect(timestamp.getTime()).toBeGreaterThanOrEqual(before);
    expect(sdk.identify.mock.invocationCallOrder[0]).toBeLessThan(sdk.capture.mock.invocationCallOrder[1]!);

    analytics.trackEvent('store_viewed');
    expect(sdk.capture).toHaveBeenLastCalledWith('store_viewed', { access_type: 'member', event_source: 'web' });
  });

  it('one that fails does not stop the next', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const started = client.startPostHog(() => {});
    client.withPostHog(() => { throw new Error('boom'); });
    analytics.trackEvent('game_start');
    await started;
    expect(sdk.capture).toHaveBeenCalledOnce();
    quiet.mockRestore();
  });

  it('are dropped on a page that collects nothing', async () => {
    analytics.trackEvent('game_start');
    await client.startPostHog(() => {});
    expect(sdk.capture).not.toHaveBeenCalled();
  });
});

describe('a question for the SDK', () => {
  const run = vi.fn(async () => 'test');

  it('gets the fallback at once when analytics are off, and when the SDK takes too long', async () => {
    await expect(client.askPostHog(1_000, 'control', run)).resolves.toBe('control');
    const started = client.startPostHog(() => {});
    await expect(client.askPostHog(0, 'control', run)).resolves.toBe('control');
    await started;
    expect(run).not.toHaveBeenCalled();
  });

  it('gets the fallback when asking fails, before and after the SDK has loaded', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = () => { throw new Error('boom'); };
    const started = client.startPostHog(() => {});
    await expect(client.askPostHog(4_000, 'control', broken)).resolves.toBe('control');
    await started;
    await expect(client.askPostHog(4_000, 'control', broken)).resolves.toBe('control');
    quiet.mockRestore();
  });

  it('waits for the SDK otherwise', async () => {
    void client.startPostHog(() => {});
    await expect(client.askPostHog(4_000, 'control', run)).resolves.toBe('test');
  });
});
