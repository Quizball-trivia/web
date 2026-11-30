import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CaptureResult } from 'posthog-js';
import { buildMirroredEvent, flushMirror, mirrorCapture, resetMirrorForTests } from '../first-party';

const DISTINCT = '0193a1b2-0000-7000-8000-00000000abcd';

function pageview(overrides: Partial<CaptureResult> = {}): CaptureResult {
  return {
    uuid: '0193a1b2-1111-7000-8000-000000000001',
    event: '$pageview',
    timestamp: new Date('2026-11-30T10:00:00.000Z'),
    properties: {
      distinct_id: DISTINCT,
      $session_id: 'session-1',
      $window_id: 'window-1',
      $pageview_id: 'pv-1',
      $insert_id: 'ins-1',
      $time: 1764496800,
      $lib: 'web',
      $lib_version: '1.342.1',
      token: 'project-key',
      $current_url: 'https://quizball.io/en/football-games/sample-quiz?utm_source=google',
      $host: 'quizball.io',
      $pathname: '/en/football-games/sample-quiz',
      $session_entry_pathname: '/en',
      $referrer: 'https://www.google.com/',
      $referring_domain: 'www.google.com',
      $search_engine: 'google',
      utm_source: 'google',
      $browser: 'Chrome',
      $browser_version: 131,
      $os: 'Android',
      $device_type: 'Mobile',
      $screen_width: 412,
      $is_identified: false,
      $active_feature_flags: ['flag-a'],
      '$feature/flag-a': true,
      $initial_person_info: { r: '$direct' },
      $lib_rate_limit_remaining_tokens: 99,
      $elements_chain: 'div',
      nickname: 'Striker',
      user_email: 'someone@example.invalid',
      phone_number: '+0000',
      empty: null,
    },
    $set: { nickname: 'Striker' },
    $set_once: { $initial_referrer: 'https://www.google.com/' },
    ...overrides,
  };
}

describe('buildMirroredEvent', () => {
  it('maps a sanitised $pageview to the relay contract', () => {
    expect(buildMirroredEvent(pageview())).toEqual({
      id: '0193a1b2-1111-7000-8000-000000000001',
      event: '$pageview',
      ts: '2026-11-30T10:00:00.000Z',
      distinct_id: DISTINCT,
      session_id: 'session-1',
      props: {
        $lib: 'web',
        $current_url: 'https://quizball.io/en/football-games/sample-quiz?utm_source=google',
        $host: 'quizball.io',
        $pathname: '/en/football-games/sample-quiz',
        $session_entry_pathname: '/en',
        $referrer: 'https://www.google.com/',
        $referring_domain: 'www.google.com',
        $search_engine: 'google',
        utm_source: 'google',
        $browser: 'Chrome',
        $browser_version: 131,
        $os: 'Android',
        $device_type: 'Mobile',
        $screen_width: 412,
        $is_identified: false,
      },
    });
  });

  it('keeps custom properties and falls back to now without a timestamp', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T12:00:00.000Z'));
    const event = buildMirroredEvent({
      uuid: 'u-2',
      event: 'signup_click',
      properties: { distinct_id: DISTINCT, source: 'header', access_type: 'guest', event_source: 'web', quiz_slug: 'x' },
    });
    vi.useRealTimers();
    expect(event).toEqual({
      id: 'u-2',
      event: 'signup_click',
      ts: '2026-11-30T12:00:00.000Z',
      distinct_id: DISTINCT,
      props: { source: 'header', access_type: 'guest', event_source: 'web', quiz_slug: 'x' },
    });
  });

  it('keeps the anonymous id on $identify', () => {
    const event = buildMirroredEvent({
      uuid: 'u-3', event: '$identify',
      properties: { distinct_id: DISTINCT, $anon_distinct_id: 'anon-1' },
      $set: { nickname: 'Striker' },
    });
    expect(event?.props).toEqual({ $anon_distinct_id: 'anon-1' });
  });

  it('drops events outside the allowlist and server-only events', () => {
    for (const name of ['$autocapture', '$snapshot', 'custom_unknown', 'account_created', 'lobby_created',
      'lobby_joined', 'match_completed', 'ranked_queue_join_ignored', 'partner_play_started']) {
      expect(buildMirroredEvent(pageview({ event: name }))).toBeNull();
    }
  });

  it('drops events without a distinct id', () => {
    expect(buildMirroredEvent({ uuid: 'u', event: 'signup_click', properties: {} })).toBeNull();
  });

  it('truncates long strings and caps keys and size', () => {
    const properties: Record<string, unknown> = { distinct_id: DISTINCT, $pathname: '/en' };
    for (let i = 0; i < 60; i += 1) properties[`custom_${i}`] = 'x'.repeat(400);
    const event = buildMirroredEvent({ uuid: 'u', event: 'game_start', properties });
    const props = event!.props;
    expect(props.$pathname).toBe('/en');
    expect(Object.keys(props).length).toBeLessThanOrEqual(40);
    expect(new TextEncoder().encode(JSON.stringify(props)).length).toBeLessThanOrEqual(4096);
    expect((props.custom_0 as string).length).toBe(300);
  });
});

