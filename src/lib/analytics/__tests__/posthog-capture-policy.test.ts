import { describe, expect, it, vi } from 'vitest';
import type { CaptureResult } from 'posthog-js';
import { isLoopbackHost, preparePostHogCapture, routeCapture } from '../posthog-capture-policy';

function webVitals(url?: string): CaptureResult {
  return {
    uuid: 'event-1',
    event: '$web_vitals',
    properties: url ? { $current_url: url, $web_vitals_LCP_value: 2100 } : {},
  };
}

describe('PostHog capture policy', () => {
  it.each([
    'https://quizball.io/en',
    'https://quizball.io/ka/',
    'https://quizball.io/es?source=football-quiz',
    'https://quizball.io/en/football-quiz',
    'https://quizball.io/en/football-quiz/career-path?utm_source=google',
    '/ka/football-quiz/club-badges',
    'https://quizball.io/es/quiz-de-futbol',
    '/es/quiz-de-futbol/trayectoria-del-jugador?utm_source=google',
    'https://quizball.io/ru/futbolnaya-viktorina',
    '/ru/futbolnaya-viktorina/ugaday-futbolista-po-karere?utm_source=yandex',
    'https://quizball.io/pt/quiz-de-futebol',
    '/pt/quiz-de-futebol/adivinhe-o-jogador-pela-carreira?utm_source=google',
    'https://quizball.io/de/fussball-quiz',
    '/de/fussball-quiz/karrierestationen-erraten?utm_source=google',
  ])('keeps Web Vitals for public football quiz pages: %s', (url) => {
    expect(preparePostHogCapture(webVitals(url))?.event).toBe('$web_vitals');
  });

  it.each([
    'https://quizball.io/es/football-quiz',
    'https://quizball.io/es/quiz-de-futbol/a/b',
    'https://quizball.io/en/play',
    'https://quizball.io/en/football-quiz-extra',
  ])('drops Web Vitals outside the SEO quiz routes: %s', (url) => {
    expect(preparePostHogCapture(webVitals(url))).toBeNull();
  });

  it('drops Web Vitals without a page URL', () => {
    expect(preparePostHogCapture(webVitals())).toBeNull();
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

  it('drops every event from the local games playground (dev tooling)', () => {
    for (const url of ['http://localhost:3010/dev/games', 'http://localhost:3010/dev/games/preview?x=1']) {
      expect(preparePostHogCapture({ uuid: 'e', event: '$pageview', properties: { $current_url: url } })).toBeNull();
      expect(preparePostHogCapture({ uuid: 'e', event: 'pistas_run_start', properties: { $current_url: url } })).toBeNull();
    }
    expect(preparePostHogCapture({ uuid: 'e', event: '$pageview', properties: { $current_url: 'https://quizball.io/dev/gamesX' } })).not.toBeNull();
  });
});

describe('event diet: DB-duplicated gameplay events and retry-storm throttles', () => {
  const ev = (event: string): CaptureResult => ({ uuid: `e-${event}`, event, properties: { $current_url: 'https://quizball.io/en/play' } });

  it('drops gameplay events the production DB already records', () => {
    for (const name of ['match_completed', 'game_complete',
      'game_view', 'lobby_joined', 'matchmaking_started', 'quiz_question_answered',
      'match_results_viewed', 'wl_banner_viewed']) {
      expect(preparePostHogCapture(ev(name))).toBeNull();
    }
  });

  it('keeps ranked and friendly match_started but drops the Tic Tac Toe copy the server already sends', () => {
    const match = (mode: string): CaptureResult => ({ uuid: `m-${mode}`, event: 'match_started', properties: { mode, $current_url: 'https://quizball.io/play' } });
    expect(preparePostHogCapture(match('ranked'))?.event).toBe('match_started');
    expect(preparePostHogCapture(match('friendly'))?.event).toBe('match_started');
    expect(preparePostHogCapture(match('football_grid'))).toBeNull();
  });

  it('keeps the PostHog-only surface: pageviews, errors, funnel and conversion events', () => {
    for (const name of ['$pageview', 'api_error', 'auth_panel_shown', 'account_created',
      'onboarding_step_completed', '$identify', 'game_start']) {
      expect(preparePostHogCapture(ev(name))?.event).toBe(name);
    }
  });

  it('throttles socket failure spam to one event per minute per name', () => {
    expect(preparePostHogCapture(ev('socket_connection_failed'))?.event).toBe('socket_connection_failed');
    expect(preparePostHogCapture(ev('socket_connection_failed'))).toBeNull();
    expect(preparePostHogCapture(ev('socket_reconnected'))?.event).toBe('socket_reconnected');
    expect(preparePostHogCapture(ev('socket_reconnected'))).toBeNull();
  });
});


it('excludes local browser hosts even with the production key', () => {
  for (const host of ['localhost', 'dev.localhost', '127.0.0.1', '127.0.0.2', '127.255.255.255', '[::1]']) expect(isLoopbackHost(host)).toBe(true);
  for (const host of ['quizball.io', '127.example.com', '127.0.0.2.example.com', '128.0.0.1']) expect(isLoopbackHost(host)).toBe(false);
});

it('keeps the first socket report per identity and UTC hour and samples eligible repeats', () => {
  vi.useFakeTimers();
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
  const report = (id: string) => preparePostHogCapture({ uuid: 'e', event: 'socket_reconnected', properties: { distinct_id: id } });
  try {
    vi.setSystemTime(new Date('2026-11-24T03:58:30Z'));
    expect(report('a')).not.toBeNull();
    expect(report('b')).not.toBeNull();
    expect(report('a')).toBeNull();
    vi.advanceTimersByTime(60_000);
    expect(report('a')).toBeNull();
    expect(report('b')).toBeNull();
    vi.advanceTimersByTime(30_000);
    expect(report('b')).not.toBeNull();
    vi.advanceTimersByTime(60_000);
    random.mockReturnValue(0.05);
    expect(report('b')).not.toBeNull();
    expect(report('b')).toBeNull();
  } finally {
    vi.useRealTimers();
    random.mockRestore();
  }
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

  it('drops dev-tool pages and off-SEO web vitals for both', () => {
    expect(routeCapture(capture('game_view', { $current_url: 'https://quizball.io/dev/games/x' }))).toEqual({ posthog: null, firstParty: null });
    expect(routeCapture(capture('$web_vitals'))).toEqual({ posthog: null, firstParty: null });
  });

  it('passes ordinary events to both', () => {
    const routed = routeCapture(capture('signup_click'));
    expect(routed.posthog?.event).toBe('signup_click');
    expect(routed.firstParty).toBe(routed.posthog);
  });
});
