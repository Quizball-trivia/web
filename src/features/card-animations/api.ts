"use client";

/**
 * Season 3 card animations on the server: the locker (owned ids, the picked one, the Animate-my-card switch), the
 * catalogue prices (store products with metadata.game "profile"), coin purchases with a request id kept across retries
 * (a double click or a retry after a lost answer never charges twice), picking and switching on/off.
 */

import { useCallback, useMemo } from "react";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import { noted } from "@/features/store/maybeOwned";
import { ApiError } from "@/lib/api/api";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { accountMismatch } from "@/features/flair/api";
import { SEASON_3_ENABLED } from "@/lib/config";
import { createRealtimeCommandId } from "@/lib/realtime/command-id";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useStoreProducts } from "@/lib/queries/store.queries";
import { useAuthStore } from "@/stores/auth.store";
import { CARD_ANIMATION_FREE_DEFAULT, isCardAnimationId, isCardMoveId, type CardAnimationId, type CardMoveId } from "./catalog";

export interface CardAnimationLocker {
  enabled: boolean;
  owned: CardMoveId[];
  equipped: CardMoveId;
  on: boolean;
}

/** Per account: a late answer for one account never lands in another's cache. */
export const cardAnimationLockerKey = (userId: string | undefined) => ["profile-items", "card-animations", userId ?? "anon"] as const;
const lockerKey = cardAnimationLockerKey;
const QUOTE_KEY = ["profile-items", "quote"] as const;

export function toLocker(data: { enabled: boolean; owned: string[]; equipped: string; on: boolean }): CardAnimationLocker {
  return {
    enabled: data.enabled,
    owned: data.owned.filter(isCardMoveId),
    // An id this web build doesn't know yet plays the free default.
    equipped: isCardMoveId(data.equipped) ? data.equipped : CARD_ANIMATION_FREE_DEFAULT,
    on: data.on,
  };
}

/** The signed-in player's card animations (null for a guest, while loading, or with Season 3 off). */
export function useCardAnimationLocker(enabled = true) {
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const userId = useAuthStore((s) => s.user?.id);
  const on = signedIn && SEASON_3_ENABLED && enabled && !!userId;
  const query = useQuery({
    queryKey: lockerKey(userId),
    enabled: on,
    staleTime: 30_000,
    // Answered for another account: no data for this one (its own read follows when it is the signed-in one).
    retry: (count, error) => !accountMismatch(error) && count < 3,
    queryFn: async ({ queryKey }) => toLocker(await apiFetch("get", "/api/v1/profile-items/card-animations", { headers: expectedUserHeaders(queryKey[2] === "anon" ? null : queryKey[2]) })),
  });
  return { locker: on ? query.data ?? null : null, failed: on && !query.data && query.isError && !accountMismatch(query.error), signedIn };
}

/** Catalogue: animation id → its product (slug + price) while on sale; plus the bundle. */
export interface CardAnimationCatalogue {
  items: Partial<Record<CardAnimationId, { slug: string; price: number }>>;
  bundle: { slug: string; price: number; items: string[] } | null;
  ready: boolean;
}

export function useCardAnimationCatalogue(): CardAnimationCatalogue {
  const products = useStoreProducts();
  return useMemo(() => {
    const out: CardAnimationCatalogue = { items: {}, bundle: null, ready: products.isSuccess };
    for (const p of products.data?.items ?? []) {
      const m = (p.metadata ?? {}) as { game?: string; slot?: string; itemId?: string; items?: string[] };
      if (m.game !== "profile" || m.slot !== "card_animation") continue;
      if (p.type === "cosmetic" && isCardAnimationId(m.itemId)) out.items[m.itemId] = { slug: p.slug, price: p.priceCents };
      else if (p.type === "cosmetic_bundle" && Array.isArray(m.items)) out.bundle = { slug: p.slug, price: p.priceCents, items: m.items };
    }
    return out;
  }, [products.data, products.isSuccess]);
}

/** What the bundle costs this account now (25 % off the animations not owned yet). */
export function useCardAnimationQuote(slug: string | null) {
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: [...QUOTE_KEY, userId ?? "anon", slug],
    enabled: signedIn && SEASON_3_ENABLED && !!slug,
    staleTime: 10_000,
    queryFn: async () => apiFetch("get", "/api/v1/profile-items/quote/{slug}", { params: { slug: slug! } }),
  });
}

