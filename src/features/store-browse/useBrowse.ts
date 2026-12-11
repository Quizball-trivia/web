"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import type { BrowseItem, SlotId } from "./catalog";
import { useBrowseCopy, type BrowseCopy } from "./copy";
import type { Look } from "./LookPreview";
import { useBrowseCatalog, useSeen } from "./useBrowseCatalog";

/** One equip choice per slot (kit: per avatar part slot). */
const groupOf = (item: BrowseItem) => (item.art.kind === "kit" ? `kit:${item.art.part.slot}` : item.slot);

/**
 * The prototypes' shared state: the real catalogue, plus equips made on these pages (kept on the page only: the
 * prototype never writes the account), the "New" seen-state and the look your equipped items make.
 */
export function useBrowse() {
  const catalog = useBrowseCatalog();
  const seen = useSeen(catalog.userId);
  const [equips, setEquips] = useState<Record<string, string>>({});

  const items = useMemo(() => {
    if (!Object.keys(equips).length) return catalog.items;
    return catalog.items.map((item) => {
      const pick = equips[groupOf(item)];
      return pick === undefined || item.bundle ? item : { ...item, equipped: pick === item.key };
    });
  }, [catalog.items, equips]);
  const bySlot = useMemo(() => {
    const map = new Map<SlotId, BrowseItem[]>();
    for (const item of items) map.set(item.slot, [...(map.get(item.slot) ?? []), item]);
    return map;
  }, [items]);
  const byKey = useMemo(() => new Map(items.map((i) => [i.key, i])), [items]);

  const look = useMemo<Look>(() => {
    const on = (slot: SlotId) => items.find((i) => i.slot === slot && i.equipped && !i.bundle);
    const customization = { ...catalog.customization } as Record<string, unknown>;
    for (const item of items) if (item.equipped && item.art.kind === "kit") customization[item.art.part.slot] = item.art.part.id;
    const frame = on("frames");
    const title = on("titles");
    return {
      customization,
      frame: frame?.art.kind === "frame" ? frame.art.frame : null,
      title: title?.art.kind === "title" ? title.art.text : null,
      cardAnimation: on("cardAnimations")?.id ?? null,
      celebration: on("celebrations")?.id ?? "classic",
      tifo: on("entrances")?.id ?? "matchday-mix",
      ball: on("balls")?.id ?? "classic",
    };
  }, [items, catalog.customization]);

  const equip = useCallback((item: BrowseItem, quiet = false) => {
    if (!item.owned && item.acquire !== "free") return;
    setEquips((prev) => ({ ...prev, [groupOf(item)]: item.key }));
    if (!quiet) toast.message(`Prototype: "${item.name}" equipped on this page only.`);
  }, []);
  /** Several at once (a look you tried on): one notice. */
  const equipMany = useCallback((list: BrowseItem[]) => {
    const ok = list.filter((i) => i.owned || i.acquire === "free");
    if (!ok.length) return;
    setEquips((prev) => ({ ...prev, ...Object.fromEntries(ok.map((i) => [groupOf(i), i.key])) }));
    toast.message(`Prototype: ${ok.length} item(s) equipped on this page only.`);
  }, []);
  /** Take an item off: the slot falls back to its free default (frames: your tier card). */
  const unequip = useCallback((item: BrowseItem) => {
    setEquips((prev) => ({ ...prev, [groupOf(item)]: "" }));
  }, []);

  const unseenIn = useCallback((list: BrowseItem[]) => list.filter((i) => i.isNew && seen.isUnseen(i.key)), [seen]);
  /** Leaving a slot: its new items were seen. Called from the switch/back handlers (never an effect cleanup). */
  const markSlotSeen = useCallback((slot: SlotId) => seen.markSeen(unseenIn(bySlot.get(slot) ?? []).map((i) => i.key)), [seen, unseenIn, bySlot]);

  return { ...catalog, items, bySlot, byKey, look, equip, equipMany, unequip, seen, unseenIn, markSlotSeen };
}

export type Browse = ReturnType<typeof useBrowse>;

const SLOT_KEY: Partial<Record<SlotId, MessageKey>> = {
  frames: "wlRewards.framesTab",
  celebrations: "cosmetics.celebrationsTitle",
  balls: "cosmetics.ballsTitle",
  cardAnimations: "cardAnimations.title",
  coins: "store.coinsTitle",
};
const SLOT_COPY: Partial<Record<SlotId, keyof BrowseCopy>> = { titles: "titles", entrances: "entrances", kit: "kit", helplines: "helplines" };

/** A slot's name in the viewer's language (existing store keys where the store has them). */
export function useSlotName() {
  const { t } = useLocale();
  const { c } = useBrowseCopy();
  return useCallback(
    (slot: SlotId) => {
      const key = SLOT_KEY[slot];
      if (key) return t(key);
      const own = SLOT_COPY[slot];
      return own ? (c[own] as string) : slot;
    },
    [t, c],
  );
}
