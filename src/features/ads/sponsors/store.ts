/**
 * The sponsors this visitor is served: fetched from `GET /api/v1/ads/serve` once per page, again at most every ten
 * minutes, and shared through a tiny store that works outside React (the stadium's frame loop reads it directly).
 *
 * Off (the flag), still loading, failed, or an answer with no sponsor in it all read the same: `getSponsors()` is
 * null and every surface shows what it showed before QuizBall Ads existed.
 */

import { useSyncExternalStore } from 'react';
import { apiFetch } from '@/lib/api/client';
import { parseSponsorFeed, type SponsorCard, type SponsorCardPosition, type SponsorFeed } from './feed';
import { adsEnabled, adsFlagOn } from './flag';
import { setSponsorToken } from './reporter';

const SERVE_PATH = '/api/v1/ads/serve';
const REFRESH_MS = 10 * 60_000;
/** After a failed ask, the next one may go this soon. */
const RETRY_MS = 60_000;
const TIMEOUT_MS = 8_000;

/** `settled`: an answer (or a failure) has arrived at least once, so "no sponsor" is final for now. */
interface State { feed: SponsorFeed | null; settled: boolean }
const OFF: State = { feed: null, settled: true };
let state: State = { feed: null, settled: false };
let askedAt = -Infinity;
let inFlight = false;
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  setSponsorToken(next.feed?.token || null);
  listeners.forEach((listener) => {
    try { listener(); } catch { /* one listener must not stop the others */ }
  });
}

// The path is not in the generated API types yet (the endpoint ships with the Ads backend).
const get = apiFetch as unknown as (method: 'get', path: string, options: { signal: AbortSignal }) => Promise<unknown>;

/** Asks for the sponsors if they were never asked for, or last asked for over ten minutes ago. Never throws. */
export function ensureSponsors(now: number = Date.now()): void {
  if (!adsEnabled() || typeof window === 'undefined' || inFlight || now - askedAt < REFRESH_MS) return;
  askedAt = now;
  inFlight = true;
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), TIMEOUT_MS);
  Promise.resolve()
    .then(() => get('get', SERVE_PATH, { signal: abort.signal }))
    .then((data) => set({ feed: parseSponsorFeed(data), settled: true }), () => {
      // A failure is asked about again after a minute, not after the ten a good answer lasts.
      askedAt = now - REFRESH_MS + RETRY_MS;
      set({ feed: null, settled: true });
    })
    .finally(() => {
      clearTimeout(timeout);
      inFlight = false;
    });
}

/** The current sponsors, or null. Safe anywhere, any time (a frame loop included). */
export const getSponsors = (): SponsorFeed | null => (adsEnabled() ? state.feed : null);

export function subscribeSponsors(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const snapshot = () => (adsEnabled() ? state : OFF);
// Before the page has asked, a flagged-on server render shows neither a sponsor nor the fallback (no flash of either).
const PENDING: State = { feed: null, settled: false };
const serverSnapshot = () => (adsFlagOn() ? PENDING : OFF);

/** The sponsors, for React. Asking is the caller's job (`ensureSponsors` in an effect). */
export function useSponsorState(): State {
  return useSyncExternalStore(subscribeSponsors, snapshot, serverSnapshot);
}

export function cardOf(feed: SponsorFeed | null, position: SponsorCardPosition): SponsorCard | null {
  return feed ? feed[position] : null;
}

/** Tests only. */
export function resetSponsorStore(): void {
  state = { feed: null, settled: false };
  askedAt = -Infinity;
  inFlight = false;
  listeners.clear();
}
