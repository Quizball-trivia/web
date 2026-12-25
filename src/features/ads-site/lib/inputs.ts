/** What people type, turned into what the API accepts: return paths, links, dollar amounts, picture sizes. */

const SITE_FALLBACK = "/app";
// Control characters and backslashes: browsers drop or rewrite them inside an address, so "/\t/evil.example" leaves the site.
const UNSAFE = /[\u0000-\u001f\u007f\\]/;

/**
 * Where a sign-in may return to: only a path on this site. The value is resolved the way the browser would resolve
 * it and must stay on this origin; anything else goes to the ads manager.
 */
export function safeNext(value: string | null | undefined, origin?: string): string {
  if (!value || !value.startsWith("/") || UNSAFE.test(value)) return SITE_FALLBACK;
  let decoded: string;
  try { decoded = decodeURIComponent(value); } catch { return SITE_FALLBACK; }
  if (UNSAFE.test(decoded) || decoded.startsWith("//")) return SITE_FALLBACK;
  const base = origin ?? (typeof window !== "undefined" ? window.location.origin : "https://adsmanager.quizball.io");
  try {
    const resolved = new URL(value, base);
    if (resolved.origin !== new URL(base).origin) return SITE_FALLBACK;
    const path = `${resolved.pathname}${resolved.search}${resolved.hash}`;
    return path.startsWith("/") && !path.startsWith("//") ? path : SITE_FALLBACK;
  } catch {
    return SITE_FALLBACK;
  }
}

export type LinkResult = { url: string; error: string | null };

/** A web address as the API wants it: `https://` is added when no scheme was typed. Empty stays empty. */
export function normaliseLink(value: string): LinkResult {
  const typed = value.trim();
  if (!typed) return { url: "", error: null };
  const problem = { url: typed, error: "Type a web address like yourbrand.com or https://yourbrand.com/offer." };
  if (/\s/.test(typed)) return problem;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(typed)?.[1]?.toLowerCase();
  // "yourbrand.com:8080" has a colon but no scheme; a real scheme other than http(s) is refused.
  const hasScheme = !!scheme && /^[a-z][a-z0-9+.-]*:\/\//i.test(typed);
  if (scheme && !hasScheme && !/^[^/]+:\d+(\/|$)/.test(typed)) return problem;
  if (hasScheme && scheme !== "http" && scheme !== "https") return problem;
  try {
    const parsed = new URL(hasScheme ? typed : `https://${typed}`);
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(parsed.hostname) || parsed.username || parsed.password) return problem;
    return { url: parsed.href.replace(/^(https?:\/\/[^/]+)\/$/, "$1"), error: null };
  } catch {
    return problem;
  }
}

/**
 * A dollar amount typed by a person, in cents. "50", "50.00" and "50,00" are fifty dollars. Anything that could be
 * read two ways ("1,000", "1.000,50", "50.5.0") is refused: null.
 */
export function parseDollars(value: string): number | null {
  const typed = value.trim().replace(/^\$\s*/, "");
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(typed);
  if (!match) return null;
  const cents = Number(match[1]) * 100 + (match[2] ? Number(match[2].padEnd(2, "0")) : 0);
  return Number.isFinite(cents) ? cents : null;
}

export type Encoding = { type: "image/png" | "image/webp" | "image/jpeg"; quality?: number; scale: number };

/** The API takes a picture as a data URL of at most 2 MB; stay under it with room to spare. */
export const MAX_IMAGE_DATA_URL = 1_900_000;

/**
 * Finds a form of the picture that fits the upload limit: PNG first (logos stay sharp), then WebP and JPEG, then
 * smaller sizes. `encode` draws the picture at `scale` and returns its data URL (or null if the browser cannot
 * write that type). Null when nothing fits.
 */
export function fitImage(encode: (encoding: Encoding) => string | null, limit = MAX_IMAGE_DATA_URL): string | null {
  for (const scale of [1, 0.8, 0.64, 0.5, 0.35]) {
    const tries: Encoding[] = [
      ...(scale === 1 ? [{ type: "image/png" as const, scale }] : []),
      { type: "image/webp", quality: 0.9, scale },
      { type: "image/jpeg", quality: 0.85, scale },
    ];
    for (const encoding of tries) {
      const out = encode(encoding);
      if (out && out.startsWith(`data:${encoding.type}`) && out.length <= limit) return out;
    }
  }
  return null;
}
