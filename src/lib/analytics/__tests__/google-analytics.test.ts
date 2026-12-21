// @vitest-environment-options {"url":"https://quizball.io/"}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/posthog', () => ({ trackEvent: vi.fn() }));

const hostWindow = window as Window & {
  quizballAnalytics?: IArguments[];
  'ga-disable-G-TEST'?: boolean;
};
const events = () => hostWindow.quizballAnalytics?.map((args) => Array.from(args)) ?? [];

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-TEST');
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  window.localStorage.clear();
  delete hostWindow.quizballAnalytics;
  delete hostWindow['ga-disable-G-TEST'];
  document.querySelector('script[src*="googletagmanager.com"]')?.remove();
  vi.unstubAllEnvs();
});

describe('Google Analytics', () => {
  it('requires a valid stream and excludes non-Quizball hosts', async () => {
    const { googleAnalyticsId } = await import('../google-analytics');
    expect(googleAnalyticsId('quizball.io')).toBe('G-TEST');
    expect(googleAnalyticsId('staging.quizball.io')).toBe('G-TEST');
    expect(googleAnalyticsId('play.freecroco.com')).toBeNull();
    expect(googleAnalyticsId('localhost:3000')).toBeNull();
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'bad-id');
    expect(googleAnalyticsId('quizball.io')).toBeNull();
  });

  it('waits for consent and stops collecting after revocation', async () => {
    const { setGoogleAnalyticsChoice, trackGooglePageView } = await import('../google-analytics');
    const { trackGameStart } = await import('../public-games.analytics');
    const start = { modeId: 'codenames', sessionKind: 'training', access: 'guest', sessionId: 'private-session' } as const;
    trackGooglePageView();
    expect(document.querySelector('script[src*="googletagmanager.com"]')).toBeNull();
    expect(events()).toEqual([]);

    setGoogleAnalyticsChoice('granted');
    trackGameStart(start);
    expect(document.querySelectorAll('script[src*="googletagmanager.com"]')).toHaveLength(1);
    expect(events().at(-1)).toEqual(['event', 'game_start', {
      mode_id: 'codenames',
      session_kind: 'training',
      access_type: 'guest',
      source_surface: 'public_game',
      send_to: 'G-TEST',
    }]);

    const before = events().length;
    setGoogleAnalyticsChoice('denied');
    trackGameStart(start);
    expect(hostWindow['ga-disable-G-TEST']).toBe(true);
    expect(events()).toHaveLength(before);
  });

  it('deduplicates route views and excludes private routes, query parameters and fragments', async () => {
    const { setGoogleAnalyticsChoice, trackGooglePageView } = await import('../google-analytics');
    setGoogleAnalyticsChoice('granted');
    window.history.pushState({}, '', '/es?utm_source=instagram&token=example#example');
    trackGooglePageView();
    window.history.pushState({}, '', '/es?tab=0');
    trackGooglePageView();
    window.history.pushState({}, '', '/auth/callback?code=example');
    trackGooglePageView();
    expect(hostWindow['ga-disable-G-TEST']).toBe(true);
    window.history.pushState({}, '', '/r/private-invite');
    trackGooglePageView();
    window.history.pushState({}, '', '/es/profile/private-player');
    trackGooglePageView();
    expect(hostWindow['ga-disable-G-TEST']).toBe(true);
    window.history.pushState({}, '', '/play');
    trackGooglePageView();

    const views = events().filter(([command, event]) => command === 'event' && event === 'page_view');
    expect(views.map(([, , params]) => params.page_location)).toEqual([
      'https://quizball.io/es?utm_source=instagram',
      'https://quizball.io/play',
    ]);
    expect(document.querySelectorAll('script[src*="googletagmanager.com"]')).toHaveLength(1);
  });

  it('reports journeys with selected fields and excludes private destinations and session IDs', async () => {
    const { setGoogleAnalyticsChoice } = await import('../google-analytics');
    const { trackGameComplete, trackGamesSignupClick } = await import('../public-games.analytics');
    const { trackOnboardingStepCompleted, trackMatchmakingCancelled } = await import('../game-events');
    setGoogleAnalyticsChoice('granted');
    window.history.replaceState({}, '', '/es/juegos-de-futbol/football-codenames');

    trackGameComplete({ modeId: 'codenames', sessionId: 'private-session', durationMs: 35000,
      sessionKind: 'training', stake: 25, balance: 1000 });
    trackGamesSignupClick({ modeId: 'codenames', page: '/es', placement: 'results', destination: '/r/private-invite' });
    trackOnboardingStepCompleted('profile');
    trackOnboardingStepCompleted('club');
    trackMatchmakingCancelled('ranked', 7200);

    expect(events().filter(([command, event]) => command === 'event' && event !== 'page_view')).toEqual([
      ['event', 'game_complete', { mode_id: 'codenames', session_kind: 'training', game_duration_ms: 35000, send_to: 'G-TEST' }],
      ['event', 'games_signup_click', { mode_id: 'codenames', send_to: 'G-TEST' }],
      ['event', 'onboarding_step_completed', { onboarding_step: 'club', send_to: 'G-TEST' }],
      ['event', 'matchmaking_resolved', { match_queue: 'ranked', match_search_outcome: 'cancelled', match_wait_ms: 7200, send_to: 'G-TEST' }],
    ]);
    expect(events().filter(([command, event]) => command === 'event' && event === 'page_view')).toEqual([
      ['event', 'page_view', expect.objectContaining({ site_locale: 'es' })],
    ]);
  });
});