function useSync() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  return useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: lockerKey(userId) });
    void queryClient.invalidateQueries({ queryKey: QUOTE_KEY });
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
    if (userId) void queryClient.invalidateQueries({ queryKey: queryKeys.users.publicProfile(userId) });
  }, [queryClient, userId]);
}

export type CardAnimationBuyFailure = "insufficient_coins" | "already_owned" | "unavailable" | "price_changed" | "sign_in" | "failed";

/** Purchase intents, in memory too (sessionStorage may be blocked): account + slug → request id. */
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

/** The store answered (a receipt or its own refusal): the intent is over. Anything else keeps it for the retry. */
const isStoreRefusal = (error: unknown) => error instanceof ApiError && [400, 404, 409].includes(error.status);

class AccountChanged extends Error {}

function failureOf(error: unknown): CardAnimationBuyFailure {
  if (error instanceof AccountChanged) return "sign_in";
  if (!(error instanceof ApiError)) return "failed";
  const data = error.data as { code?: string; error?: { code?: string } } | null;
  const code = data?.code ?? data?.error?.code ?? "";
  if (error.status === 401 || error.status === 403) return "sign_in";
  if (/already_owned/i.test(code)) return "already_owned";
  if (/price_changed/i.test(code)) return "price_changed";
  if (/unavailable/i.test(code) || error.status === 404) return "unavailable";
  if (error.status === 400) return "insufficient_coins";
  return "failed";
}

/**
 * Buys an animation or the bundle with coins. One request id per (account, slug) until the store answers, so a second
 * click while the first is in flight, or a retry, replays the first purchase instead of charging again.
 * `maxPrice`: what the confirm showed; a higher price now is refused (price_changed), never charged.
 */
export function useBuyCardAnimation() {
  const sync = useSync();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id ?? "anon");
  const mutation = useMutation({
    mutationFn: async ({ slug, maxPrice }: { slug: string; maxPrice?: number }) => {
      // The confirm was for this account: never send it once another one is signed in.
      if (useAuthStore.getState().user?.id !== userId) throw new AccountChanged();
      const key = `qb.cardAnim.intent.${userId}.${slug}`;
      let requestId = intentStore.get(key);
      if (!requestId) {
        requestId = createRealtimeCommandId();
        intentStore.set(key, requestId);
      }
      try {
        const result = await noted(slug, apiFetch("post", "/api/v1/store/purchase-coins", {
          body: { productSlug: slug, requestId, ...(maxPrice !== undefined ? { maxPrice } : {}) },
        }));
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
    async (slug: string, maxPrice?: number): Promise<{ ok: true; spent?: number } | { ok: false; reason: CardAnimationBuyFailure }> => {
      try {
        const result = await mutation.mutateAsync({ slug, maxPrice });
        return { ok: true, spent: result?.receipt?.coinsSpent };
      } catch (error) {
        const reason = failureOf(error);
        // The shown price or sale status was stale: fetch the catalogue again before the next confirm.
        if (reason === "price_changed" || reason === "unavailable") void queryClient.invalidateQueries({ queryKey: queryKeys.store.products() });
        return { ok: false, reason };
      }
    },
    [mutation, queryClient],
  );
  return { buy, busy: mutation.isPending };
}

/** Picks an animation and/or switches the card on/off; the locker updates from the server's answer. */
export function useSetCardAnimation() {
  const sync = useSync();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  // Shared across every control (editor tab, Preferences row, store): one write at a time per account, even after the
  // control that started it unmounted.
  const mutationKey = ["card-animations", "set", userId ?? "anon"];
  const pending = useIsMutating({ mutationKey }) > 0;
  const mutation = useMutation({
    mutationKey,
    mutationFn: async (body: { animation?: CardMoveId; on?: boolean }) =>
      toLocker(
        await apiFetch("put", "/api/v1/profile-items/card-animations", {
          body: {
            ...(body.animation !== undefined ? { animation: body.animation === CARD_ANIMATION_FREE_DEFAULT ? null : body.animation } : {}),
            ...(body.on !== undefined ? { on: body.on } : {}),
          },
        }),
      ),
    onSuccess: (locker) => queryClient.setQueryData(lockerKey(userId), locker),
    onSettled: sync,
  });
  const set = useCallback(
    async (body: { animation?: CardMoveId; on?: boolean }): Promise<CardAnimationLocker | null> => {
      try {
        return await mutation.mutateAsync(body);
      } catch {
        return null;
      }
    },
    [mutation],
  );
  return { set, busy: pending };
}
