"use client";

import { useEffect, useMemo } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { useFlairCopy } from "@/features/flair/copy";
import { usePlayerAlbum, type PlayerAlbum } from "@/features/profile/season3/collection/album";
import { useCollection, type CollectionEntry } from "@/features/profile/season3/collection/api";
import { entryName } from "@/features/profile/season3/collection/entry";
import { useViewerProgress } from "@/features/profile/season3/collection/progress";
import { useRoad } from "@/features/season-road/useRoad";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { FIXTURE_ENTRIES, FIXTURE_ROAD_LEVEL, fixtureProgress } from "./fixture";
import { toCollectible, type Collectible } from "./model";
import { simShare, simulateAlbum, simulateOwned, useSimLevel } from "./simulate";

export type DataSource = "live" | "fixture";

export interface LayoutData {
  source: DataSource;
  loading: boolean;
  retry?: () => void;
  items: Collectible[];
  album: PlayerAlbum | null;
  owner: AvatarCustomization | null;
  ownerName: string;
  isSelf: boolean;
  roadLevel: number;
}

/** A profile's owner, when the layouts render inside that profile (else the signed-in player). */
export interface ProfileOwner {
  id: string;
  name: string;
  customization: AvatarCustomization | null;
  album: PlayerAlbum | null;
}

/**
 * The signed-in player's own Collection (the same read as the profile's Collection tab, every page), the viewer's
 * progress and the Panini album; or the fixture catalogue (signed out, or `?data=fixture`).
 */
export function useLayoutData(want: DataSource, profile?: ProfileOwner): LayoutData {
  const { locale } = useLocale();
  const { copy } = useFlairCopy();
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);
  const ownerId = profile?.id ?? user?.id ?? "";
  const isSelf = !profile || profile.id === user?.id;
  const source: DataSource = want === "live" && status === "authenticated" && !!ownerId ? "live" : "fixture";
  const live = source === "live";
  const query = useCollection(ownerId, "all", "all", null, live);
  const { hasNextPage, isFetchingNextPage, fetchNextPage, isError } = query;
  useEffect(() => {
    if (live && hasNextPage && !isFetchingNextPage && !isError) void fetchNextPage();
  }, [live, hasNextPage, isFetchingNextPage, fetchNextPage, isError]);
  const progressOf = useViewerProgress(live);
  const ownAlbum = usePlayerAlbum(profile ? "" : live ? ownerId : "fixture-player", live ? user?.country ?? null : "GE");
  const sim = useSimLevel();
  const realAlbum = profile ? profile.album : ownAlbum;
  const album = useMemo(() => (sim && realAlbum ? simulateAlbum(realAlbum, simShare(sim)) : realAlbum), [sim, realAlbum]);
  const road = useRoad();

  const items = useMemo(() => {
    const entries: CollectionEntry[] = live ? query.data?.pages.flatMap((p) => p.items) ?? [] : FIXTURE_ENTRIES;
    const make = (e: CollectionEntry) => toCollectible(e, live ? progressOf(e) : fixtureProgress(e), entryName(e, copy, locale));
    const real = entries.filter((e) => e.earnedOnly && e.acquire !== "buy").map(make);
    if (!sim) return real;
    // Local preview: own the same share of every path, its earliest steps first.
    const byFamily = new Map<string, Collectible[]>();
    for (const c of real) byFamily.set(c.family, [...(byFamily.get(c.family) ?? []), c]);
    const swapped = new Map<string, Collectible>();
    for (const group of byFamily.values()) {
      const ordered = [...group].sort((a, b) => a.step - b.step);
      simulateOwned(ordered.map((c) => c.entry), simShare(sim)).forEach((e) => swapped.set(e.key, make(e)));
    }
    return real.map((c) => swapped.get(c.key) ?? c);
  }, [live, query.data, progressOf, copy, locale, sim]);

  const roadItems = items.filter((c) => c.family === "road");
  const roadFromItems = roadItems.reduce((m, c) => Math.max(m, c.progress?.value ?? 0), 0);

  return {
    source,
    loading: live && (query.isLoading || !!hasNextPage),
    // A failed page must not turn into an empty cabinet or an automatic
    // fetch loop. Resume the missing page only after an explicit retry.
    retry: live && isError ? () => {
      if (query.isFetchNextPageError) void fetchNextPage({ cancelRefetch: false });
      else void query.refetch({ cancelRefetch: false });
    } : undefined,
    items,
    album,
    owner: profile ? profile.customization : live ? ((user?.avatar_customization ?? {}) as AvatarCustomization) : ({} as AvatarCustomization),
    ownerName: profile ? profile.name : live ? user?.nickname ?? "You" : "Fixture player",
    isSelf,
    roadLevel: sim ? Math.max(0, ...roadItems.filter((c) => c.owned).map((c) => c.step)) : live ? (isSelf ? Math.max(road.road?.level ?? 0, roadFromItems) : roadFromItems) : FIXTURE_ROAD_LEVEL,
  };
}
