/** A sponsor's link, tagged so the sponsor's own analytics can tell where the visit came from. */

import { safeHttpUrl } from './feed';

/**
 * Adds utm_source=quizball, utm_medium=sponsor and utm_campaign=<campaignId>, unless the address already carries any
 * utm_ parameter (the sponsor's own tagging wins). Returns null for anything that is not a web address.
 */
export function sponsorLink(url: string, campaignId: string): string | null {
  const safe = safeHttpUrl(url);
  if (!safe) return null;
  const parsed = new URL(safe);
  for (const key of parsed.searchParams.keys()) if (key.toLowerCase().startsWith('utm_')) return parsed.toString();
  parsed.searchParams.set('utm_source', 'quizball');
  parsed.searchParams.set('utm_medium', 'sponsor');
  if (campaignId) parsed.searchParams.set('utm_campaign', campaignId);
  return parsed.toString();
}

/** The address as a person reads it: "brand.com/offer". */
export function linkLabel(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/$/, '');
    return (parsed.hostname.replace(/^www\./, '') + path).slice(0, 40);
  } catch {
    return '';
  }
}
