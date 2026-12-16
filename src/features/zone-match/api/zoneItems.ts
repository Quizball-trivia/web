"use client";

/**
 * Season 3: Quiz Match items on the server (backend store + zone-items). The locker (helpline counts, owned cosmetics,
 * equipped), the catalogue prices, coin purchases with a request id kept across retries (a retry never charges twice),
 * and equipping. Every change tells this tab's caches and the other tabs (BroadcastChannel); the locker and the wallet
 * are refetched on focus and reconnect too. Guests have no locker: everything reads as empty and buying asks to sign in.
 */

import { useCallback, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/api";
import { expectedUserHeaders, isAccountMismatch } from "@/lib/auth/expectedUser";
import { useStoreProducts, useStoreWallet } from "@/lib/queries/store.queries";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useAuthStore } from "@/stores/auth.store";
import { SEASON_3_ENABLED } from "@/lib/config";
import { setBallStyle, BALL_STYLES, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import type { HelplineId } from "@/features/play-redesign/helplines/helplineDefs";
import type { CosmeticKind } from "@/features/play-redesign/helplines/locker";
import { createRealtimeCommandId } from "@/lib/realtime/command-id";

export const HELPLINE_IDS: readonly HelplineId[] = ["fifty", "fans", "freeze", "second", "swap", "noise", "shuffle", "fog"];
const EMPTY_BAG = Object.fromEntries(HELPLINE_IDS.map((id) => [id, 0])) as Record<HelplineId, number>;
export const FREE_DEFAULTS: Record<CosmeticKind, string> = { celebration: "classic", ball: "classic", tifo: "matchday-mix" };

export interface ZoneLocker {
  enabled: boolean;
  helplines: Record<HelplineId, number>;
  owned: Record<CosmeticKind, string[]>;
  equipped: Record<CosmeticKind, string>;
}

/** Prefix of every account's locker: invalidate with it; read with `lockerKey(viewer)`. */
export const LOCKER_KEY = ["zone-match", "locker"] as const;
export const lockerKey = (viewer: string) => [...LOCKER_KEY, viewer] as const;

/** The locker as the server sends it (GET /locker, and the full answer of PUT /loadout), as this app keeps it. */
export const toZoneLocker = (data: { enabled: boolean; helplines: Partial<Record<HelplineId, number>>; owned: ZoneLocker["owned"]; equipped: ZoneLocker["equipped"] }): ZoneLocker => ({
  enabled: data.enabled,
  helplines: { ...EMPTY_BAG, ...data.helplines },
  owned: data.owned,
  equipped: data.equipped,
});

const signedInAs = () => {
  const s = useAuthStore.getState();
  return s.status === "authenticated" ? s.user?.id : undefined;
};

/** A request signed by another account than the one it was made for (the server's 409 account_mismatch). */
const accountChanged = (error: unknown) => {
  if (!(error instanceof ApiError)) return false;
  const data = error.data as { code?: string; error?: { code?: string } } | null;
  return isAccountMismatch(error.status, data?.code ?? data?.error?.code ?? null);
};
const CHANNEL = "qb-zone-items";
/**
 * This tab's mark on its messages. A BroadcastChannel also delivers to the other channel objects of the same page (one
 * per mounted locker), which would refetch what this tab has just invalidated once per screen that shows it.
 */
const TAB_ID = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** Whether a channel message came from another tab (older tabs send a bare "changed"). */
export const fromOtherTab = (data: unknown): boolean => !(typeof data === "object" && data !== null && (data as { from?: unknown }).from === TAB_ID);

/** Tells this tab's caches and every other tab that the locker or the wallet changed. */
export function useZoneItemsSync(): () => void {
  const queryClient = useQueryClient();
  return useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: LOCKER_KEY });
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
    // A bundle's price depends on what is owned.
    void queryClient.invalidateQueries({ queryKey: ["zone-match", "quote"] });
    try {
      const channel = new BroadcastChannel(CHANNEL);
      channel.postMessage({ type: "changed", from: TAB_ID });
      channel.close();
    } catch {
      // No BroadcastChannel (old browser): other tabs catch up on focus.
    }
  }, [queryClient]);
}

/**
 * The signed-in player's locker (null for a guest, while it loads, or with Season 3 off: nothing is read then). Cached
 * per account, and each read names its account, so one account's locker (and ball) never lands on another's.
 */
