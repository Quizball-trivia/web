import type { PostHog } from 'posthog-js';
import { maskInviteCode, sanitizeAnalyticsUrl } from './sanitize-url';

const CAMPAIGN_PARAM = /^(utm_.+|gad_source|gclid|gclsrc|dclid|gbraid|wbraid|fbclid|msclkid|twclid|ttclid|rdt_cid|igshid)$/;

/**
 * The SDK reads the address when it starts. If the visitor was already sent on by then (a member from "/" to /play),
 * the page they landed on and its campaign are recorded here instead. The same for an address with a sign-in code.
 */
export function recordLanding(posthog: PostHog, landing: { url: string; at: Date }): void {
  // The SDK stores this one as it is, so sign-in codes and tokens go first.
  const landed = sanitizeAnalyticsUrl(landing.url);
  if (window.location.href === landed) return;
  const url = new URL(landed);
  const campaign: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    if (CAMPAIGN_PARAM.test(key)) campaign[key] = value;
  });
  posthog.register_once({ $initial_person_info: { r: sanitizeAnalyticsUrl(document.referrer) || '$direct', u: landed } });
  if (Object.keys(campaign).length > 0) posthog.register_for_session(campaign);
  if (url.pathname !== maskInviteCode(window.location.pathname)) {
    posthog.capture('$pageview', { $current_url: landed, $pathname: url.pathname }, { timestamp: landing.at });
  }
}
