"use client";

import { Check } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { useStoreSearchQuery } from "@/features/store/search/StoreSearchProvider";
import { cn } from "@/lib/utils";
import { ChestArt, H, LineIcon, TIER_COLOR, TIER_NAME_KEY, useLineText } from "./ChestContents";
import { useRealMoneyShop } from "./CoinsSection";
import type { ChestView, RealMoneyOffer } from "./realMoney";

const CARD_BG = "#0B1619";

/**
 * The bundles on top of the Store (owner 12-21, where the Season Pass ticket was): the Starter Kit and the Season Set,
 * one row each with what is inside and the price. A row opens the shop's own sheet (the pick, every line, the total),
 * so nothing is sold from here that the Coins section would not sell. Steps aside while searching, like the coin packs.
 */
export function StoreBundles({ className }: { className?: string }) {
  const { t } = useLocale();
  const shop = useRealMoneyShop();
  const searching = Boolean(useStoreSearchQuery()?.applied);
  if (!shop || searching || shop.chests.length === 0) return null;
  return (
    <section aria-label={t("cosmetics.bundlesTitle")} className={cn("grid gap-2.5 sm:gap-4", shop.chests.length > 1 && "sm:grid-cols-2", className)} data-store-bundles>
      {shop.chests.map((chest) => {
        const offer = shop.offerBySlug.get(chest.slug);
        return (
          <BundleRow key={chest.slug} chest={chest} offer={offer} price={shop.buyLabel(chest.slug, chest.priceCents)} disabled={shop.unavailable(chest.slug)}
            onBuy={() => shop.open(offer && !offer.claimed ? { kind: "chest", chest, offer } : null)} />
        );
      })}
    </section>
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
