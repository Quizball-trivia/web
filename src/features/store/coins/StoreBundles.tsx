"use client";

import { useEffect } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { nativeStore } from "@/features/store/nativeBilling";
import { openStoreSection } from "@/features/store/layouts/storeHash";
import { useStoreSearchQuery } from "@/features/store/search/StoreSearchProvider";
import { readNews, writeNews } from "@/features/store/news/newsState";
import { useAuthStore } from "@/stores/auth.store";
import { cn } from "@/lib/utils";
import { StarShelf } from "@/features/star-packs/StarShelf";
import { CoinsSection, useRealMoneyShop } from "./CoinsSection";
import { OfferRows } from "./OfferCards";

/**
 * Everything sold for real money, always on top of the Store (owner 12-21, where the Season Pass ticket was; never a
 * row of the section list): the Fan Kit and the Toxic Cards, then the coin
 * packs (`OfferRows`). Toxic Cards already bought lead to their section, to set them. Each opens the shop's own sheet (the pick, every line, the total). `/store#coins` (the header's coin
 * pill) lands here. The Star Packs come first. Steps aside while searching.
 */
export function StoreOffers({ className }: { className?: string }) {
  const { t } = useLocale();
  const shop = useRealMoneyShop();
  const userId = useAuthStore((s) => s.user?.id);
  const news = shop?.chests.some((chest) => chest.tier === "fan_kit" || chest.tier === "toxic_cards") ?? false;
  // Told about news that is gone by now: the tag goes all the same.
  useEffect(() => { if (userId && (news || readNews(userId) === "fresh")) writeNews(userId, "opened"); }, [news, userId]);
  const searching = Boolean(useStoreSearchQuery()?.applied);
  if (!shop || searching) return null;
  const stars = <StarShelf deals={shop.stars} open={shop.openStar} />;
  if (shop.chests.length === 0 && shop.packs.length === 0) {
    // The phone app with nothing to sell says so and offers a retry (the Coins panel); the web shows nothing.
    return nativeStore && shop.signedIn ? <CoinsSection /> : stars;
  }
  return (
    <>
    {stars}
    <section id="coins" aria-label={t("store.rm.title")} className={cn("scroll-mt-44 md:scroll-mt-28", className)} data-store-offers data-rm-tier={shop.offers?.tier ?? ""}>
      <OfferRows chests={shop.chests} packs={shop.packs} offerBySlug={shop.offerBySlug} price={shop.buyLabel} disabled={shop.unavailable}
        onChest={(chest, offer) => (offer?.claimed && chest.tier === "toxic_cards" ? openStoreSection("toxic") : shop.open(offer && !offer.claimed ? { kind: "chest", chest, offer } : null))}
        onPack={(pack, offer) => shop.open(offer ? { kind: "pack", pack, offer } : null)} />
    </section>
    </>
  );
}
