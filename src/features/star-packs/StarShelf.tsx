"use client";

import { useState } from "react";
import { Check, ChevronRight } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { useSeen } from "@/features/store/toxic/ToxicClip";
import { useBuyer } from "@/features/store/coins/LinePreview";
import { formatUsd } from "@/features/store/coins/realMoney";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import { starName, type StarWhy } from "./catalog";
import { starOfTheWeek, type StarDeal } from "./offers";
import { StarBackdrop, StarScene, StarStanding } from "./StarFigure";

const WHY: Record<StarWhy, MessageKey> = { club: "starPacks.yourClub", country: "starPacks.yourCountry", popular: "starPacks.popular" };
const CARD = "overflow-hidden rounded-xl bg-store-card text-white transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";
/** In the row before "See all". */
const ROW = 12;

export const Usd = ({ cents }: { cents: number }) => <bdi dir="ltr" className="tabular-nums">{formatUsd(cents)}</bdi>;

function Card({ deal, open, wide }: { deal: StarDeal; open: (deal: StarDeal) => void; wide: boolean }) {
  const { t, locale } = useLocale();
  const { skin } = useBuyer();
  const { pack, shirt, offer, why } = deal;
  return (
    <button type="button" onClick={() => open(deal)} data-star-card={pack.id} className={cn(CARD, "flex shrink-0 snap-start flex-col text-center", wide ? "w-full" : "w-[142px] sm:w-[164px]")}>
      <span className="relative flex aspect-[4/5] w-full items-end justify-center overflow-hidden">
        <StarBackdrop pack={pack} number={pack.shirts[shirt]!.number} />
        <StarStanding pack={pack} shirt={shirt} skin={skin} className="relative mb-1.5 w-[58%]" />
      </span>
      <span className="flex flex-1 flex-col justify-center gap-0.5 px-2 py-2">
        <span className="text-sm font-bold leading-tight">{starName(pack, locale)}</span>
        <span className="text-xs font-medium text-white/70">{t(WHY[why])}</span>
        {offer.claimed
          ? <span className="flex items-center justify-center gap-1 text-sm font-bold text-brand-green"><Check aria-hidden className="size-4" strokeWidth={3} />{t("store.owned")}</span>
          : <span className="text-sm font-bold text-brand-yellow"><Usd cents={offer.priceCents} /></span>}
      </span>
    </button>
  );
}

/** This week's star, celebrating while it is on screen. */
function WeekCard({ deal, open }: { deal: StarDeal; open: (deal: StarDeal) => void }) {
  const { t, locale } = useLocale();
  const { skin } = useBuyer();
  const [box, seen] = useSeen<HTMLSpanElement>();
  return (
    <button type="button" onClick={() => open(deal)} data-star-week={deal.pack.id} className={cn(CARD, "flex w-full text-start active:scale-[0.99]")}>
      <span ref={box} className="relative block h-[232px] w-[46%] shrink-0 sm:h-[300px]"><StarScene pack={deal.pack} shirt={deal.shirt} skin={skin} live={seen} wide /></span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 p-4 sm:gap-2.5 sm:p-7">
        <span className="text-xs font-bold text-brand-yellow sm:text-sm">{t("starPacks.week")}</span>
        <span className="text-xl font-extrabold leading-tight sm:text-3xl">{starName(deal.pack, locale)}</span>
        <span className="text-sm leading-snug text-white/80 sm:text-base">{t("starPacks.contents")}</span>
        <span className="mt-1.5 flex min-h-12 w-full max-w-[260px] items-center justify-center rounded-xl bg-brand-yellow px-4 text-base font-bold text-black"><Usd cents={deal.offer.priceCents} /></span>
      </span>
    </button>
  );
}

/** The Store's top: this week's star large, celebrating, then the stars of the buyer's club and country, then the rest. */
export function StarShelf({ deals, open }: { deals: readonly StarDeal[]; open: (deal: StarDeal) => void }) {
  const { t } = useLocale();
  const [all, setAll] = useState(false);
  const week = starOfTheWeek(deals);
  if (deals.length === 0) return null;
  const rest = deals.filter((deal) => deal.pack.id !== week?.pack.id);
  return (
    <section data-star-shelf className="mb-6 font-poppins text-white">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold leading-tight sm:text-2xl">{t("starPacks.title")}</h2>
        {rest.length > 2 && (
          <button type="button" onClick={() => setAll(!all)} aria-expanded={all} data-star-all className="-me-1 flex min-h-11 items-center rounded-lg px-1 text-sm font-semibold text-white/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            {t(all ? "starPacks.less" : "starPacks.seeAll")}<ChevronRight aria-hidden className={cn("size-4 transition-transform rtl:rotate-180", all && "-rotate-90 rtl:-rotate-90")} />
          </button>
        )}
      </div>
      {week && <WeekCard deal={week} open={open} />}
      <div className={all ? "mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6" : "-mx-4 mt-3 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"}>
        {(all ? rest : rest.slice(0, ROW)).map((deal) => <Card key={deal.pack.id} deal={deal} open={open} wide={all} />)}
      </div>
    </section>
  );
}
