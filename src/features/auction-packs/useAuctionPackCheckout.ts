"use client";

import { nativeStore, buyNative } from "@/features/store/nativeBilling";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/api";
import { ApiError } from "@/lib/api/api";
import { fetchRealMoneyPurchase, startRealMoneyCheckout, type RealMoneyPurchase } from "@/features/store/coins/realMoney";
import type { Auction2Footballer } from "@/features/auction2/types";
import { useAuthStore } from "@/stores/auth.store";

/*
 * Paid Auction packs (owner 2026-12-16): All-Stars is free, the other packs are $0.99 each or all of them for $4.99.
 * Bought from the Auction room. Stripe opens in a new tab so the buyer keeps their seat; this tab follows the payment
 * and opens the pack as soon as it lands.
 */

export interface AuctionPackOffer {
  slug: string;
  packs: string[];
  quoteHash: string;
  /** What Stripe will charge; null when the server did not say. */
  priceCents: number | null;
}

export interface MyAuctionPacks {
  held: string[];
  /** Taken back by a refund or dispute still open: not held, and not sold again until it settles. */
  onHold: string[];
  offers: AuctionPackOffer[];
  /** The buyer's open pack checkouts as of this read: a Buy from here may replace these and no others. */
  openCheckouts: string[];
}

export const MY_AUCTION_PACKS_KEY = ["auction", "packs", "mine"] as const;

function priceOf(quote: unknown): number | null {
  const cents = (quote && typeof quote === "object" ? quote : {}) as { priceCents?: unknown };
  return typeof cents.priceCents === "number" ? cents.priceCents : null;
}

function parseMine(raw: unknown): MyAuctionPacks {
  const body = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const strings = (value: unknown) => (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : []);
  const offers = (Array.isArray(body.offers) ? body.offers : []).flatMap((entry): AuctionPackOffer[] => {
    const offer = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>;
    return typeof offer.slug === "string" && typeof offer.quoteHash === "string"
      ? [{ slug: offer.slug, packs: strings(offer.packs), quoteHash: offer.quoteHash, priceCents: priceOf(offer.quote) }]
      : [];
  });
  return { held: strings(body.held), onHold: strings(body.onHold), offers, openCheckouts: strings(body.openCheckouts) };
}

/** The signed-in account's packs and what is still on sale to it; nothing for a guest. */
export function useMyAuctionPacks(enabled: boolean) {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id ?? null : null));
  return useQuery({
    queryKey: [...MY_AUCTION_PACKS_KEY, userId],
    // The generated API types predate this route.
    queryFn: async () => parseMine(await api.GET("/api/v1/auction/packs/mine" as never)),
    enabled: enabled && userId !== null,
    staleTime: 30_000,
  });
}

const PREVIEW_TIMEOUT_MS = 6_000;

/** A pack's five headline cards, for its opening. Empty when it can't be read in time: the opening shows the pack alone. */
export async function fetchPackPreview(slug: string): Promise<Auction2Footballer[]> {
  let timer = 0;
  try {
    const raw = (await Promise.race([
      api.GET(`/api/v1/auction/packs/${encodeURIComponent(slug)}/preview` as never),
      new Promise<null>((resolve) => {
        timer = window.setTimeout(() => resolve(null), PREVIEW_TIMEOUT_MS);
      }),
    ])) as { cards?: unknown } | null;
    return Array.isArray(raw?.cards) ? (raw.cards as Auction2Footballer[]) : [];
  } catch {
    return [];
  } finally {
    window.clearTimeout(timer);
  }
}

const OPENED_KEY = (sessionId: string) => `qb:auction-pack-opened:${sessionId}`;

/** The payment tab opened this purchase's pack (it lands there first): the room then only says it is unlocked. */
export function markOpenedInReturnTab(sessionId: string): void {
  try {
    window.localStorage.setItem(OPENED_KEY(sessionId), String(Date.now()));
  } catch {
    // Storage off: both tabs open the pack.
  }
}

export function openedInReturnTab(sessionId: string): boolean {
  try {
    return window.localStorage.getItem(OPENED_KEY(sessionId)) !== null;
  } catch {
    return false;
  }
}

/**
 * changed: the offer is no longer what the sheet showed (a pack left the bundle, the price moved); timeout: no answer in
 * time; refundPending: a refund or dispute for it is still open.
 */
export type CheckoutFailure = "signIn" | "popupBlocked" | "owned" | "busy" | "refunded" | "refundedDone" | "failed" | "changed" | "timeout" | "refundPending";

/**
 * How a settled purchase that unlocked nothing ended: "owned" (paid for packs already held: that payment is refunded),
 * "refunded" (refunded or disputed for another reason), or null (never charged, or failed).
 */
