import { describe, expect, it } from 'vitest';
import type { CaptureResult } from 'posthog-js';
import { preparePostHogCapture, routeCapture } from '../posthog-capture-policy';

function webVitals(url?: string): CaptureResult {
  return {
    uuid: 'event-1',
    event: '$web_vitals',
    properties: url ? { $current_url: url, $web_vitals_LCP_value: 2100 } : {},
  };
}

describe('PostHog capture policy', () => {
  it.each([
    'https://quizball.io/es/football-quiz',
  ])('drops Web Vitals outside the SEO quiz routes: %s', (url) => {
    expect(preparePostHogCapture(webVitals(url))).toBeNull();
  });

  it('keeps other events and sanitizes sensitive URL parameters', () => {
    const result = preparePostHogCapture({
      uuid: 'event-2',
      event: 'campaign_quiz_page_view',
      properties: {
        $current_url: 'https://quizball.io/en/football-quiz/liverpool?token=secret&utm_source=google',
      },
    });

    expect(result?.properties.$current_url).toBe(
      'https://quizball.io/en/football-quiz/liverpool?utm_source=google',
    );
  });
});

describe('routeCapture: our own events table keeps what PostHog skips', () => {
  const capture = (event: string, properties: Record<string, unknown> = {}): CaptureResult => ({
    uuid: '00000000-0000-4000-8000-000000000001',
    event,
    properties: { $current_url: 'https://quizball.io/play', distinct_id: 'anon-1', ...properties },
  } as CaptureResult);

  it('sends DB-duplicated gameplay events to the mirror only', () => {
    for (const event of ['game_view', 'game_complete', 'lobby_joined', 'matchmaking_started']) {
      const routed = routeCapture(capture(event));
      expect(routed.posthog).toBeNull();
      expect(routed.firstParty?.event).toBe(event);
    }
  });

  it('passes ordinary events to both', () => {
    const routed = routeCapture(capture('signup_click'));
    expect(routed.posthog?.event).toBe('signup_click');
    expect(routed.firstParty).toBe(routed.posthog);
  });
});
