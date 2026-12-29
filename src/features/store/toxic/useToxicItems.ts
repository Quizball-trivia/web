"use client";

import { useMemo } from "react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { BUY_ERROR, useQuizMatchItems } from "@/features/play-redesign/cosmetics/quizMatchItems";
import { useBuyZoneItem } from "@/features/zone-match/api/zoneItems";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useStoreInventory, useStoreProducts } from "@/lib/queries/store.queries";
import { useAuthStore } from "@/stores/auth.store";
import { useQueryClient } from "@tanstack/react-query";
import { FREE_DEFAULTS } from "@/features/zone-match/api/zoneItems";
import { REAL_MONEY_OFFERS_KEY } from "@/features/store/coins/realMoney";
import { TOXIC_ITEMS, type ToxicItem } from "./catalog";

export type ToxicState = "sale" | "owned" | "equipped";

/** The Toxic Cards one by one: what each costs, which the player has, buying one and putting one on. */
export function useToxicItems() {
  const { t } = useLocale();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const products = useStoreProducts().data?.items;
  const inventory = useStoreInventory(signedIn).data?.items;
  const { my, equip, coins, ready } = useQuizMatchItems();
  const { buy: pay, busy } = useBuyZoneItem();
  const client = useQueryClient();
  const price = useMemo(() => new Map((products ?? []).filter((p) => p.currency === "coins").map((p) => [p.slug, p.priceCents])), [products]);
  const owned = useMemo(() => new Set((inventory ?? []).map((entry) => entry.slug)), [inventory]);
  const has = (item: ToxicItem) => owned.has(item.slug) || (item.kind === "goal" && my.celebrations.includes(item.id));
  const stateOf = (item: ToxicItem): ToxicState => (!has(item) ? "sale" : item.kind === "goal" && my.celebration === item.id ? "equipped" : "owned");
  /** Puts a goal celebration on (they are the only ones to choose: the others play by themselves). */
  const wear = async (item: ToxicItem) => {
    const done = item.kind === "goal" && await equip("celebration", item.id);
    if (!done) toast.error(t("store.purchaseFailed"));
    return done;
  };
  /** Pays the price shown; a first goal celebration goes on by itself in place of the free one. */
  const buy = async (item: ToxicItem): Promise<boolean> => {
    const cost = price.get(item.slug);
    if (!signedIn) { toast.message(t("store.rm.signInToBuy")); return false; }
    if (cost === undefined || busy) return false;
    const result = await pay(item.slug, cost);
    void client.invalidateQueries({ queryKey: queryKeys.store.inventory() });
    void client.invalidateQueries({ queryKey: ["moment-celebrations"] });
    // The pack leaves out what is owned: its quote has changed.
    void client.invalidateQueries({ queryKey: REAL_MONEY_OFFERS_KEY });
    if (!result.ok) {
      if (result.reason === "price_changed") void client.invalidateQueries({ queryKey: queryKeys.store.products() });
      toast.error(result.reason === "price_changed" ? t("store.priceChanged") : result.reason === "insufficient_coins" ? t("store.notEnoughCoins") : result.reason === "already_owned" ? t("store.alreadyOwned") : BUY_ERROR[result.reason]);
      return false;
    }
    if (item.kind === "goal" && my.celebration === FREE_DEFAULTS.celebration) await equip("celebration", item.id);
    return true;
  };
  return { signedIn, ready, coins, price, stateOf, buy, wear, busy, onSale: (item: ToxicItem) => price.has(item.slug), loaded: products !== undefined };
}
export type ToxicItemsState = ReturnType<typeof useToxicItems>;

/** What of a shelf is shown: on sale, or the player's own. */
export const shownItems = (items: readonly ToxicItem[], state: Pick<ToxicItemsState, "onSale" | "stateOf">) => items.filter((item) => state.onSale(item) || state.stateOf(item) !== "sale");
export const anyToxic = (state: Pick<ToxicItemsState, "onSale" | "stateOf">) => shownItems(TOXIC_ITEMS, state).length > 0;
