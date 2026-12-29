/**
 * Reports what sponsors were seen to `POST /api/v1/ads/events`: events queue here and leave in batches, every 10 s and
 * when the page is hidden or closed (sendBeacon, so a closing tab still delivers; fetch keepalive where there is no
 * beacon). Nothing here throws, waits on the network, or touches rendering.
 */

import { API_BASE_URL } from '@/lib/config';
import { adsEnabled } from './flag';

export type SponsorEventType = 'impression' | 'show' | 'time' | 'click' | 'code';
export type SponsorDevice = 'phone' | 'computer' | 'tablet';
/** One game screen's (or one card's) view: a fresh id per mount, and the short name of the scene it is in. */
export interface SponsorSession { id: string; game: string }

const EVENTS_URL = `${API_BASE_URL}/api/v1/ads/events`;
const VIEWER_KEY = 'qb_ads_viewer';
const FLUSH_MS = 10_000;
const MAX_EVENTS = 40;
const MAX_TIME_S = 600;
/** Sessions whose "already counted" marks are kept (oldest forgotten first). */
const MAX_SESSIONS = 200;

function randomId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID().replace(/-/g, '');
  } catch { /* fall through */ }
  let id = '';
  while (id.length < 32) id += Math.random().toString(36).slice(2);
  return id.slice(0, 32);
}

let memoryViewer: string | null = null;
/** A random id for this browser, kept in localStorage (for this page only where storage is unavailable). */
export function sponsorViewerId(): string {
  try {
    const stored = window.localStorage.getItem(VIEWER_KEY);
    if (stored && stored.length >= 8 && stored.length <= 64) return stored;
    const fresh = randomId();
    window.localStorage.setItem(VIEWER_KEY, fresh);
    return fresh;
  } catch {
    memoryViewer ??= randomId();
    return memoryViewer;
  }
}

export function newSponsorSession(game: string): SponsorSession {
  return { id: randomId(), game: game.slice(0, 32) };
}

/** Phone, tablet or computer, from the user agent first and the viewport second. */
export function deviceOf(ua: string, width: number, touchPoints = 0): SponsorDevice {
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet';
  // iPadOS asks for desktop sites as a Mac: a "Mac" with a touch screen is a tablet.
  if (/Macintosh/i.test(ua) && touchPoints > 1) return 'tablet';
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return 'phone';
  return width > 0 && width <= 640 ? 'phone' : 'computer';
}

interface Pending { game: string; token: string; counts: Map<string, number> }
const queue = new Map<string, Pending>();
const counted = new Map<string, Set<string>>();
let timer: ReturnType<typeof setTimeout> | null = null;
let listening = false;
let token: string | null = null;

/** The `token` of the sponsors being shown (from `/serve`); the server ignores events without it. Null: report nothing. */
export function setSponsorToken(next: string | null): void {
  token = next || null;
}

const keyOf = (lineId: string, type: SponsorEventType) => `${type}\u0000${lineId}`;

/** Queues one event. `impression` is kept to one per line per session here too (the server dedupes as well). */
export function reportSponsorEvent(session: SponsorSession, lineId: string, type: SponsorEventType, value = 1): void {
  try {
    if (!adsEnabled() || typeof window === 'undefined' || !lineId || !token) return;
    if (type === 'impression') {
      let seen = counted.get(session.id);
      if (!seen) {
        if (counted.size >= MAX_SESSIONS) counted.delete(counted.keys().next().value as string);
        seen = new Set();
        counted.set(session.id, seen);
      }
      if (seen.has(lineId)) return;
      seen.add(lineId);
    }
    const amount = type === 'time' ? value : 1;
    if (!(amount > 0) || !Number.isFinite(amount)) return;
    let pending = queue.get(session.id);
    if (!pending) {
      pending = { game: session.game, token, counts: new Map() };
      queue.set(session.id, pending);
    }
    pending.token = token;
    const key = keyOf(lineId, type);
    pending.counts.set(key, type === 'impression' ? 1 : (pending.counts.get(key) ?? 0) + amount);
    listen();
    timer ??= setTimeout(() => flushSponsorEvents(), FLUSH_MS);
  } catch { /* counting must never break the game */ }
}

type WireEvent = { lineId: string; type: SponsorEventType; value?: number };

/** The queue as request bodies: one or more per session, at most 40 events each, `time` summed per line. */
export function drainSponsorEvents(): { session: string; game: string; token: string; events: WireEvent[] }[] {
  const out: { session: string; game: string; token: string; events: WireEvent[] }[] = [];
  for (const [session, pending] of queue) {
    const events: WireEvent[] = [];
    for (const [key, amount] of pending.counts) {
      const [type, lineId] = key.split('\u0000') as [SponsorEventType, string];
      if (type === 'time') {
        // Tenths of a second; a long stretch goes as several events (the server clamps one at 600 s).
        for (let left = Math.round(amount * 10) / 10; left > 0.049; left -= MAX_TIME_S) events.push({ lineId, type, value: Math.round(Math.min(left, MAX_TIME_S) * 10) / 10 });
      } else for (let i = 0; i < amount; i += 1) events.push({ lineId, type });
    }
    for (let i = 0; i < events.length; i += MAX_EVENTS) out.push({ session, game: pending.game, token: pending.token, events: events.slice(i, i + MAX_EVENTS) });
  }
  queue.clear();
  return out;
}

function send(body: string): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function' &&
        navigator.sendBeacon(EVENTS_URL, new Blob([body], { type: 'application/json' }))) return;
  } catch { /* fall back to fetch */ }
  try {
    void fetch(EVENTS_URL, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'include' }).catch(() => undefined);
  } catch { /* nothing more to try */ }
}

/** Sends everything queued, now. */
export function flushSponsorEvents(): void {
  try {
    if (timer) clearTimeout(timer);
    timer = null;
    if (queue.size === 0) return;
    const viewer = sponsorViewerId();
    const device = deviceOf(navigator.userAgent, window.innerWidth, navigator.maxTouchPoints);
    for (const batch of drainSponsorEvents()) send(JSON.stringify({ token: batch.token, viewer, session: batch.session, game: batch.game, device, events: batch.events }));
  } catch { /* counting must never break the game */ }
}

function listen(): void {
  if (listening) return;
  listening = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSponsorEvents();
  });
  window.addEventListener('pagehide', () => flushSponsorEvents());
}

/** Tests only: forget everything queued and counted. */
export function resetSponsorReporter(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  queue.clear();
  counted.clear();
  memoryViewer = null;
  token = null;
}
