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
});

it('mirrors only known trailer events and keeps playback properties', () => {
  for (const action of ['impression', 'click', 'started', 'progress', 'completed', 'skip', 'close', 'error']) {
    const event = 'season3_trailer_' + action;
    expect(buildMirroredEvent(pageview({ event, properties: { distinct_id: DISTINCT, placement: 'banner', percent: 75 } })))
      .toMatchObject({ event, distinct_id: DISTINCT, props: { placement: 'banner', percent: 75 } });
  }
  expect(buildMirroredEvent(pageview({ event: 'season3_trailer_unknown' }))).toBeNull();
});
