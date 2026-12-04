import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { timeoutSignal } from "@/lib/timeoutSignal";
import type { CollectionEntry } from "@/features/profile/season3/collection/api";

/**
 * The server's unlock feed (/api/v1/unlocks): what the member newly earned, claimed by one device, shown once, marked
 * seen. Typed here until the generated API types carry it. Every answer says whether the feed is on.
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

const NONE: UnlockClaim = { enabled: false, claimToken: null, expiresAt: null, expiresInMs: 0, events: [] };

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

/** Claims for `owner` only (another account signed in meanwhile: refused, nothing shown). */
export async function claimUnlocks(owner: string): Promise<UnlockClaim> {
  const res = await authed("/claim", { method: "POST", body: "{}" }, owner).catch(() => null);
  if (!res?.ok) return NONE;
  return (await res.json()) as UnlockClaim;
}

/** Best effort: an unacknowledged claim is handed out again after two minutes. */
export async function markUnlocksSeen(owner: string, claimToken: string, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await authed("/seen", { method: "POST", body: JSON.stringify({ ids, claimToken }) }, owner).catch(() => null);
}
