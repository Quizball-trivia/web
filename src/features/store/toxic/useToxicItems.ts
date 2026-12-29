"use client";

import { useMemo } from "react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { useQuizMatchItems } from "@/features/play-redesign/cosmetics/quizMatchItems";
import { useStoreInventory, useStoreProducts } from "@/lib/queries/store.queries";
import { useAuthStore } from "@/stores/auth.store";
import type { ToxicItem } from "./catalog";
import { sellsToxic } from "./onSale";

export type ToxicState = "sale" | "owned" | "equipped";

/** The Toxic Cards one by one: which the player has, and putting one on. They are bought as the pack, never for coins. */
export function useToxicItems() {
  const { t } = useLocale();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const onSale = sellsToxic(useStoreProducts().data?.items);
  const inventory = useStoreInventory(signedIn).data?.items;
  const { my, equip } = useQuizMatchItems();
  const owned = useMemo(() => new Set((inventory ?? []).map((entry) => entry.slug)), [inventory]);
  const has = (item: ToxicItem) => owned.has(item.slug) || (item.kind === "goal" && my.celebrations.includes(item.id));
  const stateOf = (item: ToxicItem): ToxicState => (!has(item) ? "sale" : item.kind === "goal" && my.celebration === item.id ? "equipped" : "owned");
  /** Puts a goal celebration on (they are the only ones to choose: the others play by themselves). */
  const wear = async (item: ToxicItem) => {
    const done = item.kind === "goal" && await equip("celebration", item.id);
    if (!done) toast.error(t("store.purchaseFailed"));
    return done;
  };
  return { stateOf, wear, onSale };
}
export type ToxicItemsState = ReturnType<typeof useToxicItems>;

/** What of a shelf is shown: all of it while the pack is on sale, else the player's own. */
export const shownItems = (items: readonly ToxicItem[], state: Pick<ToxicItemsState, "onSale" | "stateOf">) => items.filter((item) => state.onSale || state.stateOf(item) !== "sale");
