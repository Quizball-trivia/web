const CHOICE_KEY = 'quizball.ga4-consent';
const CHOICE_EVENT = 'quizball:ga4-consent';
const WEBSITE_HOSTS = new Set(['quizball.io', 'www.quizball.io', 'staging.quizball.io']);
const PRIVATE_PATH = /^\/(?:auth|api|partner|dev|demos|r|friend\/room|profile\/[^/]+|duelo\/[^/]+|sala\/[^/]+|daily\/challenges\/[^/]+)(?:\/|$)/i;
const CAMPAIGN_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const CAMPAIGN_VALUE = /^[A-Za-z0-9._|-]{1,64}$/;

type Choice = 'granted' | 'denied' | null;
type GoogleWindow = Window & {
  quizballAnalytics?: unknown[];
};

let fallbackChoice: Choice = null;
let previousPage: URL | null = null;
let initialized = false;

export function googleAnalyticsId(host: string | null): string | null {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  return id && /^G-[A-Z0-9]+$/.test(id) && host && WEBSITE_HOSTS.has(host.toLowerCase()) ? id : null;
}

export function googleAnalyticsChoice(): Choice {
  if (fallbackChoice) return fallbackChoice;
  try {
    const stored = window.localStorage.getItem(CHOICE_KEY);
    return stored === 'granted' || stored === 'denied' ? stored : null;
  } catch {
    return null;
  }
}

export function subscribeToGoogleAnalyticsChoice(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== CHOICE_KEY && event.key !== null) return;
    fallbackChoice = null;
    callback();
  };
  window.addEventListener(CHOICE_EVENT, callback);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(CHOICE_EVENT, callback);
    window.removeEventListener('storage', onStorage);
  };
}

export function setGoogleAnalyticsChoice(choice: Exclude<Choice, null>) {
  try {
    window.localStorage.setItem(CHOICE_KEY, choice);
    fallbackChoice = null;
  } catch {
    // A choice still applies to the current page when storage is unavailable.
    fallbackChoice = choice;
  }
  if (choice === 'denied') disableGoogleAnalytics();
  window.dispatchEvent(new Event(CHOICE_EVENT));
}

export function isGoogleAnalyticsPath(pathname: string) {
  return /^\/[a-z0-9/_-]*$/i.test(pathname) && !PRIVATE_PATH.test(pathname);
}

export function disableGoogleAnalytics() {
  const id = googleAnalyticsId(window.location.hostname);
  if (id) Reflect.set(window, `ga-disable-${id}`, true);
  previousPage = null;
}

function pageLocation(url: URL): URL {
  const page = new URL(url.pathname, url.origin);
  for (const key of CAMPAIGN_PARAMS) {
    const value = url.searchParams.get(key);
    if (value && CAMPAIGN_VALUE.test(value)) page.searchParams.set(key, value);
  }
  return page;
}

function initialReferrer() {
  try {
    return new URL(document.referrer).origin;
  } catch {
    return '';
  }
}

function googleTag(analytics: GoogleWindow) {
  const queue = analytics.quizballAnalytics ??= [];
  return function gtag() {
    // Google's gtag.js queue consumes the command in its documented arguments format.
    // eslint-disable-next-line prefer-rest-params
    queue.push(arguments);
  } as (...args: unknown[]) => void;
}

export function trackGooglePageView() {
  const id = googleAnalyticsId(window.location.hostname);
  if (!id || googleAnalyticsChoice() !== 'granted' || !isGoogleAnalyticsPath(window.location.pathname)) {
    disableGoogleAnalytics();
    return;
  }

  const analytics = window as GoogleWindow;
  Reflect.set(window, `ga-disable-${id}`, false);
  const gtag = googleTag(analytics);
  if (previousPage?.pathname === window.location.pathname) return gtag;

  const page = pageLocation(new URL(window.location.href));
  const params = {
    page_location: page.href,
    page_referrer: previousPage?.href ?? initialReferrer(),
    page_title: page.pathname,
  };
  if (!initialized) {
    initialized = true;
    gtag('js', new Date());
    gtag('config', id, {
      ...params,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = `https://www.googletagmanager.com/gtag/js?id=${id}&l=quizballAnalytics`;
    document.head.appendChild(script);
  }
  gtag('set', params);
  gtag('event', 'page_view', { ...params, send_to: id });
  previousPage = page;
  return gtag;
}

export function trackGoogleGameStart(modeId: string, sessionKind: string) {
  if (typeof window === 'undefined') return;
  const id = googleAnalyticsId(window.location.hostname);
  if (!id) return;
  const gtag = trackGooglePageView();
  gtag?.('event', 'game_start', {
    mode_id: modeId,
    session_kind: sessionKind,
    send_to: id,
  });
}