export function useZoneLocker(enabled = true) {
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const viewer = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: lockerKey(viewer ?? ""),
    enabled: enabled && signedIn && SEASON_3_ENABLED && !!viewer,
    staleTime: 30_000,
    // Every screen that shows it reads it fresh (a cancelled match may just have given items back).
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    // A refused read (a burst of 429s, a blip) is retried with backoff: until it lands nothing is shown as unowned. One
    // signed by another account is dropped: that account's own read follows.
    retry: (count, error) => !accountChanged(error) && count < 3,
    queryFn: async ({ queryKey }): Promise<ZoneLocker> => {
      return toZoneLocker(await apiFetch("get", "/api/v1/zone-match/locker", { headers: expectedUserHeaders(queryKey[2]) }));
    },
  });
  // Another tab bought, equipped or played: refetch here too.
  useEffect(() => {
    if (!enabled || !signedIn || !SEASON_3_ENABLED || typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (event: MessageEvent) => {
      if (!fromOtherTab(event.data)) return;
      void queryClient.invalidateQueries({ queryKey: LOCKER_KEY });
      void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
    };
    return () => channel.close();
  }, [enabled, signedIn, queryClient]);
  const on = enabled && signedIn && SEASON_3_ENABLED;
  // The equipped ball follows the account: the 3D ball and the shop read the local ball store. A disabled locker (the
  // prototype sandbox) can still see cached data, and must not write it over the sandbox ball.
  const ball = !on || (process.env.NODE_ENV === "development" && query.data?.enabled === false) ? undefined : query.data?.equipped.ball;
  useEffect(() => {
    if (viewer && ball && BALL_STYLES.some((b) => b.id === ball)) setBallStyle(ball as BallStyle, viewer);
  }, [ball, viewer]);
  return { signedIn, locker: on ? query.data ?? null : null, loading: on && query.isLoading, failed: on && !query.data && query.isError && !accountChanged(query.error) };
}

/** Self-only surfaces. Other accounts always use that player's public flair. */
export function useOwnedBall(enabled = true): string | null {
  const { locker } = useZoneLocker(enabled);
  return locker?.enabled && locker.owned.ball.includes(locker.equipped.ball) ? locker.equipped.ball : null;
}

/** Catalogue prices per web id (from the store's products: slug zm_<kind>_<id>, the exact web id in the metadata). */
export interface ZoneCatalogue {
  helpline: Partial<Record<HelplineId, { slug: string; price: number }>>;
  pack: Record<string, { slug: string; price: number }>;
  cosmetic: Record<string, { slug: string; price: number }>;
  bundle: Record<string, { slug: string; price: number }>;
  /** The store's products have loaded: a missing entry now means off sale, not "not known yet". */
  ready: boolean;
}

const cosmeticKey = (kind: CosmeticKind, id: string) => `${kind}:${id}`;

export function useZoneCatalogue(): ZoneCatalogue {
  const products = useStoreProducts();
  return useMemo(() => {
    const out: ZoneCatalogue = { helpline: {}, pack: {}, cosmetic: {}, bundle: {}, ready: products.isSuccess };
    for (const p of products.data?.items ?? []) {
      const m = (p.metadata ?? {}) as { game?: string; helplineId?: HelplineId; packId?: string; slot?: CosmeticKind; itemId?: string; bundleId?: string };
      if (m.game !== "zone_match") continue;
      const entry = { slug: p.slug, price: p.priceCents };
      if (p.type === "helpline" && m.helplineId) out.helpline[m.helplineId] = entry;
      else if (p.type === "helpline_pack" && m.packId) out.pack[m.packId] = entry;
      else if (p.type === "cosmetic" && m.slot && m.itemId) out.cosmetic[cosmeticKey(m.slot, m.itemId)] = entry;
      else if (p.type === "cosmetic_bundle" && m.bundleId) out.bundle[m.bundleId] = entry;
    }
    return out;
  }, [products.data, products.isSuccess]);
}

export const cosmeticPrice = (catalogue: ZoneCatalogue, kind: CosmeticKind, id: string) => catalogue.cosmetic[cosmeticKey(kind, id)] ?? null;

/** What a bundle costs this account now (the server's exact quote: 25 % off the items not owned yet). */
export function useBundleQuote(slug: string | null, enabled = true) {
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  return useQuery({
    queryKey: ["zone-match", "quote", slug],
    enabled: signedIn && SEASON_3_ENABLED && !!slug && enabled,
    staleTime: 10_000,
    queryFn: async () => apiFetch("get", "/api/v1/zone-match/quote/{slug}", { params: { slug: slug! } }),
  });
}

export type PurchaseFailure = "insufficient_coins" | "already_owned" | "unavailable" | "price_changed" | "sign_in" | "failed";

