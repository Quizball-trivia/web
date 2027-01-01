"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { useStoreProducts } from "@/lib/queries/store.queries";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { STORAGE_KEYS, storage } from "@/utils/storage";
import { clearToxicInterest, freshInterest, useToxicInterest, type ToxicInterest } from "@/features/store/toxic/interest";
import { TOXIC } from "@/features/store/toxic/catalog";
import { ToxicReel } from "@/features/store/toxic/ToxicReel";
import { useStarGoal } from "@/features/star-packs/goal";
import { starToShow, useStarDeals } from "@/features/star-packs/offers";
import { lookedAt, mayOffer, noteOffered } from "@/features/star-packs/pace";
import { starPackOfLook } from "@/features/star-packs/parts";
import { StarResultOffer } from "@/features/star-packs/StarStrip";
import { H, TIER_COLOR, TIER_NAME_KEY } from "./ChestContents";
import { readStandard } from "./CoinsSection";
import { useFanKitLook } from "./fanKitLook";
import { PlayerArt, StruckPrice, fullPrice, useLaunchNote } from "./OfferCards";
import { PackLookContext } from "./packLook";
import { useCurrentCatalogue } from "./useCurrentCatalogue";
import { chestsFrom, formatUsd, useRealMoneyOffers, type ChestView, type RealMoneyOffer } from "./realMoney";

type Why = ToxicInterest["why"] | null;

type Turn = "star" | "toxic_cards" | "fan_kit";
const TURNS: readonly Turn[] = ["toxic_cards", "fan_kit", "star"];

/** The bundles still for sale to this player. */
const onOffer = (chests: readonly ChestView[], offers: ReadonlyMap<string, RealMoneyOffer>, tier: Turn): { chest: ChestView; offer: RealMoneyOffer } | null => {
  const chest = chests.find((c) => c.tier === tier);
  const offer = chest && offers.get(chest.slug);
  return chest && offer && !offer.claimed ? { chest, offer } : null;
};

/**
 * Whose turn it is of what this player can still buy (`has`): the Toxic Cards to who has just asked for one or been hit
 * by one, else the one after `last` (the one shown before this). Null when nothing is left.
 */
export function nextTurn(has: (turn: Turn) => boolean, why: Why, last: string | null = null): Turn | null {
  if (why && has("toxic_cards")) return "toxic_cards";
  const from = TURNS.indexOf(last as Turn) + 1;
  return TURNS.map((_, i) => TURNS[(from + i) % TURNS.length]!).find(has) ?? null;
}

/** What was shown last: kept for this visit where storage is blocked or full. */
let lastThisVisit: string | null = null;
const readLast = (): string | null => lastThisVisit ?? storage.get<string | null>(STORAGE_KEYS.RESULT_OFFER, null);
function keepLast(turn: Turn): void {
  storage.set(STORAGE_KEYS.RESULT_OFFER, turn);
  lastThisVisit = storage.get<string | null>(STORAGE_KEYS.RESULT_OFFER, null) === turn ? null : turn;
}

/** Tells once that at least half of it has been on screen: an offer below the fold was not turned down. */
function Seen({ onSeen, className, children }: { onSeen: () => void; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const tell = useEffectEvent(onSeen);
  useEffect(() => {
    if (!box.current) return;
    if (!window.IntersectionObserver) return tell();
    const observer = new IntersectionObserver((entries) => {
      // (The first notice comes whatever the share.)
      if (!entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5)) return;
      observer.disconnect();
      tell();
    }, { threshold: 0.5 });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={box} className={className}>{children}</div>;
}

/** Picks what to show and holds why, for as long as the screen is up. */
export default function Offer({ rivalToxic = false, rivalLook, className }: { rivalToxic?: boolean; rivalLook?: { jersey?: string | null; hair?: string | null } | null; className?: string }) {
  const { data: products, isError: noProducts } = useStoreProducts();
  const { data, isError: noOffers } = useRealMoneyOffers(true, readStandard());
  useCurrentCatalogue(data?.offers, products?.items);
  const live = freshInterest(useToxicInterest())?.why ?? null;
  // Held for as long as this screen is up; the next match starts without it.
  const [held, setHeld] = useState<Why>(live);
  if (live && live !== held && held !== "locked") setHeld(live);
  useEffect(() => () => clearToxicInterest(), []);
  const [last] = useState(readLast);
  const why = held ?? (rivalToxic ? "rival" : null);
  const { data: stars, isPending: starsPending } = useStarDeals();
  const theirs = starPackOfLook(rivalLook);
  const goal = useStarGoal();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  // Decided once per screen and account, when the stars have answered: what is noted below, or a later answer, doesn't change the card.
  const [daily, setDaily] = useState<{ owner: string | null; id: string | null } | null>(null);
  if (!starsPending && daily?.owner !== userId) {
    const deal = starToShow(stars ?? [], goal, lookedAt(userId));
    setDaily({ owner: userId, id: deal && mayOffer(userId, deal.pack.id === goal) ? deal.pack.id : null });
  }
  const own = (daily?.owner === userId && stars?.find((deal) => deal.pack.id === daily.id && !deal.offer.claimed)) || null;
  // What the player just met comes first: a toxic celebration, or the look their rival wore.
  const offers = new Map(data?.offers.map((offer) => [offer.slug, offer]));
  const chests = products && data ? chestsFrom(products.items, offers) : null;
  // (The Toxic Cards only while this player can still buy them.)
  const noBundles = !chests && (noProducts || noOffers);
  const toxicFirst = why !== null && !noBundles && (!chests || onOffer(chests, offers, "toxic_cards") !== null);
  // A star shown because nothing is sold for money stays when the bundles answer after all: whose it was, for which account.
  const [alone, setAlone] = useState<{ owner: string | null; rival: boolean } | null>(null);
  const kept = alone?.owner === userId ? alone : null;
  const rivalStar = toxicFirst && !kept?.rival ? undefined : stars?.find((deal) => deal.pack.id === theirs?.id && !deal.offer.claimed);
  // Decided once everything has answered, so no card is swapped for another.
  if (noBundles && !starsPending && (rivalStar || own) && !kept) setAlone({ owner: userId, rival: Boolean(rivalStar) });
  const shown = rivalStar || (kept?.rival === false && own) ? "star" : chests && !starsPending ? nextTurn((next) => (next === "star" ? own !== null : onOffer(chests, offers, next) !== null), why, last) : null;
  // The rival's look is out of turn: the next match goes on where it was.
  const turn = rivalStar ? null : shown;
  useEffect(() => { if (turn) keepLast(turn); }, [turn]);
  const star = rivalStar ?? own;
  if (shown === "star" && star) {
    if (star === rivalStar) return <StarResultOffer deal={star} rival className={className} />;
    return <Seen key={userId} className={className} onSeen={() => { if (userId) noteOffered(userId); }}><StarResultOffer deal={star} rival={false} /></Seen>;
  }
  const pick = shown && chests ? onOffer(chests, offers, shown) : null;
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
