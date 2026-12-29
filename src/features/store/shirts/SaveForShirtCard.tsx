"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ChevronRight, ShoppingBag } from "lucide-react";
import { motion } from "motion/react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale } from "@/contexts/LocaleContext";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { maybeOwned } from "@/features/store/maybeOwned";
import { CoinTopUp } from "@/features/store/coins/CoinTopUp";
import { trackShirtGoalSet, trackShirtGoalShown } from "@/lib/analytics/game-events";
import { markStoreSource } from "@/lib/analytics/storeSource";
import { translatePartName } from "@/lib/avatars/partNames";
import { queryKeys } from "@/lib/queries/queryKeys";
import { cn } from "@/lib/utils";
import { readGoal, writeGoal, type ShirtGoal } from "./goal";
import type { Shirt } from "./shirts";
import { useShirts } from "./useShirts";

const ShirtBuy = dynamic(() => import("./ShirtBuy").then((m) => m.ShirtBuy), { ssr: false });
const PICKS = 4;

export function SaveForShirtCard({ userId, paying, seen, className }: { userId: string; paying: boolean; /** The strip has been on screen. */ seen: boolean; className?: string }) {
  const { t, locale } = useLocale();
  const client = useQueryClient();
  const reduce = usePrefersReducedMotion();
  const { shirts, others, coins, fresh, shirtOf } = useShirts(true);
  // Until the match has paid, the balance is not the one to show an offer for, or to record.
  const [settled, setSettled] = useState(false);
  const [asked, setAsked] = useState(false);
  // For good: the offer asks for the balance itself when it appears, and must not disappear over it.
  if (asked && fresh && !settled) setSettled(true);
  const [goal, setGoal] = useState<ShirtGoal | null>(() => readGoal(userId));
  // The balance the bar starts from: the last one it showed, before this match paid.
  const [from, setFrom] = useState(goal?.seenCoins ?? 0);
  const [picking, setPicking] = useState(false);
  // The items their windows opened on: once owned they leave the lists, and the window must stay to put them on.
  const [buying, setBuying] = useState<Shirt | null>(null);
  const [paid, setPaid] = useState(false);
  const [bought, setBought] = useState(false);
  const [openedOther, setOther] = useState<Shirt | null>(null);
  // Read from the list: a price that changed meanwhile is the one shown.
  const other = openedOther && (others.find((item) => item.slug === openedOther.slug) ?? openedOther);

  // Asked when the card opens, and once more when the match has paid.
  useEffect(() => {
    let left = false;
    void (async () => {
      // One already on its way may have been asked before that.
      await client.cancelQueries({ queryKey: queryKeys.store.wallet() });
      await client.invalidateQueries({ queryKey: queryKeys.store.wallet() });
      if (!left && !paying) setAsked(true);
    })();
    return () => { left = true; };
  }, [client, paying]);

  const [open, setOpen] = useState(false);
  // A shirt bought elsewhere, or no longer sold, is no goal. Until one is chosen: their club's, or the best known.
  // The one being bought is read from the list too: after a refused price, the next try is at the new one.
  const shirt = (buying && (shirtOf(buying.part.id) ?? buying)) ?? (goal ? shirtOf(goal.partId) : null) ?? shirts?.[0] ?? null;
  const slug = shirt?.slug;
  const price = shirt?.price ?? 0;
  const partId = shirt?.part.id;
  const shown = useRef<string | null>(null);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!seen || !settled || paid || !slug || !partId || coins === undefined) return;
    writeGoal(userId, { partId, seenCoins: coins });
    if (shown.current === slug) return;
    shown.current = slug;
    trackShirtGoalShown({ itemSlug: slug, price, coins });
  }, [seen, settled, paid, slug, partId, price, coins, userId]);

  if (!shirts || coins === undefined || bought) return null;
  const n = (value: number) => value.toLocaleString(locale);

  // The button that was pressed goes away: focus stays with the card.
  const show = (pick: boolean) => {
    setPicking(pick);
    requestAnimationFrame(() => root.current?.focus());
  };
  const pick = (next: Shirt) => {
    const chosen = { partId: next.part.id, seenCoins: coins };
    writeGoal(userId, chosen);
    setGoal(chosen);
    setFrom(coins);
    show(false);
    if (next.part.id !== partId) trackShirtGoalSet({ itemSlug: next.slug, price: next.price, coins: settled ? coins : undefined, place: "result" });
  };

  const more = (
    <div className="mt-2.5 rounded-[20px] bg-white/[0.07] p-3" data-shirt-more>
      <div className="flex items-center justify-between gap-3 ps-1">
        <h3 className="min-w-0 text-[15px] font-semibold leading-tight">{t("store.shirt.more")}</h3>
        <Link href="/store" prefetch={false} onClick={() => markStoreSource("shirt_goal")} data-shirt-store
          className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand-blue px-4 text-[14px] font-semibold text-white transition-colors hover:bg-brand-blue/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
          <ShoppingBag size={16} aria-hidden />{t("playProfile.store")}
        </Link>
      </div>
      {others.length > 0 && (
        <div className="mt-2.5 grid grid-cols-4 gap-2">
          {others.map((item) => (
            <button key={item.slug} type="button" onClick={() => setOther(item)} aria-label={`${translatePartName(item.part.name, t)}, ${n(item.price)}`} data-shirt-other={item.slug}
              className="flex min-w-0 flex-col items-center gap-1.5 rounded-[14px] bg-white/90 px-1 py-2.5 text-black transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              {/* eslint-disable-next-line @next/next/no-img-element -- small static art */}
              <img src={item.part.asset} alt="" className="h-11 w-full object-contain px-1.5" />
              <span className="flex items-center gap-1 text-[12px] font-semibold tabular-nums"><CoinIcon size={14} />{n(item.price)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  if (!shirt) return null;
  const share = (value: number) => `${Math.min(100, Math.max(0, (value / price) * 100))}%`;
  const enough = paid || coins >= price || maybeOwned(shirt.slug);
  const name = translatePartName(shirt.part.name, t);
  const bar = (className: string) => (
    <div className={cn("overflow-hidden rounded-full bg-black/30", className)} role="progressbar" aria-label={name} aria-valuemin={0} aria-valuemax={price} aria-valuenow={Math.min(coins, price)}>
      <motion.div className="h-full rounded-full bg-brand-yellow" initial={{ width: share(reduce ? coins : Math.min(from, coins)) }} animate={{ width: share(coins) }} transition={{ duration: reduce ? 0 : 1.1, ease: "easeOut", delay: reduce ? 0 : 0.3 }} />
    </div>
  );
  const strip = (
    <button type="button" onClick={() => setOpen(true)} data-shirt-strip={shirt.slug}
      className={cn("flex w-full items-center gap-3 rounded-[20px] bg-brand-blue py-2 pe-3 ps-2.5 text-start font-poppins text-white transition-colors hover:bg-brand-blue/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- small static art */}
      <img src={shirt.part.asset} alt="" className="size-14 shrink-0 object-contain" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold leading-tight">{name}</span>
        <span className="mt-1.5 flex items-center gap-2.5">
          {!enough && bar("h-3 min-w-0 flex-1")}
          <span className="flex shrink-0 items-center gap-1 text-[13px] font-semibold tabular-nums"><CoinIcon size={14} />{enough ? n(price) : `${n(coins)} / ${n(price)}`}</span>
        </span>
      </span>
      {enough ? <span className="shrink-0 rounded-full bg-brand-yellow px-3.5 py-2 text-[14px] font-bold text-black" data-shirt-ready>{t("store.shirt.get")}</span> : <ChevronRight size={20} aria-hidden className="shrink-0 rtl:rotate-180" />}
    </button>
  );
  const inWindow = (content: ReactNode) => (
    <>
      {strip}
      {/* One window at a time: this one is back when the purchase closes. */}
      <Dialog open={open && !buying && !other} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[24px] border-0 bg-surface-page-alt p-3 pt-12 text-white sm:max-w-md">
          <DialogTitle className="sr-only">{t("store.shirt.savingFor")}</DialogTitle>
          {content}
        </DialogContent>
      </Dialog>
      {/* Before the match has paid, the server says whether the coins are enough. */}
      {other && <ShirtBuy shirt={other} coins={settled ? coins : undefined} place="result" onClose={() => setOther(null)} onBought={() => setOther(null)} />}
      {buying && <ShirtBuy shirt={shirt} coins={settled ? coins : undefined} place="result" onClose={() => setBuying(null)} onPaid={() => setPaid(true)} onBought={() => { setBuying(null); setBought(true); }} />}
    </>
  );

  if (picking) {
    const near = shirts.slice(0, PICKS);
    const options = !near.some((option) => option.slug === slug) ? [shirt, ...near.slice(0, PICKS - 1)] : near;
    return inWindow(
      <section ref={root} tabIndex={-1} className="w-full font-poppins text-white outline-none" data-shirt-goal="pick">
        <div className="rounded-[20px] bg-brand-blue p-4">
        <h3 className="text-center text-[17px] font-bold leading-tight">{t("store.shirt.pick")}</h3>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {options.map((option) => (
            <button key={option.slug} type="button" onClick={() => pick(option)} aria-label={`${translatePartName(option.part.name, t)}, ${n(option.price)}`} data-shirt-pick={option.slug}
              aria-pressed={option.slug === slug}
              className="flex min-w-0 flex-col items-center gap-1.5 rounded-[14px] bg-black/20 px-1 aria-pressed:ring-2 aria-pressed:ring-brand-yellow py-2.5 transition-colors hover:bg-black/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              {/* eslint-disable-next-line @next/next/no-img-element -- small static art */}
              <img src={option.part.asset} alt="" className="h-14 w-full object-contain sm:h-16" />
              <span className="flex items-center gap-1 text-[12px] font-semibold tabular-nums"><CoinIcon size={14} />{n(option.price)}</span>
            </button>
          ))}
        </div>
        </div>
        {more}
      </section>,
    );
  }

  return inWindow(
    <section ref={root} tabIndex={-1} className="w-full font-poppins text-white outline-none" data-shirt-goal={shirt.slug}>
      <div className="rounded-[20px] bg-brand-blue p-4">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- small static art */}
          <img src={shirt.part.asset} alt="" className="size-20 shrink-0 object-contain" />
          <div className="min-w-0 flex-1 text-start">
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="font-medium text-white/85">{t("store.shirt.savingFor")}</span>
              <button type="button" onClick={() => show(true)} className="-my-2 min-h-11 shrink-0 px-1 font-semibold text-white/85 underline-offset-4 hover:underline" data-shirt-change>{t("common.change")}</button>
            </div>
            <div className="text-[18px] font-bold leading-tight [overflow-wrap:anywhere]">{name}</div>
          </div>
        </div>
        {bar("mt-3 h-3.5")}
        <div className="mt-2 flex items-center justify-between text-[14px] font-semibold">
          <span className="flex items-center gap-1.5"><CoinIcon size={16} /><span className="tabular-nums">{n(coins)}</span></span>
          <span className="tabular-nums">{n(price)}</span>
        </div>
      </div>
      <div className="mt-2.5">
        {enough ? (
          <button type="button" onClick={() => setBuying(shirt)} data-shirt-get className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[16px] bg-brand-yellow px-4 text-[17px] font-bold text-black">
            {t("store.shirt.get")}<CoinIcon size={20} /><span className="tabular-nums">{n(price)}</span>
          </button>
        ) : settled && !buying && (
          <CoinTopUp offerOnly short={price - coins} coins={coins} itemSlug={shirt.slug} place="result" />
        )}
      </div>
      {more}
    </section>,
  );
}
