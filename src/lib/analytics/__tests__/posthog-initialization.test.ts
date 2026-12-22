// @vitest-environment-options {"url":"https://quizball.io/en/play"}
import { afterEach, expect, it, vi } from 'vitest';
import type { CaptureResult, PostHogConfig } from 'posthog-js';

const { init, capture, register_once, register_for_session } = vi.hoisted(() => ({
  init: vi.fn(), capture: vi.fn(), register_once: vi.fn(), register_for_session: vi.fn(),
}));
vi.mock('posthog-js', () => ({
  default: { init, capture, register_once, register_for_session, featureFlags: { setReloadingPaused: vi.fn() } },
}));
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

it('registers a capture hook that removes credentials before an initialized client sends events', async () => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'test-project-key');
  await import('@/instrumentation-client');
  await vi.waitFor(() => expect(init).toHaveBeenCalledOnce());
  const config = init.mock.calls[0][1] as PostHogConfig;
  expect(config.before_send).toBeTypeOf('function');
  const event: CaptureResult = {
    uuid: 'event-1', event: '$pageview',
    properties: { $current_url: 'https://quizball.io/en/play?code=secret&utm_source=google' },
  };
  const capture = config.before_send as (event: CaptureResult) => CaptureResult | null;
  expect(capture(event)?.properties.$current_url).toBe('https://quizball.io/en/play?utm_source=google');
});

it('skips SDK initialization on localhost even when the project key is configured', async () => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'test-project-key');
  vi.stubGlobal('location', new URL('http://localhost:3000/en/play'));
  await import('@/instrumentation-client');
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(init).not.toHaveBeenCalled();
});

it('mirrors what the capture hook keeps to the first-party relay and returns it unchanged', async () => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'test-project-key');
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
  vi.stubGlobal('fetch', fetchMock);
  await import('@/instrumentation-client');
  await vi.waitFor(() => expect(init).toHaveBeenCalledOnce());
  const { flushMirror } = await import('@/lib/analytics/first-party');
  const capture = (init.mock.calls[0][1] as PostHogConfig).before_send as (event: CaptureResult) => CaptureResult | null;

  const kept = capture({ uuid: 'event-2', event: 'signup_click', properties: { distinct_id: 'visitor-1', source: 'header' } });
  expect(kept?.properties.source).toBe('header');
  // PostHog skips gameplay events the DB already has; our own table keeps them.
  expect(capture({ uuid: 'event-3', event: 'game_view', properties: { distinct_id: 'visitor-1' } })).toBeNull();
  expect(capture({ uuid: 'event-4', event: 'buscaminas_archive_open', properties: { distinct_id: 'visitor-1' } })).not.toBeNull();
  flushMirror();

  expect(fetchMock).toHaveBeenCalledOnce();
  const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
  expect(body.events.map((event: { id: string }) => event.id)).toEqual(['event-2', 'event-3']);
});

it('records the page and campaign a visitor landed on when they were sent on before the SDK came', async () => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'test-project-key');
  window.history.replaceState({}, '', '/en?utm_source=google&code=secret&tab=1#access_token=secret');
  await import('@/instrumentation-client');
  window.history.replaceState({}, '', '/en/play');
  await vi.waitFor(() => expect(init).toHaveBeenCalledOnce());
  const landing = 'https://quizball.io/en?utm_source=google&tab=1';
  expect(register_once).toHaveBeenCalledWith({ $initial_person_info: { r: '$direct', u: landing } });
  expect(register_for_session).toHaveBeenCalledWith({ utm_source: 'google' });
  expect(capture).toHaveBeenCalledExactlyOnceWith('$pageview', { $current_url: landing, $pathname: '/en' }, { timestamp: expect.any(Date) });
});

it('never lets the SDK keep a sign-in code that is still in the address', async () => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'test-project-key');
  window.history.replaceState({}, '', '/auth/callback?code=secret');
  await import('@/instrumentation-client');
  await vi.waitFor(() => expect(register_once).toHaveBeenCalledWith({ $initial_person_info: { r: '$direct', u: 'https://quizball.io/auth/callback' } }));
  expect(capture).not.toHaveBeenCalled();
});
