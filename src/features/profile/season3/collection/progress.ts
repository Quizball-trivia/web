"use client";

import { useCallback } from "react";

import { useBadgeCabinet } from "@/features/flair/api";
import { useEarnItems } from "@/features/store/earn/api";
import type { CollectionEntry } from "./api";

export interface Progress {
  value: number;
  target: number;
}

/**
 * The viewer's own progress toward a collectible they haven't earned (on any profile: "how close am I"): items from
 * their Earn row (/store/earn), badges and titles from their badge cabinet. Null where nothing counts toward it.
 */
export function useViewerProgress(enabled = true): (entry: CollectionEntry) => Progress | null {
  const earn = useEarnItems(enabled);
  const cabinet = useBadgeCabinet(enabled);
  const badges = cabinet.data?.badges;
  return useCallback(
    (entry: CollectionEntry): Progress | null => {
      if (entry.kind === "item") {
        const item = earn.find((e) => `p:${e.slug}` === entry.key);
        return item?.progress && !item.owned ? { value: item.progress.current, target: item.progress.target } : null;
      }
      const key = entry.kind === "badge" ? entry.badge?.badge : entry.path?.source === "badge" ? entry.path.badge : undefined;
      if (!key || !badges) return null;
      const b = badges.find((c) => c.badge === key && c.progress);
      if (!b?.progress) return null;
      const target = entry.kind === "title" && entry.path?.target ? entry.path.target : b.progress.target;
      return target > 0 ? { value: Math.min(b.progress.value, target), target } : null;
    },
    [earn, badges],
  );
}

/** Earned first; then the closest to earning (by share done), then the rest in the server's order. */
export function closestFirst(items: readonly CollectionEntry[], progressOf: (e: CollectionEntry) => Progress | null): CollectionEntry[] {
  const ratio = (e: CollectionEntry) => {
    const p = progressOf(e);
    return p ? p.value / p.target : -1;
  };
  return items
    .map((e, i) => ({ e, i, r: e.owned ? 2 : ratio(e) }))
    .sort((a, b) => b.r - a.r || a.i - b.i)
    .map((x) => x.e);
}