export function refundOutcome(data: RealMoneyPurchase | undefined): "owned" | "refunded" | "open" | null {
  if (!data || data.voided) return null;
  if (data.reversalOpen) return "open";
  const result = data.result;
  if (result && (result.nothingLeft || result.duplicateOf || result.redundantOf)) return "owned";
  if (data.status === "completed" && (result?.packs?.length ?? 0) === 0) return "owned";
  return data.status === "refunded" ? "refunded" : null;
}

/** Both tabs must agree that the payment actually granted packs to this account. */
export function unlockedPacks(data: RealMoneyPurchase | undefined): string[] {
  if (!data || data.status !== "completed" || data.voided || refundOutcome(data)) return [];
  return data.result?.packs ?? [];
}

const POLL_MS = 2_000;

/** A purchase whose outcome is known: paid (or refunded), voided, or failed (its checkout was replaced or expired). */
function settledStatus(data: RealMoneyPurchase): boolean {
  return data.status === "completed" || data.status === "refunded" || data.status === "failed" || Boolean(data.voided);
}
const GIVE_UP_MS = 15 * 60_000;
/** Opening the checkout, both steps together: past this the sheet is freed and this attempt's requests are cancelled. */
const START_TIMEOUT_MS = 20_000;

class StartTimeout extends Error {}

/** Settles with the work, or fails as soon as this attempt is cancelled (even if the request ignores the signal). */
function untilAborted<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new StartTimeout());
  return Promise.race([
    work,
    new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(new StartTimeout()), { once: true })),
  ]);
}

