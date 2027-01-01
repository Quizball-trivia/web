"use client";

import { Check } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { useBuyer } from "@/features/store/coins/LinePreview";
import { useRealMoneyShop } from "@/features/store/coins/CoinsSection";
import { SearchItem, useStoreSearchQuery } from "@/features/store/search/StoreSearchProvider";
import type { MessageKey } from "@/lib/i18n/messages";
import { useAuthStore } from "@/stores/auth.store";
import { shirtName, starName, type StarWhy } from "./catalog";
import { useStarGoal } from "./goal";
import type { StarDeal } from "./offers";
import { StarBackdrop, StarStanding } from "./StarFigure";
import { StarPrice } from "./StarPrice";
import { StarStrip } from "./StarStrip";

const WHY: Record<Exclude<StarWhy, "homeClub">, MessageKey> = { club: "starPacks.yourClub", country: "starPacks.yourCountry", popular: "starPacks.popular" };
const GRID = "grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4";

function Card({ deal, open }: { deal: StarDeal; open: (deal: StarDeal) => void }) {
  const { t, locale } = useLocale();
  const { skin } = useBuyer();
  const { pack, shirt, offer, price, why } = deal;
  return (
    <button type="button" onClick={() => open(deal)} data-star-card={pack.id}
      className="flex w-full min-w-0 flex-col overflow-hidden rounded-xl bg-store-card text-center text-white transition-transform [contain-intrinsic-size:auto_290px] [content-visibility:auto] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
      <span className="relative flex aspect-[4/5] w-full items-end justify-center overflow-hidden">
        <StarBackdrop pack={pack} number={pack.shirts[shirt]!.number} />
        <StarStanding pack={pack} shirt={shirt} skin={skin} className="relative mb-1.5 w-[58%]" />
      </span>
      <span className="flex flex-1 flex-col items-center justify-center gap-0.5 px-2 py-2.5">
        <span className="text-sm font-bold leading-tight">{starName(pack, locale)}</span>
        <span className="text-xs font-medium text-white/70">{why === "homeClub" ? shirtName(pack, shirt, locale) : t(WHY[why])}</span>
        {offer.claimed
          ? <span className="flex items-center justify-center gap-1 text-sm font-bold text-brand-green"><Check aria-hidden className="size-4" strokeWidth={3} />{t("store.owned")}</span>
          : <StarPrice price={price} className="text-sm font-bold" />}
      </span>
    </button>
  );
}

/** The one being saved for; a search has its own results. Apart, so that a query doesn't draw the whole grid again. */
function Saving({ deal, open }: { deal: StarDeal; open: (deal: StarDeal) => void }) {
  const searching = Boolean(useStoreSearchQuery()?.applied);
  return searching ? null : <StarStrip deal={deal} saving onOpen={() => open(deal)} className="mb-4" />;
}

/**
 * The Store's second tab: whole looks of the stars, for coins. The one being saved for on top, then in the player's own
 * order: their club's and country's, other clubs' of their country, the best known.
 */
export function StarOutfits() {
  const { t } = useLocale();
  const shop = useRealMoneyShop();
  const goal = useStarGoal();
  const signingIn = useAuthStore((s) => s.status === "loading");
  if (!shop) return null;
  const { stars, openStar } = shop;
  const loading = stars.length === 0 && (shop.starsLoading || signingIn);
  if (!stars.length && !loading) return null;
  const saving = stars.find((deal) => deal.pack.id === goal && !deal.offer.claimed);
  return (
    <section id="star-outfits" data-star-outfits aria-busy={loading || undefined} className="font-poppins text-white">
      <h3 className="text-xl font-extrabold leading-tight">{t("starPacks.title")}</h3>
      <p className="mb-4 mt-1 text-sm text-white/70">{t("starPacks.contents")}</p>
      {saving && <Saving deal={saving} open={openStar} />}
      <div className={GRID}>
        {loading
          ? Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[4/6] animate-pulse rounded-xl bg-store-card" />)
          : stars.map((deal) => <SearchItem key={deal.pack.id} section="star-outfits" itemKey={deal.pack.id}><Card deal={deal} open={openStar} /></SearchItem>)}
      </div>
    </section>
  );
}
