"use client";

import { useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { useZoneItemsSync } from "@/features/zone-match/api/zoneItems";
import { trackCoinItemOpened, trackItemPurchased, trackPurchaseCancelled } from "@/lib/analytics/game-events";
import { ApiError } from "@/lib/api/api";
import { isAccountMismatch } from "@/lib/auth/expectedUser";
import { queryKeys } from "@/lib/queries/queryKeys";
import { createRealtimeCommandId } from "@/lib/realtime/command-id";
import { purchaseStoreWithCoins } from "@/lib/repositories/store.repo";
import { useAuthStore } from "@/stores/auth.store";
import { starSlug } from "./catalog";
import { useStarGoal, writeStarGoal } from "./goal";
import type { StarDeal } from "./offers";
import { noteLooked } from "./pace";
import { useStarCoins } from "./StarPrice";

export const StarPackWindow = dynamic(() => import("./StarPackWindow").then((m) => m.StarPackWindow), { ssr: false });

const signedInId = () => useAuthStore.getState().user?.id ?? null;

/**
 * The one window of the star outfits: opened from a card or a link, bought there with coins, and then the player's in
 * the same window, to put on. Read from what the server says now (`deals`): refunded meanwhile, it closes.
 */
export function useStarWindow(deals: readonly StarDeal[] | undefined, refetch: () => Promise<unknown>): { openStar: (deal: StarDeal) => void; window: ReactNode } {
  const { t } = useLocale();
  const client = useQueryClient();
  const syncItems = useZoneItemsSync();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const coins = useStarCoins();
  const goal = useStarGoal();
  // For the account it was opened for: another one signing in never sees it, nor pays for it.
  const [opened, setOpened] = useState<{ id: string; owner: string | null } | null>(null);
  const [bought, setBought] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);
  /** Kept until the store has answered: a second try after a lost answer is the same purchase, never another one. */
  const request = useRef<{ of: string; id: string } | null>(null);

  const deal = opened && opened.owner === userId ? deals?.find((d) => d.pack.id === opened.id) : undefined;
  const mark = deal ? `${userId}:${deal.pack.id}` : null;
  const yours = Boolean(deal && (deal.offer.claimed || bought === mark));

  const openStar = (next: StarDeal) => {
    setOpened({ id: next.pack.id, owner: userId });
    if (!next.offer.claimed && userId) noteLooked(userId, next.pack.id);
    if (!next.offer.claimed) trackCoinItemOpened(starSlug(next.pack), next.price, coins);
  };

  const buy = async () => {
    if (!deal || !mark || !userId || buying || signedInId() !== userId) return;
    const { pack, price } = deal;
    const slug = starSlug(pack);
    if (request.current?.of !== mark) request.current = { of: mark, id: createRealtimeCommandId() };
    setBuying(true);
    try {
      // Never more than the price on screen, and never from another account's coins.
      const result = await purchaseStoreWithCoins({ productSlug: slug, requestId: request.current.id, maxPrice: price }, userId);
      request.current = null;
      trackItemPurchased(slug, slug, result?.receipt?.coinsSpent ?? price, "coins", "store");
      if (goal === pack.id) writeStarGoal(userId, null);
      if (signedInId() === userId) setBought(mark);
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0;
      const code = error instanceof ApiError ? (error.data as { code?: string } | null)?.code : undefined;
      // The store said no: the next try is a new purchase.
      if ([400, 404, 409].includes(status)) request.current = null;
      if (signedInId() !== userId || isAccountMismatch(status, code)) setOpened(null);
      else toast.error(t(code === "already_owned" || code === "already_claimed" ? "store.alreadyOwned"
        : code === "price_changed" ? "store.priceChanged"
          : status === 400 ? "store.notEnoughCoins"
            : status === 401 ? "store.sessionExpired"
              : status === 404 ? "store.rm.unavailable" : "store.purchaseFailed"));
    }
    setBuying(false);
    // Whatever the answer: the balance, the price and what is owned are read again. Not waited for: without a connection
    // it would be until there is one, and the window must close.
    void client.invalidateQueries({ queryKey: queryKeys.store.inventory() });
    void client.invalidateQueries({ queryKey: ["profile-items"] });
    syncItems();
    void refetch();
  };

  const close = () => {
    if (deal && !yours) trackPurchaseCancelled(starSlug(deal.pack));
    setOpened(null);
  };
  const saving = deal !== undefined && goal === deal.pack.id;
  return {
    openStar,
    window: deal && userId ? (
      <StarPackWindow key={deal.pack.id} pack={deal.pack} shirt={deal.shirt} onClose={close}
        buy={yours ? null : {
          price: deal.price, coins, busy: buying, saving, confirm: () => void buy(),
          save: (on) => writeStarGoal(userId, on ? deal.pack.id : null),
          // To the coins: the outfit they are for waits as their goal.
          toCoins: () => { writeStarGoal(userId, deal.pack.id); setOpened(null); },
        }} />
    ) : null,
  };
}
