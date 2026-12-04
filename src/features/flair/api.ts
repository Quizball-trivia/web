"use client";

/**
 * Season 3 identity on the server: the loadout (frame + stamp, earned title, 3 pins), the badge cabinet, a player's
 * earned badges, new unlocks, and store frames (profile cosmetics, bought with a request id kept across retries).
 * Everything renders only when the server says so (`enabled` / `badgesEnabled`), so a backend switch-off hides it.
 */

import { useCallback, useMemo } from "react";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/api";
import { expectedUserHeaders, isAccountMismatch } from "@/lib/auth/expectedUser";
import { SEASON_3_ENABLED } from "@/lib/config";
import { createRealtimeCommandId } from "@/lib/realtime/command-id";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useStoreProducts } from "@/lib/queries/store.queries";
import { useAuthStore } from "@/stores/auth.store";
import type { components } from "@/types/api.generated";
import { STORE_FRAME_IDS, type FrameRarity, type StoreFrameId } from "./catalog";

export type IdentityLoadout = components["schemas"]["IdentityLoadoutResponse"];
export type BadgeCabinet = components["schemas"]["BadgeCabinetResponse"];
export type CabinetBadge = BadgeCabinet["badges"][number];
export type OwnedTitle = IdentityLoadout["title"]["owned"][number];
export type Flair = components["schemas"]["Flair"];
export type BadgeSummary = Flair["pins"][number];
export type ServerFrame = NonNullable<Flair["frame"]>;
export type ServerTitle = NonNullable<Flair["title"]>;
export type PublicBadges = components["schemas"]["PublicBadgesResponse"];

export const loadoutKey = (userId: string | undefined) => ["profile-items", "loadout", userId ?? "anon"] as const;
/** Reads the loadout of the account its query key names; signed by another account's session, the server refuses it. */
export const fetchLoadout = ({ queryKey }: { queryKey: readonly unknown[] }) =>
  apiFetch("get", "/api/v1/profile-items/loadout", { headers: expectedUserHeaders(queryKey[2] === "anon" ? null : (queryKey[2] as string)) });

/** The server refused a request signed by another account than the one it was made for (409 account_mismatch). */
export const accountMismatch = (error: unknown): boolean => {
  if (!(error instanceof ApiError)) return false;
  const data = error.data as { code?: string; error?: { code?: string } } | null;
  return isAccountMismatch(error.status, data?.code ?? data?.error?.code ?? null);
};
const cabinetKey = (userId: string | undefined) => ["badges", "me", userId ?? "anon"] as const;
const newKey = (userId: string | undefined) => ["badges", "new", userId ?? "anon"] as const;

const signedInId = () => {
  const s = useAuthStore.getState();
  return s.status === "authenticated" ? s.user?.id : undefined;
};

function useMember() {
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const userId = useAuthStore((s) => s.user?.id);
  return { userId, on: signedIn && SEASON_3_ENABLED && !!userId };
}

/** The signed-in player's identity loadout (null for a guest, while loading, or with Season 3 off). */
export function useIdentityLoadout(enabled = true) {
  const { userId, on } = useMember();
  const query = useQuery({
    queryKey: loadoutKey(userId),
    enabled: on && enabled,
    staleTime: 30_000,
    // Answered for another account: no data for this one (its own read follows when it is the signed-in one).
    retry: (count, error) => !accountMismatch(error) && count < 2,
    queryFn: fetchLoadout,
  });
  return { loadout: on && enabled ? query.data ?? null : null, failed: on && query.isError && !accountMismatch(query.error) };
}

export function useBadgeCabinet(enabled = true) {
  const { userId, on } = useMember();
  return useQuery({
    queryKey: cabinetKey(userId),
    enabled: on && enabled,
    staleTime: 15_000,
    queryFn: () => apiFetch("get", "/api/v1/badges/me"),
  });
}

export function usePublicBadges(userId: string | null | undefined) {
  const { on } = useMember();
  return useQuery({
    queryKey: ["badges", "user", userId ?? "none"],
    enabled: on && !!userId,
    staleTime: 60_000,
    queryFn: () => apiFetch("get", "/api/v1/users/{userId}/badges", { params: { userId: userId! } }),
  });
}

function useSync() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  return useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: loadoutKey(userId) });
    void queryClient.invalidateQueries({ queryKey: cabinetKey(userId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
    void queryClient.invalidateQueries({ queryKey: ["auth"] });
    if (userId) void queryClient.invalidateQueries({ queryKey: queryKeys.users.publicProfile(userId) });
  }, [queryClient, userId]);
}

export type LoadoutChange = { frame?: string | null; frameStamp?: string | null; title?: { id: string; ref: string } | null; pins?: string[]; stadium?: string | null };
export type LoadoutFailure = "not_owned" | "invalid_pin" | "stamp_mismatch" | "disabled" | "failed";

function loadoutFailure(error: unknown): LoadoutFailure {
  if (!(error instanceof ApiError)) return "failed";
  const data = error.data as { code?: string; error?: { code?: string } } | null;
  const code = data?.code ?? data?.error?.code ?? "";
  if (error.status === 403) return "disabled";
  if (code === "not_owned" || code === "invalid_pin" || code === "stamp_mismatch") return code;
  return "failed";
}

