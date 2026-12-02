"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/api";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import type { components } from "@/types/api.generated";

/**
 * Season 3 profile reads (changelog 4b27): a player's Collection (+ Showcase), play-time Stats and the signed-in
 * player's own visibility settings. Every key carries the viewer and the profile owner: what a viewer may see depends
 * on both (visibility, friendship, "you own it too").
 */

export type CollectionEntry = components["schemas"]["CollectionEntry"];
export type CollectionResponse = components["schemas"]["CollectionResponse"];
export type PlayStatsResponse = components["schemas"]["PlayStatsResponse"];
export type GamePlayStats = NonNullable<PlayStatsResponse["games"]>[number];
export type ProfileSettings = components["schemas"]["ProfileSettingsResponse"];
export type Visibility = ProfileSettings["collectionVisibility"];
export type CollectionSlot = CollectionEntry["slot"];
export type CollectionFilter = "all" | "rare" | "earned";

export const COLLECTION_SLOT_ORDER: readonly CollectionSlot[] = ["frame", "jersey", "kit", "ball", "celebration", "card_animation", "tifo", "stadium", "title", "badge", "style"];
export const SHOWCASE_MAX = 5;
const PAGE = 48;

/** The server has the Season 3 profile switched off (the web shows none of it). */
export const isProfileOff = (error: unknown): boolean => error instanceof ApiError && error.status === 403;

function useViewer() {
  const status = useAuthStore((s) => s.status);
  const viewer = useAuthStore((s) => s.user?.id ?? null);
  return { viewer, ready: SEASON_3_ENABLED && status === "authenticated" && !!viewer };
}

const retry = (count: number, error: unknown) => !isProfileOff(error) && !(error instanceof ApiError && error.status === 404) && count < 2;

export const profileKeys = {
  showcase: (viewer: string | null, owner: string) => ["profile-s3", "showcase", viewer ?? "anon", owner] as const,
  collection: (viewer: string | null, owner: string, filter: CollectionFilter, slot: CollectionSlot | null) => ["profile-s3", "collection", viewer ?? "anon", owner, filter, slot ?? "all"] as const,
  stats: (viewer: string | null, owner: string) => ["profile-s3", "stats", viewer ?? "anon", owner] as const,
  settings: (viewer: string | null) => ["profile-s3", "settings", viewer ?? "anon"] as const,
};

/** The summary + Showcase only (no page): small, read with the profile header. */
export function useProfileShowcase(owner: string | null | undefined) {
  const { viewer, ready } = useViewer();
  return useQuery({
    queryKey: profileKeys.showcase(viewer, owner ?? ""),
    enabled: ready && !!owner,
    staleTime: 30_000,
    retry,
    queryFn: () => apiFetch("get", "/api/v1/users/{userId}/collection", { params: { userId: owner! }, query: { limit: 0 } }),
  });
}

export function useCollection(owner: string, filter: CollectionFilter, slot: CollectionSlot | null, enabled: boolean) {
  const { viewer, ready } = useViewer();
  return useInfiniteQuery({
    queryKey: profileKeys.collection(viewer, owner, filter, slot),
    enabled: ready && enabled && !!owner,
    staleTime: 30_000,
    retry,
    initialPageParam: 0,
    getNextPageParam: (last: CollectionResponse) => last.nextOffset ?? undefined,
    queryFn: ({ pageParam }) =>
      apiFetch("get", "/api/v1/users/{userId}/collection", {
        params: { userId: owner },
        query: { filter, offset: pageParam, limit: PAGE, ...(slot ? { slot } : {}) },
      }),
  });
}

export function usePlayStats(owner: string, enabled: boolean) {
  const { viewer, ready } = useViewer();
  return useQuery({
    queryKey: profileKeys.stats(viewer, owner),
    enabled: ready && enabled && !!owner,
    staleTime: 60_000,
    retry,
    // The first count of a player's history may still be running: ask again shortly (a few times, then stop).
    refetchInterval: (query) => (query.state.data?.pending && query.state.dataUpdateCount + query.state.errorUpdateCount < 8 ? 4_000 : false),
    queryFn: () => apiFetch("get", "/api/v1/users/{userId}/play-stats", { params: { userId: owner } }),
  });
}

export function useProfileSettings(enabled: boolean) {
  const { viewer, ready } = useViewer();
  return useQuery({
    queryKey: profileKeys.settings(viewer),
    enabled: ready && enabled,
    staleTime: 60_000,
    retry,
    queryFn: () => apiFetch("get", "/api/v1/profile-items/profile-settings"),
  });
}

export type SettingsChange = { collectionVisibility?: Visibility; statsVisibility?: Visibility; showcase?: string[] | null };

export function useSaveProfileSettings() {
  const queryClient = useQueryClient();
  const viewer = useAuthStore((s) => s.user?.id ?? null);
  return useMutation({
    mutationKey: ["profile-s3", "settings", "save", viewer ?? "anon"],
    mutationFn: (body: SettingsChange) => apiFetch("put", "/api/v1/profile-items/profile-settings", { body }),
    onSuccess: (settings) => queryClient.setQueryData(profileKeys.settings(viewer), settings),
    onSettled: () => {
      if (!viewer) return;
      void queryClient.invalidateQueries({ queryKey: ["profile-s3", "showcase", viewer] });
      void queryClient.invalidateQueries({ queryKey: ["profile-s3", "collection", viewer] });
      void queryClient.invalidateQueries({ queryKey: ["profile-s3", "stats", viewer] });
    },
  });
}
