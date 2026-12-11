"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import type { PlayerAlbum } from "@/features/profile/season3/collection/album";
import type { CollectionEntry } from "@/features/profile/season3/collection/api";
import { COLLECTION_LAYOUT_PREVIEW } from "./preview";

/**
 * Local preview only (owner 12-04: "simulate how it will look when a user has things"): `?own=new|some|half|most|all`
 * pretends the profile owns that share of every path, earliest steps first (Road L2 before L40), and the same share
 * of the sticker album. Kept for the session so "See all" opens on the same pretend collection.
 */
export const SIM_LEVELS = [
  { id: "new", label: "New player", share: 0 },
  { id: "some", label: "Some", share: 0.25 },
  { id: "half", label: "Half", share: 0.5 },
  { id: "most", label: "Most", share: 0.8 },
  { id: "all", label: "All", share: 1 },
] as const;
export type SimLevel = (typeof SIM_LEVELS)[number]["id"];

const KEY = "qb.collection.sim";
const asSim = (v: string | null | undefined): SimLevel | null => (SIM_LEVELS.some((l) => l.id === v) ? (v as SimLevel) : null);
const noop = () => () => undefined;
function readKept(): SimLevel | null {
  try {
    return asSim(window.sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** The pretend level, or null for the real collection. `?own=real` clears it. */
export function useSimLevel(): SimLevel | null {
  const params = useSearchParams();
  const asked = COLLECTION_LAYOUT_PREVIEW ? params.get("own") : null;
  const kept = useSyncExternalStore(noop, readKept, () => null);
  useEffect(() => {
    if (!COLLECTION_LAYOUT_PREVIEW) return;
    try {
      if (asked === "real") window.sessionStorage.removeItem(KEY);
      else if (asSim(asked)) window.sessionStorage.setItem(KEY, asked!);
    } catch {
      /* private mode: the URL still carries it */
    }
  }, [asked]);
  if (!COLLECTION_LAYOUT_PREVIEW || asked === "real") return null;
  return asSim(asked) ?? kept;
}

export const simShare = (level: SimLevel) => SIM_LEVELS.find((l) => l.id === level)!.share;

/** `ordered` is one path's entries, earliest step first: the first share of them become owned, the rest not. */
export function simulateOwned(ordered: CollectionEntry[], share: number): CollectionEntry[] {
  const have = Math.round(ordered.length * share);
  return ordered.map((e, i) => {
    const owned = i < have;
    if (owned === e.owned) return e;
    return {
      ...e,
      owned,
      ...(e.badge ? { badge: { ...e.badge, ref: owned ? e.badge.ref || `sim:${e.badge.badge}` : "" } } : {}),
      ...(e.viewerOwns !== undefined ? { viewerOwns: owned } : {}),
    };
  });
}

/** The same share of every album page, lowest sticker numbers first. */
export function simulateAlbum(album: PlayerAlbum, share: number): PlayerAlbum {
  const owned = new Set<string>();
  for (const page of album.pages) {
    const have = Math.round(page.stickers.length * share);
    page.stickers.slice(0, have).forEach((s) => owned.add(s.num));
  }
  return { ...album, owned };
}