/** Equips a frame (+ stamp), a title and/or pins; one write at a time per account (every control shares it). */
export function useSetIdentityLoadout() {
  const sync = useSync();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const mutationKey = ["profile-items", "loadout", "set", userId ?? "anon"];
  const busy = useIsMutating({ mutationKey }) > 0;
  const mutation = useMutation({
    mutationKey,
    mutationFn: ({ body, owner }: { body: LoadoutChange; owner?: string }) =>
      apiFetch("put", "/api/v1/profile-items/loadout", { body, ...(owner ? { headers: expectedUserHeaders(owner) } : {}) }),
    // A read sent before this write would put the old loadout back when it lands.
    onSuccess: async (loadout, { owner }) => {
      if (owner && signedInId() !== owner) return;
      const key = loadoutKey(owner ?? userId);
      await queryClient.cancelQueries({ queryKey: key, exact: true });
      if (owner && signedInId() !== owner) return;
      queryClient.setQueryData(key, loadout);
    },
    onSettled: sync,
  });
  /** `owner`: write for that account only (the server refuses it if another account's session signs it). */
  const set = useCallback(
    async (body: LoadoutChange, owner?: string): Promise<{ ok: true; loadout: IdentityLoadout } | { ok: false; reason: LoadoutFailure }> => {
      try {
        return { ok: true, loadout: await mutation.mutateAsync({ body, owner }) };
      } catch (error) {
        return { ok: false, reason: loadoutFailure(error) };
      }
    },
    [mutation],
  );
  return { set, busy };
}

/** Unseen badges granted in the last minutes (the unlock strip); `markSeen` once shown. */
export function useNewBadges(enabled: boolean) {
  const { userId, on } = useMember();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: newKey(userId),
    enabled: on && enabled,
    staleTime: 0,
    queryFn: () => apiFetch("get", "/api/v1/badges/me/new"),
  });
  const markSeen = useCallback(
    async (refs: string[]) => {
      if (refs.length === 0) return;
      await apiFetch("post", "/api/v1/badges/me/seen", { body: { refs } }).catch(() => undefined);
      void queryClient.invalidateQueries({ queryKey: cabinetKey(userId) });
    },
    [queryClient, userId],
  );
  return { badges: query.data?.badges ?? [], refetch: query.refetch, markSeen };
}

export function useMarkBadgesSeen() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  return useCallback(
    async (refs: string[]) => {
      if (refs.length === 0) return;
      await apiFetch("post", "/api/v1/badges/me/seen", { body: { refs } }).catch(() => undefined);
      void queryClient.invalidateQueries({ queryKey: cabinetKey(userId) });
    },
    [queryClient, userId],
  );
}

/** Store frames on sale: frame id → product slug, price and rarity (from the store catalogue). */
export interface FrameCatalogue {
  items: Partial<Record<StoreFrameId, { slug: string; price: number; rarity: FrameRarity }>>;
  ready: boolean;
}

const isStoreFrameId = (id: unknown): id is StoreFrameId => typeof id === "string" && (STORE_FRAME_IDS as readonly string[]).includes(id);

export function useFrameCatalogue(): FrameCatalogue {
  const products = useStoreProducts();
  return useMemo(() => {
    const out: FrameCatalogue = { items: {}, ready: products.isSuccess };
    for (const p of products.data?.items ?? []) {
      const m = (p.metadata ?? {}) as { game?: string; slot?: string; itemId?: string; rarity?: FrameRarity };
      if (p.type !== "cosmetic" || m.game !== "profile" || m.slot !== "frame" || !isStoreFrameId(m.itemId)) continue;
      out.items[m.itemId] = { slug: p.slug, price: p.priceCents, rarity: m.rarity ?? "rare" };
    }
    return out;
  }, [products.data, products.isSuccess]);
}

export type ProfileItemBuyFailure = "insufficient_coins" | "already_owned" | "unavailable" | "price_changed" | "sign_in" | "failed";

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

const isStoreRefusal = (error: unknown) => error instanceof ApiError && [400, 404, 409].includes(error.status);
class AccountChanged extends Error {}

function buyFailure(error: unknown): ProfileItemBuyFailure {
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
 * Buys a store frame with coins: one request id per (account, slug) until the store answers, so a double click or a
 * retry replays the first purchase instead of charging again; `maxPrice` is what the confirm showed.
 */
export function useBuyProfileItem() {
  const sync = useSync();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id ?? "anon");
  const mutation = useMutation({
    mutationFn: async ({ slug, maxPrice }: { slug: string; maxPrice?: number }) => {
      if (useAuthStore.getState().user?.id !== userId) throw new AccountChanged();
      const key = `qb.profileItem.intent.${userId}.${slug}`;
      let requestId = intentStore.get(key);
      if (!requestId) {
        requestId = createRealtimeCommandId();
        intentStore.set(key, requestId);
      }
      try {
        const result = await apiFetch("post", "/api/v1/store/purchase-coins", {
          body: { productSlug: slug, requestId, ...(maxPrice !== undefined ? { maxPrice } : {}) },
        });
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
    async (slug: string, maxPrice?: number): Promise<{ ok: true } | { ok: false; reason: ProfileItemBuyFailure }> => {
      try {
        await mutation.mutateAsync({ slug, maxPrice });
        return { ok: true };
      } catch (error) {
        const reason = buyFailure(error);
        if (reason === "price_changed" || reason === "unavailable") void queryClient.invalidateQueries({ queryKey: queryKeys.store.products() });
        return { ok: false, reason };
      }
    },
    [mutation, queryClient],
  );
  return { buy, busy: mutation.isPending };
}
