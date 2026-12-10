// @vitest-environment-options {"url":"https://quizball.io/"}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
    const { setGoogleAnalyticsChoice, trackGoogleGameStart, trackGooglePageView } = await import('../google-analytics');
    trackGooglePageView();
    expect(document.querySelector('script[src*="googletagmanager.com"]')).toBeNull();
    expect(events()).toEqual([]);

    setGoogleAnalyticsChoice('granted');
    trackGoogleGameStart('codenames', 'training');
    expect(document.querySelectorAll('script[src*="googletagmanager.com"]')).toHaveLength(1);
    expect(events().at(-1)).toEqual(['event', 'game_start', {
      mode_id: 'codenames',
      session_kind: 'training',
      send_to: 'G-TEST',
    }]);

    const before = events().length;
    setGoogleAnalyticsChoice('denied');
    trackGoogleGameStart('codenames', 'training');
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
    window.history.pushState({}, '', '/play');
    trackGooglePageView();

    const views = events().filter(([command, event]) => command === 'event' && event === 'page_view');
    expect(views.map(([, , params]) => params.page_location)).toEqual([
      'https://quizball.io/es?utm_source=instagram',
      'https://quizball.io/play',
    ]);
    expect(document.querySelectorAll('script[src*="googletagmanager.com"]')).toHaveLength(1);
  });
});
