/** Server-side reads for the public pages. They never throw: a page renders its static content when the API is down. */
import { API_BASE_URL } from "@/lib/config";
import type { Catalogue, Invite } from "./adsTypes";
import { toCatalogue, toInvite } from "./normalize";

/** A reader that gives up after a few seconds, so a slow API never holds a public page. */
async function get(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4_000);
  try {
    return await fetch(url, { ...init, headers: { Accept: "application/json" }, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const BASE = `${API_BASE_URL.replace(/\/+$/, "")}/api/v1/ads/public`;

export async function fetchCatalogue(): Promise<Catalogue | null> {
  try {
    // The API caches the catalogue for five minutes; so do we.
    const response = await get(`${BASE}/catalogue`, { next: { revalidate: 300 } } as RequestInit);
    if (!response.ok) return null;
    return toCatalogue(await response.json());
  } catch {
    return null;
  }
}

export type InviteLookup = { state: "found"; invite: Invite } | { state: "unknown" } | { state: "unavailable" };

export async function fetchInvite(slug: string): Promise<InviteLookup> {
  try {
    const response = await get(`${BASE}/invites/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (response.status === 404) return { state: "unknown" };
    if (!response.ok) return { state: "unavailable" };
    const invite = toInvite(await response.json());
    return invite ? { state: "found", invite } : { state: "unknown" };
  } catch {
    return { state: "unavailable" };
  }
}
