"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { useStoreProducts } from "@/lib/queries/store.queries";
import { cn } from "@/lib/utils";
import { clearToxicInterest, freshInterest, useToxicInterest, type ToxicInterest } from "@/features/store/toxic/interest";
import { TOXIC } from "@/features/store/toxic/catalog";
import { ToxicReel } from "@/features/store/toxic/ToxicReel";
import { H, TIER_COLOR, TIER_NAME_KEY } from "./ChestContents";
import { readStandard } from "./CoinsSection";
import { useFanKitLook } from "./fanKitLook";
import { PlayerArt, StruckPrice, fullPrice, useLaunchNote } from "./OfferCards";
import { PackLookContext } from "./packLook";
import { useCurrentCatalogue } from "./useCurrentCatalogue";
import { chestsFrom, formatUsd, useRealMoneyOffers, type ChestView, type RealMoneyOffer } from "./realMoney";

type Why = ToxicInterest["why"] | null;

/** The one bundle to show: the Toxic Cards to who has just asked for one or been hit by one, else the Fan Kit; never one already bought. */
export function pickOffer(chests: readonly ChestView[], offers: ReadonlyMap<string, RealMoneyOffer>, why: Why): { chest: ChestView; offer: RealMoneyOffer } | null {
  const order = why ? ["toxic_cards", "fan_kit"] : ["fan_kit", "toxic_cards"];
  for (const tier of order) {
    const chest = chests.find((c) => c.tier === tier);
    const offer = chest && offers.get(chest.slug);
    if (chest && offer && !offer.claimed) return { chest, offer };
  }
  return null;
}

/** Picks what to show and holds why, for as long as the screen is up. */
export default function Offer({ rivalToxic = false, className }: { rivalToxic?: boolean; className?: string }) {
  const { data: products } = useStoreProducts();
  const { data } = useRealMoneyOffers(true, readStandard());
  useCurrentCatalogue(data?.offers, products?.items);
  const live = freshInterest(useToxicInterest())?.why ?? null;
  // Held for as long as this screen is up; the next match starts without it.
  const [held, setHeld] = useState<Why>(live);
  if (live && live !== held && held !== "locked") setHeld(live);
  useEffect(() => () => clearToxicInterest(), []);
  if (!products || !data) return null;
  const offers = new Map(data.offers.map((offer) => [offer.slug, offer]));
  const why = held ?? (rivalToxic ? "rival" : null);
  const pick = pickOffer(chestsFrom(products.items, offers), offers, why);
  return pick ? <OfferCard {...pick} why={why} className={className} /> : null;
}

export function OfferCard({ chest, offer, why, className }: { chest: ChestView; offer: RealMoneyOffer; why: Why; className?: string }) {
  const { t } = useLocale();
  const toxic = chest.tier === "toxic_cards";
  const look = useFanKitLook(!toxic, chest.fanKit);
  const launch = useLaunchNote(offer);
  const line: MessageKey = !toxic ? "store.offer.fan" : why === "locked" ? "store.offer.toxicLocked" : why === "rival" ? "store.offer.toxicRival" : "store.offer.toxic";
  return (
    <PackLookContext.Provider value={look}>
      <Link href={`/store?offer=${encodeURIComponent(chest.slug)}`} data-result-offer={chest.slug} data-why={why ?? undefined}
        className={cn("@container flex min-h-[132px] w-full items-stretch overflow-hidden rounded-[18px] border-[3px] text-start font-poppins text-white transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", className)}
        style={{ backgroundColor: look?.floor ?? TOXIC.floor, borderColor: (look ?? TIER_COLOR[chest.tier]).main }}>
        <span className="relative block w-[42%] max-w-[210px] shrink-0 overflow-hidden" aria-hidden>
          {toxic ? <ToxicReel className="absolute inset-0" emote={68} /> : <PlayerArt chest={chest} on={false} able={false} index={0} />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-3 py-2.5 sm:px-4">
          <span className="text-[17px] uppercase [overflow-wrap:anywhere] sm:text-[20px]" style={{ ...H, fontWeight: 800, lineHeight: 1.05 }}>{t(TIER_NAME_KEY[chest.tier])}</span>
          <span className="text-[12px] font-semibold leading-[1.3] text-white/90 sm:text-[14px]">{t(line)}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="flex min-h-9 items-center gap-1 rounded-[11px] bg-brand-yellow ps-3 pe-2 text-[13px] font-bold text-black sm:text-[14px]">{t("store.offer.see")}<ChevronRight aria-hidden className="size-4 rtl:rotate-180" /></span>
            <span className="flex items-baseline gap-1.5 text-[14px] tabular-nums sm:text-[16px]" style={H}><StruckPrice price={fullPrice(offer)} className="text-[0.85em] text-white/65" />{formatUsd(offer.quote.priceCents)}</span>
          </span>
          {launch && <span className="text-[10px] font-semibold leading-tight text-white/75 sm:text-[11px]">{launch}</span>}
        </span>
      </Link>
    </PackLookContext.Provider>
  );
}