describe('mirrorCapture batching', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    resetMirrorForTests();
    fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 202 }));
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    resetMirrorForTests();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const sentEvents = (call = 0) => JSON.parse(fetchMock.mock.calls[call][1].body as string).events;

  it('does nothing for dropped events and schedules nothing', () => {
    mirrorCapture(pageview({ event: '$autocapture' }));
    mirrorCapture(null);
    vi.advanceTimersByTime(10_000);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('flushes after 15 seconds to the same-origin relay', () => {
    mirrorCapture(pageview());
    vi.advanceTimersByTime(14_999);
    expect(fetchMock).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/e');
    expect(init).toMatchObject({ method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' } });
    expect(sentEvents()).toHaveLength(1);
    expect(sentEvents()[0].props.user_email).toBeUndefined();
  });

  it('flushes immediately at 30 events', () => {
    for (let i = 0; i < 30; i += 1) mirrorCapture(pageview({ uuid: `u-${i}` }));
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(sentEvents()).toHaveLength(30);
    vi.advanceTimersByTime(20_000);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('flushes when the page is hidden', () => {
    mirrorCapture(pageview());
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    expect(fetchMock).toHaveBeenCalledOnce();
    mirrorCapture(pageview({ uuid: 'u-2' }));
    window.dispatchEvent(new Event('pagehide'));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('splits large queues into bodies under 60 KB and at most 50 events', () => {
    const big = (i: number) => {
      const properties: Record<string, unknown> = { distinct_id: DISTINCT };
      for (let k = 0; k < 13; k += 1) properties[`p${k}`] = 'y'.repeat(300);
      return { uuid: `u-${i}`, event: 'game_start', properties } satisfies CaptureResult;
    };
    for (let i = 0; i < 19; i += 1) mirrorCapture(big(i));
    flushMirror();
    const bodies = fetchMock.mock.calls.map(([, init]) => init.body as string);
    expect(bodies.length).toBeGreaterThan(1);
    for (const body of bodies) {
      expect(new TextEncoder().encode(body).length).toBeLessThan(60_000);
      expect(JSON.parse(body).events.length).toBeLessThanOrEqual(50);
    }
    expect(bodies.flatMap((body) => JSON.parse(body).events)).toHaveLength(19);
  });

  it('retries once on a network error, then drops', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));
    mirrorCapture(pageview());
    flushMirror();
    await vi.advanceTimersByTimeAsync(3_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('never throws when fetch throws synchronously', () => {
    fetchMock.mockImplementation(() => { throw new Error('blocked'); });
    mirrorCapture(pageview());
    expect(() => flushMirror()).not.toThrow();
  });
});

describe('mirrorCapture request slots', () => {
  it('keeps batches that find every request slot busy and sends them when one frees up', async () => {
    resetMirrorForTests();
    const resolvers: Array<(r: Response) => void> = [];
    const fetchMock = vi.fn(() => new Promise<Response>((resolve) => { resolvers.push(resolve); }));
    vi.stubGlobal('fetch', fetchMock);
    for (let i = 0; i < 150; i += 1) {
      mirrorCapture({ uuid: `slot-${i}`, event: '$pageview', properties: { distinct_id: 'd-1' } } as CaptureResult);
    }
    expect(fetchMock).toHaveBeenCalledTimes(4);
    resolvers[0](new Response(null, { status: 202 }));
    await Promise.resolve(); await Promise.resolve();
    expect(fetchMock).toHaveBeenCalledTimes(5);
    vi.unstubAllGlobals();
    resetMirrorForTests();
  });
});
