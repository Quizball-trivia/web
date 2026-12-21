import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { timeoutSignal } from "@/lib/timeoutSignal";
import type { CollectionEntry } from "@/features/profile/season3/collection/api";

/**
 * The server's unlock feed (/api/v1/unlocks): what the member newly earned, claimed by one device, tagged "New" in the
 * Collection, marked seen. Typed here until the generated API types carry it. Every answer says whether the feed is on.
 */

export type UnlockKind = "item" | "badge" | "title";

export interface UnlockEvent {
  id: string;
  kind: UnlockKind;
  ref: string;
  createdAt: string;
  display: {
    slug?: string;
    slot?: string;
    itemId?: string;
    rarity?: string | null;
    name?: Record<string, string>;
    source?: string | null;
    badge?: string;
    grade?: number;
    scope?: string;
    titleId?: string;
    titleRef?: string;
  };
  /** Shaped like a Collection entry, so the moment draws it as the Collection does. */
  entry: CollectionEntry;
}

export interface UnlockPending { enabled: boolean; count: number }
export interface UnlockClaim {
  enabled: boolean;
  /** Proves this device's claim to /seen; null when nothing was claimed. */
  claimToken: string | null;
  expiresAt: string | null;
  /** How long the claim is this device's (another device may take it over after): counted from receipt, not clocks. */
  expiresInMs: number;
  events: UnlockEvent[];
}

export type ClaimResult = UnlockClaim & { uncertain?: true };

/** `owner`: the account the request is for; the server refuses it (409) when the session is someone else's. */
async function authed(path: string, init: RequestInit = {}, owner?: string): Promise<Response | null> {
  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) return null;
  return fetch(`${API_BASE_URL}/api/v1/unlocks${path}`, {
    ...init,
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...expectedUserHeaders(owner) },
    signal: timeoutSignal(15_000),
  });
}

/** Off (an older server answers 404), signed out or unreachable: `{ enabled: false }`. */
export async function fetchUnlockPending(): Promise<UnlockPending> {
  const res = await authed("/pending-count").catch(() => null);
  if (!res?.ok) return { enabled: false, count: 0 };
  return (await res.json()) as UnlockPending;
}

/** Nothing claimed for sure: refused, signed out, or the feed is off. */
const NONE: ClaimResult = { enabled: false, claimToken: null, expiresAt: null, expiresInMs: 0, events: [] };
/** No answer (offline, timed out, aborted, 5xx, unreadable): the server may have claimed a batch it never told us about. */
const UNCERTAIN: ClaimResult = { ...NONE, uncertain: true };

/** Claims for `owner` only (another account signed in meanwhile: refused, nothing shown). `limit`: the server's default (5) when left out, 20 at most. */
export async function claimUnlocks(owner: string, limit?: number): Promise<ClaimResult> {
  let res: Response | null;
  try {
    res = await authed("/claim", { method: "POST", body: JSON.stringify(limit ? { limit } : {}) }, owner);
  } catch {
    return UNCERTAIN;
  }
  if (!res) return NONE;
  if (res.status >= 500) return UNCERTAIN;
  if (!res.ok) return NONE;
  try {
    return (await res.json()) as UnlockClaim;
  } catch {
    return UNCERTAIN;
  }
}

/**
 * `seen`: how many the server marked (fewer than sent: the lease had run out, or they were marked already). `retry`: no
 * answer, so they may still be unmarked under a lease that holds. Refused (another account, signed out): neither.
 */
export type SeenResult = { ok: true; seen: number } | { ok: false; retry: boolean };

export async function markUnlocksSeen(owner: string, claimToken: string, ids: string[]): Promise<SeenResult> {
  if (ids.length === 0) return { ok: true, seen: 0 };
  let res: Response | null;
  try {
    res = await authed("/seen", { method: "POST", body: JSON.stringify({ ids, claimToken }) }, owner);
  } catch {
    return { ok: false, retry: true };
  }
  if (!res) return { ok: false, retry: false };
  if (res.status >= 500 || res.status === 429) return { ok: false, retry: true };
  if (!res.ok) return { ok: false, retry: false };
  try {
    const body = (await res.json()) as { enabled?: boolean; seen?: number };
    return { ok: true, seen: body.enabled === false ? 0 : body.seen ?? 0 };
  } catch {
    return { ok: false, retry: true };
  }
}
