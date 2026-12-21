"use client";

import Image from "next/image";
import { Check } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { useStoreSearchQuery } from "@/features/store/search/StoreSearchProvider";
import { cn } from "@/lib/utils";
import { ChestArt, H, LineIcon, TIER_COLOR, TIER_NAME_KEY, useLineText } from "./ChestContents";
import { nativeStore } from "@/features/store/nativeBilling";
import { CoinsSection, useRealMoneyShop } from "./CoinsSection";
import type { ChestView, CoinPackView, RealMoneyOffer } from "./realMoney";

const CARD_BG = "#0B1619";
const PURPLE = "#BA02E8";

/**
 * Everything sold for real money, always on top of the Store (owner 12-21, where the Season Pass ticket was; never a
 * row of the section list): the Starter Kit and the Season Set, one row each with what is inside and the price, then
 * the coin packs. Each opens the shop's own sheet (the pick, every line, the total). `/store#coins` (the header's coin
 * pill) lands here. Steps aside while searching.
 */
export function StoreOffers({ className }: { className?: string }) {
  const { t } = useLocale();
  const shop = useRealMoneyShop();
  const searching = Boolean(useStoreSearchQuery()?.applied);
  if (!shop || searching) return null;
  if (shop.chests.length === 0 && shop.packs.length === 0) {
    // The phone app with nothing to sell says so and offers a retry (the Coins panel); the web shows nothing.
    return nativeStore && shop.signedIn ? <CoinsSection /> : null;
  }
  return (
    <section id="coins" aria-label={t("store.rm.title")} className={cn("scroll-mt-44 space-y-2.5 sm:space-y-4 md:scroll-mt-28", className)} data-store-offers data-rm-tier={shop.offers?.tier ?? ""}>
      {shop.chests.length > 0 && (
        <div className={cn("grid gap-2.5 sm:gap-4", shop.chests.length > 1 && "sm:grid-cols-2")} data-store-bundles>
          {shop.chests.map((chest) => {
            const offer = shop.offerBySlug.get(chest.slug);
            return (
              <BundleRow key={chest.slug} chest={chest} offer={offer} price={shop.buyLabel(chest.slug, chest.priceCents)} disabled={shop.unavailable(chest.slug)}
                onBuy={() => shop.open(offer && !offer.claimed ? { kind: "chest", chest, offer } : null)} />
            );
          })}
        </div>
      )}
      {shop.packs.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-4" data-store-packs>
          {shop.packs.map((pack) => {
            const offer = shop.offerBySlug.get(pack.slug);
            return (
              <PackRow key={pack.slug} pack={pack} price={shop.buyLabel(pack.slug, pack.priceCents)} disabled={shop.unavailable(pack.slug)}
                onBuy={() => shop.open(offer ? { kind: "pack", pack, offer } : null)} />
            );
          })}
        </div>
      )}
    </section>
  );
}

/** A coin pack: its art, the coins, the price. Stacked on a phone (three across), one line on a laptop. */
function PackRow({ pack, price, disabled, onBuy }: { pack: CoinPackView; price: string; disabled: boolean; onBuy: () => void }) {
  const { t } = useLocale();
  return (
    <button type="button" onClick={onBuy} disabled={disabled} data-store-pack={pack.slug}
      className="relative flex min-h-[72px] w-full flex-col items-center justify-center gap-1.5 rounded-[14px] border-2 px-1.5 py-2 font-poppins text-white transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page disabled:cursor-not-allowed disabled:hover:brightness-100 sm:flex-row sm:gap-3 sm:px-3"
      style={{ backgroundColor: CARD_BG, borderColor: pack.tag ? "#FFE500" : "rgba(186,2,232,0.75)" }}>
      {pack.tag && (
        <span className="absolute -top-2.5 left-1/2 max-w-[94%] -translate-x-1/2 truncate rounded-full bg-brand-yellow px-2 py-0.5 text-[9px] uppercase text-black sm:text-[10px]" style={H}>
          {t(pack.tag === "popular" ? "store.rm.popular" : "store.rm.bestValue")}
        </span>
      )}
      <span className="relative size-9 shrink-0 sm:size-11">
        <Image src={pack.art} alt="" fill sizes="44px" className="object-contain" draggable={false} />
      </span>
      <span className="flex min-w-0 items-center gap-1 text-[14px] tabular-nums sm:flex-1 sm:text-[18px]" style={H}>
        <CoinIcon size={16} />{pack.coins.toLocaleString()}<span className="sr-only"> {t("common.altCoins")}</span>
      </span>
      <span className={cn("flex min-h-8 max-w-full shrink-0 items-center justify-center rounded-[10px] px-2.5 py-1 text-center text-[13px] uppercase tabular-nums text-white sm:min-h-10 sm:px-3.5 sm:text-[15px]", disabled && "opacity-50")}
        style={{ ...H, lineHeight: 1.15, backgroundColor: PURPLE }}>
        {price}
      </span>
    </button>
  );
}