/** Purchase intents in memory too (sessionStorage may be blocked): account + slug → request id. */
const intents = new Map<string, string>();
const intentStore = {
  get(key: string): string | null {
    try {
      return sessionStorage.getItem(key) ?? intents.get(key) ?? null;
    } catch {
      return intents.get(key) ?? null;
    }
  },
  set(key: string, id: string) {
    intents.set(key, id);
    try {
      sessionStorage.setItem(key, id);
    } catch {
      // Memory only.
    }
  },
  clear(key: string) {
    intents.delete(key);
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Nothing to clear.
    }
  },
};

/** The store's own refusals of a purchase (it read the request and said no): the intent is over. */
const isStoreRefusal = (error: unknown) => error instanceof ApiError && [400, 404, 409].includes(error.status);

/**
 * Buys a game item with coins. The request id for (account, slug) is kept until the store answers with a receipt or a
 * refusal of its own (sessionStorage and memory, so a retry after a lost answer, a 401/429 or a reload sends the same
 * intent): the store then returns the first receipt, never a second charge. `maxPrice`: what the confirm showed — a
 * higher price now is refused (price_changed), never charged.
 */
export function useBuyZoneItem() {
  const sync = useZoneItemsSync();
  const userId = useAuthStore((s) => s.user?.id ?? "anon");
  const mutation = useMutation({
    mutationFn: async ({ slug, maxPrice }: { slug: string; maxPrice?: number }) => {
      const key = `qb.zoneItems.intent.${userId}.${slug}`;
      let requestId = intentStore.get(key);
      if (!requestId) {
        requestId = createRealtimeCommandId();
        intentStore.set(key, requestId);
      }
      try {
        const result = await apiFetch("post", "/api/v1/store/purchase-coins", { body: { productSlug: slug, requestId, ...(maxPrice !== undefined ? { maxPrice } : {}) } });
        intentStore.clear(key);
        return result;
      } catch (error) {
        if (isStoreRefusal(error)) intentStore.clear(key);
        throw error;
      }
    },
    onSettled: sync,
  });
  const buy = useCallback(
    async (slug: string, maxPrice?: number): Promise<{ ok: true; granted: Record<string, number> } | { ok: false; reason: PurchaseFailure }> => {
      try {
        const result = await mutation.mutateAsync({ slug, maxPrice });
        return { ok: true, granted: result.receipt?.granted ?? {} };
      } catch (error) {
        return { ok: false, reason: failureOf(error) };
      }
    },
    [mutation],
  );
  return { buy, busy: mutation.isPending };
}

function failureOf(error: unknown): PurchaseFailure {
  if (!(error instanceof ApiError)) return "failed";
  const code = (error.data as { code?: string; error?: { code?: string } } | null)?.code ?? (error.data as { error?: { code?: string } } | null)?.error?.code ?? "";
  if (error.status === 401 || error.status === 403) return "sign_in";
  if (/already_owned/i.test(code)) return "already_owned";
  if (/price_changed/i.test(code)) return "price_changed";
  if (/unavailable/i.test(code) || error.status === 404) return "unavailable";
  if (error.status === 400) return "insufficient_coins";
  return "failed";
}

/** Equips a cosmetic (the free default: null). */
export function useEquipZoneItem() {
  const sync = useZoneItemsSync();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async ({ kind, id, owner }: { kind: CosmeticKind; id: string; owner: string }) =>
      apiFetch("put", "/api/v1/zone-match/loadout", { body: { [kind]: id === FREE_DEFAULTS[kind] ? null : id }, headers: expectedUserHeaders(owner) }),
    onSuccess: (data, { owner }) => {
      queryClient.setQueryData(lockerKey(owner), (old: ZoneLocker | undefined) => (old ? { ...old, equipped: data.equipped } : old));
    },
    onSettled: sync,
  });
  return {
    equip: useCallback(async (kind: CosmeticKind, id: string) => {
      const owner = signedInAs();
      if (!owner) return false;
      try {
        const locker = await mutation.mutateAsync({ kind, id, owner });
        // The ball the pitch draws follows what the server confirmed (for this account only).
        if (kind === "ball" && BALL_STYLES.some((b) => b.id === locker.equipped.ball)) setBallStyle(locker.equipped.ball as BallStyle, owner);
        return true;
      } catch {
        return false;
      }
    }, [mutation]),
    busy: mutation.isPending,
  };
}

/** The wallet's coins for the shop (null while unknown; 0 for a guest). */
export function useZoneCoins(): number | null {
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const wallet = useStoreWallet({ enabled: signedIn });
  return signedIn ? wallet.data?.coins ?? null : 0;
}
