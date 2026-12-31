"use client";

import Image from "next/image";
import { Check } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { nativeStore } from "@/features/store/nativeBilling";
import { TOXIC_CELEBRATIONS, TOXIC_EMOTES } from "@/features/store/toxic/catalog";
import { ToxicReel } from "@/features/store/toxic/ToxicReel";
import { cn } from "@/lib/utils";
import { TIER_NAME_KEY } from "./ChestContents";
import { PlayerArt, StruckPrice, extraCoins, fullPrice, useLaunchNote, type OfferRowsProps } from "./OfferCards";
import { useFanKitLook } from "./fanKitLook";
import { PackLookContext } from "./packLook";
import type { ChestView, RealMoneyOffer } from "./realMoney";

const CARD = "overflow-hidden rounded-xl bg-store-card font-poppins text-white transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-60";
/** Quiet, like every other price in the Store: the yellow button is in the window it opens. */
const PRICE = "flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-raised px-1.5 text-center text-sm font-bold leading-tight tabular-nums";

function Bundle({ chest, offer, price, disabled, onBuy }: { chest: ChestView; offer: RealMoneyOffer | undefined; price: string; disabled: boolean; onBuy: () => void }) {
  const { t, locale } = useLocale();
  const look = useFanKitLook(chest.tier === "fan_kit", chest.fanKit);
  const claimed = offer?.claimed === true;
  const toxic = chest.tier === "toxic_cards";
  const subtitle = toxic ? t("store.toxic.tagline", { celebrations: TOXIC_CELEBRATIONS, emotes: TOXIC_EMOTES }) : look?.subtitle;
  // A Fan Kit without a club isn't sold once: setting a club opens the next one, so it says nothing.
  const once = !claimed && offer?.limit && !(offer.fanKit && !offer.fanKit.club)
    ? t(offer.limit === "season" ? "store.rm.onceSeasonTag" : offer.fanKit ? "store.rm.onceClubTag" : "store.rm.onceTag") : null;
  const launch = useLaunchNote(claimed ? undefined : offer);
  return (
    <PackLookContext.Provider value={look}>
      {/* Bought: the Fan Kit is done, the Toxic Cards still have something to set. */}
      <button type="button" onClick={onBuy} disabled={disabled || (claimed && !toxic)} data-store-bundle={chest.slug} data-claimed={claimed || undefined} className={cn(CARD, "flex min-h-[112px] min-w-0 items-stretch text-start")}>
        <span className="relative block w-[38%] shrink-0 sm:w-[44%] overflow-hidden" style={look ? { backgroundColor: look.floor } : undefined} aria-hidden>
          {toxic ? <ToxicReel className="absolute inset-0" emote={44} /> : <PlayerArt chest={chest} on={false} able={false} index={0} />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 p-2 sm:p-2.5">
          <span className="text-xs font-bold sm:text-sm leading-tight [overflow-wrap:anywhere]">{t(TIER_NAME_KEY[chest.tier])}</span>
          {subtitle && <span className="text-xs font-medium leading-tight text-white/70 max-lg:sr-only">{subtitle}</span>}
          {once && <span className="sr-only">{once}</span>}
          {chest.coins > 0 && !claimed && <span className="flex items-center gap-1 text-xs font-semibold tabular-nums"><CoinIcon size={14} />{chest.coins.toLocaleString(locale)}<span className="sr-only"> {t("common.altCoins")}</span></span>}
          {claimed && <span className="flex items-center gap-1 text-xs font-semibold leading-tight text-white/70"><Check aria-hidden className="size-3.5 shrink-0" strokeWidth={3} />{t("store.rm.claimed")}</span>}
          {!claimed && <span className={PRICE}><StruckPrice price={fullPrice(offer)} className="text-xs text-white/70" /><span>{price}</span></span>}
          {claimed && toxic && <span className={PRICE}>{t("store.equip")}</span>}
          {launch && <span className="text-xs font-medium leading-tight text-white/70" data-launch>{launch}</span>}
        </span>
      </button>
    </PackLookContext.Provider>
  );
}

/**
 * Everything sold for real money, as one small area on top of the Store: the bundles, then the coin packs. What is
 * inside each is in the window it opens. The rest of the Store is for coins.
 */
export function OfferStrip({ chests, packs, offerBySlug, price, disabled, onChest, onPack }: OfferRowsProps) {
  const { t, locale } = useLocale();
  const deal = (pack: OfferRowsProps["packs"][number]) => ({ coins: pack.coins, cents: offerBySlug.get(pack.slug)?.quote.priceCents ?? pack.priceCents });
  return (
    <div className={cn("grid gap-2", chests.length > 0 && packs.length > 0 && "lg:grid-cols-[6fr_5fr]")}>
      {chests.length > 0 && (
        <div className={cn("grid min-w-0 gap-2", chests.length > 1 && "grid-cols-2")} data-store-bundles>
          {chests.map((chest) => {
            const offer = offerBySlug.get(chest.slug);
            return <Bundle key={chest.slug} chest={chest} offer={offer} price={price(chest.slug, chest.priceCents)} disabled={disabled(chest.slug)} onBuy={() => onChest(chest, offer)} />;
          })}
        </div>
      )}
      {packs.length > 0 && (
        <div className="grid min-w-0 grid-cols-3 gap-2" data-store-packs>
          {packs.map((pack) => {
            // The phone app's prices are its device store's, not these cents.
            const extra = nativeStore ? 0 : extraCoins(deal(pack), deal(packs[0]!));
            return (
              <button key={pack.slug} type="button" onClick={() => onPack(pack, offerBySlug.get(pack.slug))} disabled={disabled(pack.slug)} data-store-pack={pack.slug} className={cn(CARD, "relative flex min-w-0 flex-col items-center justify-end gap-1.5 p-2 pt-5 lg:pt-2")}>
                <span className="relative hidden h-10 w-full lg:block" aria-hidden><Image src={pack.art} alt="" fill sizes="80px" className="object-contain" draggable={false} /></span>
                <span className="flex items-center justify-center gap-1 whitespace-nowrap text-sm font-bold tabular-nums">
                  <CoinIcon size={16} />{pack.coins.toLocaleString(locale)}<span className="sr-only"> {t("common.altCoins")}</span>
                </span>
                {/* How many more coins a dollar buys here than in the smallest pack. */}
                {extra > 0 && <span className="absolute end-0 top-0 rounded-es-lg bg-white px-1.5 text-xs font-bold text-black" data-store-extra><bdi dir="ltr" className="tabular-nums">+{extra}%</bdi><span className="sr-only"> {t("common.altCoins")}</span></span>}
                <span className={PRICE}>{price(pack.slug, pack.priceCents)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
