"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { useBuyer } from "@/features/store/coins/LinePreview";
import { markStoreSource } from "@/lib/analytics/storeSource";
import { cn } from "@/lib/utils";
import { shirtName, starName, starSlug } from "./catalog";
import { starOfTheWeek, useStarDeals, type StarDeal } from "./offers";
import { StarBackdrop, StarStanding } from "./StarFigure";
import { Usd } from "./StarShelf";

/** One slim row outside the Store: a star in their colours, why it is shown, and the way to its window. */
export function StarStrip({ deal, title, line, onOpen, className }: { deal: StarDeal; title: string; line: string; onOpen?: () => void; className?: string }) {
  const { t } = useLocale();
  const { skin } = useBuyer();
  const { pack, shirt, offer } = deal;
  return (
    <Link href={`/store?offer=${starSlug(pack)}`} onClick={onOpen} data-star-strip={pack.id}
      className={cn("flex min-h-[88px] w-full items-stretch overflow-hidden rounded-xl bg-store-card text-start font-poppins text-white transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", className)}>
      <span className="relative block w-[96px] shrink-0 overflow-hidden"><StarBackdrop pack={pack} /><StarStanding pack={pack} shirt={shirt} skin={skin} className="absolute left-1/2 top-2.5 w-[76px] -translate-x-1/2" /></span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3 py-2">
        <span className="text-[15px] font-extrabold leading-tight [overflow-wrap:anywhere]">{title}</span>
        <span className="text-xs font-medium leading-snug text-white/80">{line}</span>
        <span className="mt-0.5 text-sm font-bold text-brand-yellow"><Usd cents={offer.priceCents} /></span>
      </span>
      <span className="me-3 flex min-h-10 shrink-0 items-center gap-0.5 self-center rounded-lg bg-brand-yellow pe-1.5 ps-3 text-sm font-bold text-black">{t("starPacks.see")}<ChevronRight aria-hidden className="size-4 rtl:rotate-180" /></span>
    </Link>
  );
}

/** In the avatar editor, over the hair, beards, shirts and boots: this week's star, the whole look in one pack. */
export function StarPackHint({ enabled = true }: { enabled?: boolean }) {
  const { t, locale } = useLocale();
  const { data } = useStarDeals(enabled);
  const deal = data ? starOfTheWeek(data) : null;
  return deal ? <StarStrip deal={deal} title={starName(deal.pack, locale)} line={t("starPacks.wholeLook")} onOpen={() => markStoreSource("customise")} className="bg-surface-card" /> : null;
}

/** After a match: the star the rival wore, else this week's. */
export function StarResultOffer({ deal, rival, className }: { deal: StarDeal; rival: boolean; className?: string }) {
  const { t, locale } = useLocale();
  const name = starName(deal.pack, locale);
  return rival
    ? <StarStrip deal={deal} title={t("starPacks.rivalLook", { star: name })} line={t("starPacks.getToo")} className={className} />
    : <StarStrip deal={deal} title={t("starPacks.winLike")} line={`${name} · ${shirtName(deal.pack, deal.shirt, locale)}`} className={className} />;
}