function BundleRow({ chest, offer, price, disabled, onBuy }: { chest: ChestView; offer: RealMoneyOffer | undefined; price: string; disabled: boolean; onBuy: () => void }) {
  const { t } = useLocale();
  const text = useLineText();
  const { main } = TIER_COLOR[chest.tier];
  const claimed = offer?.claimed === true;
  const items = chest.lines.filter((line) => line.kind !== "coins");
  return (
    <button type="button" onClick={onBuy} disabled={disabled || claimed} data-store-bundle={chest.slug} data-claimed={claimed || undefined}
      className={cn(
        "group flex min-h-[88px] w-full items-center gap-3 rounded-[14px] border-2 px-3 py-2.5 text-start font-poppins text-white transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page disabled:cursor-not-allowed disabled:hover:brightness-100 sm:gap-4 sm:px-4",
        claimed && "opacity-60",
      )}
      style={{ backgroundColor: CARD_BG, borderColor: main }}>
      <ChestArt tier={chest.tier} className="w-[54px] shrink-0 sm:w-[64px]" />
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[16px] uppercase [overflow-wrap:anywhere] sm:text-[18px]" style={H}>{t(TIER_NAME_KEY[chest.tier])}</span>
          {/* A claimed bundle says so here and has no price: its label is a sentence in some languages, too long for the button. */}
          {(claimed || offer?.limit) && (
            <span className="flex items-center gap-1 rounded-full border border-white/25 px-2 py-0.5 text-[10px] uppercase text-white/75" style={H}>
              {claimed && <Check aria-hidden size={12} strokeWidth={3} />}
              {t(claimed ? "store.rm.claimed" : offer?.limit === "season" ? "store.rm.onceSeasonTag" : "store.rm.onceTag")}
            </span>
          )}
        </span>
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="flex items-center gap-1 text-[14px] tabular-nums" style={H}>
            <CoinIcon size={18} />{chest.coins.toLocaleString()}<span className="sr-only"> {t("common.altCoins")}</span>
          </span>
          {chest.options.length > 0 && (
            <span className="flex items-center -space-x-2" title={t("store.rm.pickLine", { count: chest.options.length })}>
              {chest.options.map((option) => <LineIcon key={option.slug} line={option} size={26} />)}
              <span className="sr-only">{t("store.rm.pickLine", { count: chest.options.length })}</span>
            </span>
          )}
          {items.map((line) => (
            <span key={"slug" in line ? line.slug : "coins"} className="flex items-center" title={text(line).name}>
              <LineIcon line={line} size={26} /><span className="sr-only">{text(line).name}</span>
            </span>
          ))}
        </span>
      </span>
      {!claimed && (
        <span className={cn("flex min-h-10 max-w-[42%] shrink-0 items-center justify-center rounded-[12px] px-3 py-1 text-center text-[14px] uppercase leading-tight tabular-nums sm:min-h-11 sm:px-4 sm:text-[16px]", disabled && "opacity-50")}
          style={{ ...H, lineHeight: 1.15, backgroundColor: main, color: "#071013" }}>
          {price}
        </span>
      )}
    </button>
  );
}
