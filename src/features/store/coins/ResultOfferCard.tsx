"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { useStoreProducts } from "@/lib/queries/store.queries";
import { cn } from "@/lib/utils";
import { STORAGE_KEYS, storage } from "@/utils/storage";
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

/**
 * The one bundle to show: the Toxic Cards to who has just asked for one or been hit by one, else the Toxic Cards and the
 * Fan Kit by turns (`last`: the one shown before this); never one already bought.
 */
export function pickOffer(chests: readonly ChestView[], offers: ReadonlyMap<string, RealMoneyOffer>, why: Why, last: string | null = null): { chest: ChestView; offer: RealMoneyOffer } | null {
  const order = why || last !== "toxic_cards" ? ["toxic_cards", "fan_kit"] : ["fan_kit", "toxic_cards"];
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
  const [last] = useState(() => storage.get<string | null>(STORAGE_KEYS.RESULT_OFFER, null));
  const why = held ?? (rivalToxic ? "rival" : null);
  const offers = new Map(data?.offers.map((offer) => [offer.slug, offer]));
  const pick = products && data ? pickOffer(chestsFrom(products.items, offers), offers, why, last) : null;
  const shown = pick?.chest.tier;
  useEffect(() => { if (shown) storage.set(STORAGE_KEYS.RESULT_OFFER, shown); }, [shown]);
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
        className={cn("@container flex min-h-[132px] w-full items-stretch overflow-hidden rounded-xl border-[3px] text-start font-poppins text-white transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", className)}
        style={{ backgroundColor: look?.floor ?? TOXIC.floor, borderColor: "transparent" }}>
        <span className="relative block w-[42%] max-w-[210px] shrink-0 overflow-hidden" aria-hidden>
          {toxic ? <ToxicReel className="absolute inset-0" emote={68} /> : <PlayerArt chest={chest} on={false} able={false} index={0} />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-3 py-2.5 sm:px-4">
          <span className="text-base [overflow-wrap:anywhere] sm:text-xl" style={{ ...H, fontWeight: 700, lineHeight: 1.05 }}>{t(TIER_NAME_KEY[chest.tier])}</span>
          <span className="text-xs font-semibold leading-[1.3] text-white sm:text-sm">{t(line)}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="flex min-h-9 items-center gap-1 rounded-lg bg-brand-yellow ps-3 pe-2 text-sm font-bold text-black sm:text-sm">{t("store.offer.see")}<ChevronRight aria-hidden className="size-4 rtl:rotate-180" /></span>
            <span className="flex items-baseline gap-1.5 text-sm tabular-nums sm:text-base" style={H}><StruckPrice price={fullPrice(offer)} className="text-[0.85em] text-white/70" />{formatUsd(offer.quote.priceCents)}</span>
          </span>
          {launch && <span className="text-xs font-semibold leading-tight text-white/70 sm:text-xs">{launch}</span>}
        </span>
      </Link>
    </PackLookContext.Provider>
  );
}
