import { useMemo, useSyncExternalStore } from "react";

import type { CoinBundle } from "./bundles.api";
import type { BundleParts } from "./model";

export type BundleEntry = { bundle: CoinBundle; parts: BundleParts };

/**
 * A bundle purchase that was sent without an authoritative answer yet (no reply, a timeout, 401, 5xx, account_mismatch):
 * maybe charged. Retry sends exactly this request again; the server replays the first receipt by request id. `snapshot`:
 * the bundle as it was shown, so the request stays visible after the bundle leaves the list.
 */
export interface UnresolvedBundle {
  owner: string;
  slug: string;
  requestId: string;
  choice: string | null;
  maxPrice: number;
  snapshot: BundleEntry;
}

/** The server read this request and said no: nothing was charged for it, so it is resolved. */
const NOTHING_CHARGED = new Set([
  "not_enough_coins", "price_changed", "already_owned", "already_claimed", "item_unavailable", "earn_only",
  "request_id_reused", "VALIDATION_ERROR", "NOT_FOUND",
]);

export function refusalResolves(code: string, details: { reason?: string }): boolean {
  return NOTHING_CHARGED.has(code) || (code === "CONFLICT" && details.reason === "checkout_open");
}

// In memory for this page view only (no browser storage): a reload forgets them, by design (ECONOMY.md §14).
let entries: readonly UnresolvedBundle[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const keyOf = (owner: string, slug: string) => `${owner}\u0000${slug}`;

export const unresolvedBundles = {
  get(owner: string, slug: string): UnresolvedBundle | null {
    return entries.find((e) => keyOf(e.owner, e.slug) === keyOf(owner, slug)) ?? null;
  },
  /** Saves (or keeps) the request for its account + bundle; never touches another bundle's or account's. */
  put(entry: UnresolvedBundle) {
    entries = [...entries.filter((e) => keyOf(e.owner, e.slug) !== keyOf(entry.owner, entry.slug)), entry];
    emit();
  },
  /** Clears it only if it is still this request (an authoritative answer for it came back). */
  resolve(owner: string, slug: string, requestId: string) {
    const next = entries.filter((e) => !(e.owner === owner && e.slug === slug && e.requestId === requestId));
    if (next.length === entries.length) return;
    entries = next;
    emit();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  snapshot: () => entries,
  resetForTests() {
    entries = [];
    emit();
  },
};

/** This account's unresolved requests; other accounts' stay stored but are never shown or sent. */
export function useUnresolvedBundles(owner: string | null): UnresolvedBundle[] {
  const all = useSyncExternalStore(unresolvedBundles.subscribe, unresolvedBundles.snapshot, unresolvedBundles.snapshot);
  return useMemo(() => (owner ? all.filter((e) => e.owner === owner) : []), [all, owner]);
}
