"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { translatePartName } from "@/lib/avatars/partNames";
import { useStoreInventory, useStoreProducts, useStoreWallet } from "@/lib/queries/store.queries";
import { useAuthStore } from "@/stores/auth.store";
import { useZoneLocker } from "@/features/zone-match/api/zoneItems";
import { useCardAnimationLocker } from "@/features/card-animations/api";
import { useIdentityLoadout } from "@/features/flair/api";
import { useFlairCopy } from "@/features/flair/copy";
import { YOU } from "@/features/locker-games/fixtures";
import type { AvatarCustomization } from "@/types/game";
import { buildCatalog, EMPTY_OWNED, type BrowseItem, type OwnedState, type SlotId } from "./catalog";
import { useBrowseCopy } from "./copy";

/**
 * The real catalogue (the store listing /store reads) and this account's real state (inventory, both lockers, the
 * identity loadout, coins). Signed out: the same listing, nothing owned, an invented fixture figure.
 */
export function useBrowseCatalog() {
  const { t } = useLocale();
  const { copy: flair } = useFlairCopy();
  const { c } = useBrowseCopy();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const user = useAuthStore((s) => s.user);
  const products = useStoreProducts();
  const inventory = useStoreInventory();
  const { data: wallet } = useStoreWallet();
  const { locker: zone } = useZoneLocker();
  const { locker: cards } = useCardAnimationLocker();
  const { loadout } = useIdentityLoadout();

  const customization: AvatarCustomization = useMemo(() => (signedIn ? user?.avatar_customization ?? {} : YOU.look), [signedIn, user?.avatar_customization]);

  const owned = useMemo<OwnedState>(() => {
    if (!signedIn) return { ...EMPTY_OWNED, equipped: { ...EMPTY_OWNED.equipped, customization } };
    const lockerOwned = new Set<string>();
    for (const kind of ["celebration", "ball", "tifo"] as const) for (const id of zone?.owned[kind] ?? []) lockerOwned.add(`${kind}:${id}`);
    for (const id of cards?.owned ?? []) lockerOwned.add(`cardAnimation:${id}`);
    for (const f of loadout?.frame.owned ?? []) if (f.kind === "store") lockerOwned.add(`frame:${f.item}`);
    return {
      slugs: inventory.data ? new Set(inventory.data.items.map((i) => i.slug)) : null,
      helplines: zone?.helplines ?? {},
      equipped: {
        customization,
        celebration: zone?.equipped.celebration ?? "classic",
        ball: zone?.equipped.ball ?? "classic",
        tifo: zone?.equipped.tifo ?? EMPTY_OWNED.equipped.tifo,
        cardAnimation: cards ? (cards.on ? cards.equipped : "idle-bounce") : null,
        frame: loadout?.frame.equipped?.item ?? null,
        title: loadout?.title.equipped?.id ?? null,
      },
      earnedFrames: new Set((loadout?.frame.owned ?? []).filter((f) => f.kind !== "store").map((f) => f.item)),
      titles: new Set((loadout?.title.owned ?? []).map((x) => x.id)),
      lockerOwned,
    };
  }, [signedIn, customization, zone, cards, loadout, inventory.data]);

  const items = useMemo(
    () => buildCatalog({ products: products.data?.items ?? null, owned, t, flair, c, partName: (name) => translatePartName(name, t) }),
    [products.data, owned, t, flair, c],
  );
  const bySlot = useMemo(() => {
    const map = new Map<SlotId, BrowseItem[]>();
    for (const item of items) map.set(item.slot, [...(map.get(item.slot) ?? []), item]);
    return map;
  }, [items]);
  const byKey = useMemo(() => new Map(items.map((i) => [i.key, i])), [items]);

  return {
    items,
    bySlot,
    byKey,
    signedIn,
    loading: products.isLoading,
    coins: signedIn ? wallet?.coins ?? null : null,
    customization,
    equipped: owned.equipped,
    userId: user?.id ?? null,
  };
}

export type BrowseCatalog = ReturnType<typeof useBrowseCatalog>;

/* ── "New" seen-state (prototype: this browser, per account; the real thing is server-side per account) ───────── */

const SEEN_KEY = "qb.proto.storeSeen.v1";
let seenCache: Record<string, string[]> | null = null;
const seenListeners = new Set<() => void>();

function readSeen(): Record<string, string[]> {
  if (seenCache) return seenCache;
  try {
    seenCache = JSON.parse(window.localStorage.getItem(SEEN_KEY) ?? "{}") as Record<string, string[]>;
  } catch {
    seenCache = {};
  }
  return seenCache;
}

function writeSeen(next: Record<string, string[]>) {
  seenCache = next;
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(next));
  } catch {
    // Memory only.
  }
  seenListeners.forEach((fn) => fn());
}

const EMPTY: string[] = [];

export function useSeen(userId: string | null) {
  const account = userId ?? "guest";
  const list = useSyncExternalStore(
    (fn) => {
      seenListeners.add(fn);
      return () => seenListeners.delete(fn);
    },
    () => readSeen()[account] ?? EMPTY,
    () => EMPTY,
  );
  const set = useMemo(() => new Set(list), [list]);
  const isUnseen = useCallback((key: string) => !set.has(key), [set]);
  const markSeen = useCallback(
    (keys: string[]) => {
      const all = readSeen();
      const mine = new Set(all[account] ?? []);
      const before = mine.size;
      keys.forEach((k) => mine.add(k));
      if (mine.size !== before) writeSeen({ ...all, [account]: [...mine] });
    },
    [account],
  );
  const reset = useCallback(() => writeSeen({ ...readSeen(), [account]: [] }), [account]);
  return { isUnseen, markSeen, reset };
}

/** Unseen new items, capped for a badge ("9+"). */
export const newBadge = (n: number) => (n > 9 ? "9+" : String(n));

/** A remembered choice (sort, view): survives reloads in this browser; a blocked storage keeps it for the visit. */
export function useRemembered<T extends string>(key: string, fallback: T, allowed: readonly T[]): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(fallback);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw && (allowed as readonly string[]).includes(raw)) setValue(raw as T);
    } catch {
      // Default.
    }
    // `allowed` is a constant list per caller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback(
    (v: T) => {
      setValue(v);
      try {
        window.localStorage.setItem(key, v);
      } catch {
        // Memory only.
      }
    },
    [key],
  );
  return [value, set];
}