/** What the room needs to buy a pack: start, follow, and the packs a landed payment unlocked. */
export function useAuctionPackCheckout(handlers: {
  onUnlocked: (packs: string[], sessionId: string) => void;
  onFailure: (failure: Exclude<CheckoutFailure, "popupBlocked">) => void;
}) {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id ?? null : null));
  const [starting, setStarting] = useState(false);
  const [session, setSession] = useState<{ id: string; url: string; owner: string; since: number; tabOpened: boolean } | null>(null);
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  const purchase = useQuery({
    queryKey: ["auction", "packs", "purchase", userId, session?.id ?? null],
    queryFn: () => fetchRealMoneyPurchase(session!.id),
    enabled: session !== null && session.owner === userId,
    retry: false,
    refetchInterval: (q) => {
      const data = q.state.data as RealMoneyPurchase | undefined;
      if (data && settledStatus(data)) return false;
      return session && Date.now() - session.since > GIVE_UP_MS ? false : POLL_MS;
    },
  });

  const done = purchase.data !== undefined && settledStatus(purchase.data);
  const settledFor = useRef<string | null>(null);
  useEffect(() => {
    if (!session || session.owner !== userId || !done || settledFor.current === session.id) return;
    const packs = unlockedPacks(purchase.data);
    const settle = () => {
      const auth = useAuthStore.getState();
      if (auth.status !== "authenticated" || auth.user?.id !== session.owner || settledFor.current === session.id) return;
      settledFor.current = session.id;
      setSession(null);
      void queryClient.invalidateQueries({ queryKey: MY_AUCTION_PACKS_KEY });
      if (packs.length > 0) {
        handlersRef.current.onUnlocked(packs, session.id);
        return;
      }
      // Paid but nothing left to give (every pack already held): that payment is refunded, not "never charged".
      const outcome = refundOutcome(purchase.data);
      handlersRef.current.onFailure(outcome === "owned" ? "refunded" : outcome === "refunded" ? "refundedDone" : outcome === "open" ? "refundPending" : "failed");
    };
    if (packs.length === 0 || document.visibilityState === "visible") {
      settle();
      return;
    }
    // Keep the owner and session until reveal. Switching accounts or leaving removes the listener.
    const onVisible = () => { if (document.visibilityState === "visible") settle(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [session, userId, done, purchase.data, queryClient]);

  // The status can't be read (signed out, gone), or no answer in time: stop waiting and say so. A payment that lands
  // later still unlocks the pack (the room refreshes when it does).
  const unreadable = purchase.isError;
  useEffect(() => {
    if (!session || session.owner !== userId || done || !unreadable) return;
    const status = purchase.error instanceof ApiError ? purchase.error.status : 0;
    handlersRef.current.onFailure(status === 401 ? "signIn" : "timeout");
    setSession(null);
  }, [session, userId, done, unreadable, purchase.error]);
  useEffect(() => {
    if (!session || done || session.owner !== userId) return;
    const id = window.setTimeout(() => {
      handlersRef.current.onFailure("timeout");
      setSession(null);
    }, Math.max(0, session.since + GIVE_UP_MS - Date.now()));
    return () => window.clearTimeout(id);
  }, [session, userId, done]);

  // Another account signed in meanwhile: what was being paid was the other account's.
  useEffect(() => {
    if (session && session.owner !== userId) setSession(null);
  }, [session, userId]);

  /** Call straight from the click: the new tab must open before anything is awaited, or the browser blocks it. */
  /** `shown`: the packs and price the sheet showed for this product; if the offer no longer matches, nothing is bought. */
  const buy = useCallback(async (productSlug: string, shown?: { packs: readonly string[]; priceCents?: number }) => {
    const fail = (failure: Exclude<CheckoutFailure, "popupBlocked">) => handlersRef.current.onFailure(failure);
    if (!userId) {
      fail("signIn");
      return;
    }
    if (starting) return;
    // Freeze the list at the click. Even the quote refresh below might stall until a newer checkout exists.
    const seen = queryClient.getQueryData<MyAuctionPacks>([...MY_AUCTION_PACKS_KEY, userId])?.openCheckouts ?? [];
    const tab = nativeStore ? null : window.open("", "_blank");
    if (tab) tab.opener = null;
    setStarting(true);
    // This attempt's own requests: a later Buy never shares or cancels them.
    const attempt = new AbortController();
    const deadline = window.setTimeout(() => attempt.abort(), START_TIMEOUT_MS);
    try {
      const mine = parseMine(await untilAborted(api.GET("/api/v1/auction/packs/mine" as never, { signal: attempt.signal } as never), attempt.signal));
      if (useAuthStore.getState().user?.id !== userId) {
        tab?.close();
        return;
      }
      queryClient.setQueryData([...MY_AUCTION_PACKS_KEY, userId], mine);
      const offer = mine.offers.find((entry) => entry.slug === productSlug);
      if (!offer) {
        tab?.close();
        // Not on sale any more: owned only if every pack is really held; a refund still open; else it was pulled.
        const held = new Set(mine.held);
        const onHold = new Set(mine.onHold);
        const packs = shown?.packs ?? [];
        fail(packs.length > 0 && packs.every((slug) => held.has(slug)) ? "owned" : packs.some((slug) => onHold.has(slug)) ? "refundPending" : "changed");
        void queryClient.invalidateQueries({ queryKey: ["auction", "friendly-options"] });
        return;
      }
      // The price shown must be the price charged (an offer without one is not trusted).
      const priceMoved = shown?.priceCents !== undefined && offer.priceCents !== shown.priceCents;
      if (shown && (priceMoved || [...shown.packs].sort().join(",") !== [...offer.packs].sort().join(","))) {
        tab?.close();
        fail("changed");
        void queryClient.invalidateQueries({ queryKey: ["auction", "friendly-options"] });
        return;
      }
      if (nativeStore) {
        window.clearTimeout(deadline);
        // The store may still complete a purchase after a bridge timeout.
        const result = await buyNative(productSlug, offer.quoteHash).catch(() => null);
        await queryClient.invalidateQueries({ queryKey: [...MY_AUCTION_PACKS_KEY, userId] });
        if (useAuthStore.getState().user?.id !== userId) return;
        if (!result?.purchaseId) fail("timeout");
        else handlersRef.current.onUnlocked([...offer.packs], result.purchaseId);
        return;
      }
      const started = (await untilAborted(startRealMoneyCheckout({ productSlug, quoteHash: offer.quoteHash, standard: false, locale: document.documentElement.lang || "en", expectedUser: userId, signal: attempt.signal, replaces: mine.openCheckouts.filter((id) => seen.includes(id)) }), attempt.signal)) as { url: string; sessionId?: string };
      const sessionId = started.sessionId ?? new URL(started.url).pathname.split("/").pop() ?? "";
      if (useAuthStore.getState().user?.id !== userId) {
        tab?.close();
        return;
      }
      if (tab) tab.location.href = started.url;
      setSession({ id: sessionId, url: started.url, owner: userId, since: Date.now(), tabOpened: tab !== null });
    } catch (error) {
      tab?.close();
      if (error instanceof StartTimeout || attempt.signal.aborted) {
        fail("failed");
        return;
      }
      const status = error instanceof ApiError ? error.status : 0;
      const code = error instanceof ApiError && typeof error.data === "object" && error.data !== null ? (error.data as { code?: unknown }).code : undefined;
      if (status === 401) fail("signIn");
      else if (code === "already_owned") fail("owned");
      else if (code === "reversal_pending") fail("refundPending");
      else if (code === "CONFLICT") fail("busy");
      else fail("failed");
      if (code === "already_owned" || code === "price_changed") void queryClient.invalidateQueries({ queryKey: MY_AUCTION_PACKS_KEY });
    } finally {
      window.clearTimeout(deadline);
      setStarting(false);
    }
  }, [queryClient, starting, userId]);

  /** Stop waiting here. A payment made later still unlocks the pack (the room refreshes when it lands). */
  const cancel = useCallback(() => {
    setSession(null);
    void queryClient.invalidateQueries({ queryKey: MY_AUCTION_PACKS_KEY });
  }, [queryClient]);

  return {
    buy,
    cancel,
    starting,
    /** Waiting for the payment in the other tab. */
    paying: session !== null,
    /** The checkout page, for a pop-up blocker: the buyer opens it with a real click. */
    checkoutUrl: session && !session.tabOpened ? session.url : null,
  };
}
