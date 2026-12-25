/**
 * QuizBall Ads: what `GET /api/v1/ads/serve` answers, checked field by field. Nothing from the wire reaches a canvas,
 * a style or a link before it has passed through `parseSponsorFeed`; anything malformed becomes "no sponsor".
 */

/** One board slot's creative (the stadium's LED boards). */
export interface SponsorSlot {
  lineId: string;
  campaignId: string;
  brand: string;
  text: string;
  line: string;
  bg: string;
  fg: string;
  imageUrl: string | null;
}

/** A 2D placement's creative (search line, full-time card, home billboard, daily partner). */
export interface SponsorCard extends SponsorSlot {
  headline: string;
  code: string;
  url: string;
}

export type SponsorCardPosition = 'queue' | 'result' | 'home' | 'daily';

export interface SponsorFeed {
  market: string;
  /** Goes back with every report of what was seen; the server ignores events without it. Empty: nothing is reported. */
  token: string;
  loop: { slots: number; seconds: number };
  /** `loop.slots` entries; null = QuizBall's own boards for that slot. */
  boards: (SponsorSlot | null)[];
  queue: SponsorCard | null;
  result: SponsorCard | null;
  home: SponsorCard | null;
  daily: SponsorCard | null;
}

const MAX_SLOTS = 32;
const COLOUR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const colour = (v: unknown, fallback: string): string => (typeof v === 'string' && COLOUR.test(v.trim()) ? v.trim() : fallback);

/** An https address (http only for a local test server); anything else is dropped. */
export function safeHttpUrl(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null;
  try {
    const url = new URL(v.trim());
    if (url.protocol === 'https:') return url.toString();
    if (url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')) return url.toString();
    return null;
  } catch {
    return null;
  }
}

function parseSlot(v: unknown): SponsorSlot | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const lineId = str(o.lineId, 64);
  const brand = str(o.brand, 60);
  const text = str(o.text, 60) || brand;
  if (!lineId || !text) return null;
  return {
    lineId,
    campaignId: str(o.campaignId, 64),
    brand: brand || text,
    text,
    line: str(o.line, 80),
    bg: colour(o.bg, '#0B1430'),
    fg: colour(o.fg, '#FFFFFF'),
    imageUrl: safeHttpUrl(o.imageUrl),
  };
}

function parseCard(v: unknown): SponsorCard | null {
  const slot = parseSlot(v);
  if (!slot) return null;
  const o = v as Record<string, unknown>;
  return { ...slot, headline: str(o.headline, 120), code: str(o.code, 40), url: safeHttpUrl(o.url) ?? '' };
}

/** The feed, or null when the answer is not one (or carries no sponsor at all: then nothing changes anywhere). */
export function parseSponsorFeed(v: unknown): SponsorFeed | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const loop = (o.loop ?? {}) as Record<string, unknown>;
  const slots = Number(loop.slots);
  const seconds = Number(loop.seconds);
  const loopOk = Number.isInteger(slots) && slots >= 1 && slots <= MAX_SLOTS && Number.isFinite(seconds) && seconds >= 1 && seconds <= 600;
  const raw = Array.isArray(o.boards) ? o.boards : [];
  const boards = loopOk ? Array.from({ length: slots }, (_, i) => parseSlot(raw[i])) : [];
  const feed: SponsorFeed = {
    market: str(o.market, 16),
    token: typeof o.token === 'string' && o.token.length <= 4096 ? o.token : '',
    loop: loopOk ? { slots, seconds } : { slots: 1, seconds: 1 },
    boards,
    queue: parseCard(o.queue),
    result: parseCard(o.result),
    home: parseCard(o.home),
    daily: parseCard(o.daily),
  };
  const any = boards.some(Boolean) || feed.queue || feed.result || feed.home || feed.daily;
  return any ? feed : null;
}

/** What makes two creatives the same picture on a board. */
export const creativeKey = (s: SponsorSlot): string => [s.text, s.line, s.bg, s.fg, s.imageUrl ?? ''].join('|');
