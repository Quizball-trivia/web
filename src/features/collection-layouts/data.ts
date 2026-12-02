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

export type DataSource = "live" | "fixture";

export interface LayoutData {
  source: DataSource;
  loading: boolean;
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
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  useEffect(() => {
    if (live && hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [live, hasNextPage, isFetchingNextPage, fetchNextPage]);
  const progressOf = useViewerProgress(live);
  const ownAlbum = usePlayerAlbum(profile ? "" : live ? ownerId : "fixture-player", live ? user?.country ?? null : "GE");
  const album = profile ? profile.album : ownAlbum;
  const road = useRoad();

  const items = useMemo(() => {
    const entries: CollectionEntry[] = live ? query.data?.pages.flatMap((p) => p.items) ?? [] : FIXTURE_ENTRIES;
    return entries
      .filter((e) => e.earnedOnly && e.acquire !== "buy")
      .map((e) => toCollectible(e, live ? progressOf(e) : fixtureProgress(e), entryName(e, copy, locale)));
  }, [live, query.data, progressOf, copy, locale]);

  const roadItems = items.filter((c) => c.family === "road");
  const roadFromItems = roadItems.reduce((m, c) => Math.max(m, c.progress?.value ?? 0), 0);

  return {
    source,
    loading: live && (query.isLoading || !!hasNextPage),
    items,
    album,
    owner: profile ? profile.customization : live ? ((user?.avatar_customization ?? {}) as AvatarCustomization) : ({} as AvatarCustomization),
    ownerName: profile ? profile.name : live ? user?.nickname ?? "You" : "Fixture player",
    isSelf,
    roadLevel: live ? (isSelf ? Math.max(road.progress.level, roadFromItems) : roadFromItems) : FIXTURE_ROAD_LEVEL,
  };
}
