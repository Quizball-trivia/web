"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { useBuyer } from "@/features/store/coins/LinePreview";
import { markStoreSource } from "@/lib/analytics/storeSource";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { shirtName, starName, starSlug } from "./catalog";
import { useStarGoal } from "./goal";
import { starToShow, useStarDeals, type StarDeal } from "./offers";
import { lookedAt } from "./pace";
import { StarBackdrop, StarStanding } from "./StarFigure";
import { StarPrice, StarProgress, useStarCoins } from "./StarPrice";

/**
 * One slim row: a star in their colours, why it is shown and what it costs. `saving`: the player's goal, with how far
 * their coins go. Opens the outfit's window: in the Store with `onOpen`, from elsewhere (`href`) by the way there.
 */
export function StarStrip({ deal, title, line, saving = false, whole = false, href, onOpen, className }: { deal: StarDeal; title?: string; line?: string; saving?: boolean; /** The star from head to boots: a taller row. */ whole?: boolean; href?: string; onOpen?: () => void; className?: string }) {
  const { t, locale } = useLocale();
  const { skin } = useBuyer();
  const coins = useStarCoins();
  const { pack, shirt, price } = deal;
  const name = starName(pack, locale);
  const box = cn("flex w-full items-stretch overflow-hidden rounded-xl bg-store-card text-start font-poppins text-white transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", whole ? "min-h-[136px]" : "min-h-[88px]", className);
  const cost = saving && coins !== null
    ? <StarProgress coins={coins} price={price} label={name} className={whole ? "basis-full" : "mt-1"} />
    : <StarPrice price={price} size={whole ? 18 : 16} className={cn("font-bold", whole ? "text-base" : "mt-0.5 text-sm")} />;
  const see = <span className="ms-auto flex min-h-10 shrink-0 items-center gap-0.5 rounded-lg bg-brand-yellow pe-1.5 ps-3 text-sm font-bold text-black">{t("starPacks.see")}<ChevronRight aria-hidden className="size-4 rtl:rotate-180" /></span>;
  const body = (
    <>
      <span className={cn("relative block shrink-0 overflow-hidden", whole ? "w-[104px]" : "w-[96px]")}>
        <StarBackdrop pack={pack} />
        <StarStanding pack={pack} shirt={shirt} skin={skin} className={cn("absolute left-1/2 -translate-x-1/2", whole ? "bottom-1.5 w-[67px]" : "top-2.5 w-[76px]")} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3 py-2">
        <span className={cn("font-extrabold leading-tight [overflow-wrap:anywhere]", whole ? "text-base" : "text-sm")}>{saving ? name : title}</span>
        <span className="text-xs font-medium leading-snug text-white/70">{saving ? t("starPacks.goal") : line}</span>
        {whole ? <span className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">{cost}{see}</span> : cost}
      </span>
      {!whole && <span className="me-3 flex shrink-0 self-center">{see}</span>}
    </>
  );
  return href
    ? <Link href={href} onClick={onOpen} data-star-strip={pack.id} data-star-saving={saving || undefined} className={box}>{body}</Link>
    : <button type="button" onClick={onOpen} data-star-strip={pack.id} data-star-saving={saving || undefined} className={box}>{body}</button>;
}

const hrefOf = (deal: StarDeal) => `/store?offer=${starSlug(deal.pack)}`;

/** In the avatar editor, over the hair, beards, shirts and boots: the star outfit the player saves for or looked at, else one of their club or country. */
export function StarPackHint({ enabled = true }: { enabled?: boolean }) {
  const { t, locale } = useLocale();
  const { data } = useStarDeals(enabled);
  const goal = useStarGoal();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const deal = data ? starToShow(data, goal, lookedAt(userId)) : null;
  return deal ? <StarStrip deal={deal} saving={deal.pack.id === goal} title={starName(deal.pack, locale)} line={t("starPacks.wholeLook")} href={hrefOf(deal)} onOpen={() => markStoreSource("customise")} className="bg-surface-card" /> : null;
}

/** After a match: the star the rival wore, else the one from `starToShow`. */
export function StarResultOffer({ deal, rival, className }: { deal: StarDeal; rival: boolean; className?: string }) {
  const { t, locale } = useLocale();
  const goal = useStarGoal();
  const name = starName(deal.pack, locale);
  const href = hrefOf(deal);
  if (rival) return <StarStrip whole deal={deal} title={t("starPacks.rivalLook", { star: name })} line={t("starPacks.getToo")} href={href} className={className} />;
  return <StarStrip whole deal={deal} saving={deal.pack.id === goal} title={t("starPacks.winLike")} line={`${name} · ${shirtName(deal.pack, deal.shirt, locale).replace(/ (?=\d+$)/, "\u00a0")}`} href={href} className={className} />;
}
