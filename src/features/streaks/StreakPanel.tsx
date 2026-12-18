"use client";

import { nativeStore, useDeviceStore, buyNative } from "@/features/store/nativeBilling";
import { useEffect, useState } from "react";
import { Snowflake } from "lucide-react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import { formatUsd, startRealMoneyCheckout, useRealMoneyOffers } from "@/features/store/coins/realMoney";
import { useAuthStore } from "@/stores/auth.store";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import type { StreakState } from "@/features/rewards/rewards.api";
import { useRewardsViewer } from "@/features/rewards/useRewards";
import { cn } from "@/lib/utils";
import { StreakConfirm } from "./StreakConfirm";
import { StreakFlame } from "./StreakFlame";
import { WeekTrack } from "./WeekTrack";
import { useStreakCountdown } from "./useStreakCountdown";
import { useStreakPurchase } from "./useStreakPurchase";

/**
 * Everything about the streak in one place (owner 12-04: laid out like Duolingo's streak screen, flat): the repair while
 * it is open, the big number and the flame, the week as a joined track, and the freezes held with a way to buy one. `openFreeze`: start with the freeze purchase up.
 */
export function StreakPanel({ streak, coins, openFreeze = false, demo = false }: { streak: StreakState; coins: number | null; openFreeze?: boolean; demo?: boolean }) {
  const { t, locale } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const purchase = useStreakPurchase();
  const viewer = useRewardsViewer();
  // The account (and, for a repair, the lost day) a confirmation was opened for: it buys for that account and offer only.
  const [open, setOpen] = useState<{ kind: "freeze" | "repair"; owner: string | undefined; lostDay: string | null } | null>(null);
  const [openedAs, setOpenedAs] = useState(viewer);
  if (openedAs !== viewer) {
    setOpenedAs(viewer);
    setOpen(null);
  }
  const confirm = open && open.owner === viewer ? open.kind : null;
  const setConfirm = (kind: "freeze" | "repair" | null, lostDay: string | null = null) =>
    setOpen(kind ? { kind, owner: viewer, lostDay } : null);
  const full = streak.freezes >= streak.freezesMax;
  const fitsPack = streak.freezesMax - streak.freezes >= 3;
  const device = useDeviceStore();
  const offers = useRealMoneyOffers(!demo && !!viewer && fitsPack, true);
  const pack = offers.data?.offers.find(o => o.quote.kind === "freeze_pack" && o.slug === "s3_streak_freezes_3" && o.quote.priceCents === 99 && o.quote.currency === "usd");
  const [starting, setStarting] = useState(false);
  async function buyPack() {
    if (!pack || !viewer || starting || demo || !fitsPack || useAuthStore.getState().user?.id !== viewer) return;
    setStarting(true);
    try {
      if (nativeStore) {
        const purchase = await buyNative(pack.slug, pack.quoteHash);
        if (!purchase.purchaseId) throw new Error("Unconfirmed freeze pack");
        if (useAuthStore.getState().user?.id === viewer) toast.success("+ " + tr("streak.freezePack"));
        return;
      }
      const { url } = await startRealMoneyCheckout({ productSlug: pack.slug, quoteHash: pack.quoteHash, standard: true, locale, expectedUser: viewer });
      if (useAuthStore.getState().user?.id === viewer) window.location.assign(url);
    } catch {
      toast.error(tr("store.rm.startFailed"));
    } finally {
      setStarting(false);
    }
  }
  const repairable = streak.lost?.canRepair ? streak.lost : null;
  const repairTime = useStreakCountdown(repairable?.repairUntil, tr);
  const price = confirm === "repair" ? repairable?.repairCoins ?? 0 : streak.freezeCoins;
  const alive = streak.days > 0;
  const line = tr(streak.countedToday ? "streak.skyDone" : "streak.skyHint");

  // After mount, not during it: the sheet focuses its own close button first, so the confirm returns focus there.
  useEffect(() => {
    if (!openFreeze || full) return;
    const frame = requestAnimationFrame(() => setConfirm("freeze"));
    return () => cancelAnimationFrame(frame);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onConfirm = async () => {
    if (!open) return;
    if (open.kind === "repair" && (!repairable || repairable.lostDay !== open.lostDay)) {
      toast.error(tr("streak.offerEnded"));
      setConfirm(null);
      return;
    }
    const ok = open.kind === "repair" ? await purchase.repair(open.lostDay!, open.owner) : await purchase.buyFreeze(open.owner);
    if (ok) toast.success(open.kind === "repair" ? tr("streak.repaired", { days: repairable?.days ?? 0 }) : tr("streak.freezeBought"));
    else toast.error(tr(purchase.error === "not_enough_coins" ? "streak.notEnoughCoins" : purchase.error === "freezes_full" ? "streak.freezesFull" : "streak.buyFailed"));
    setConfirm(null);
  };

  return (
    <div className="@container flex flex-col gap-4" data-streak-panel>
      {repairable && (
        <div className="flex flex-col gap-2.5 rounded-[14px] bg-black/15 p-3 ring-1 ring-inset ring-brand-yellow/60 min-[400px]:flex-row min-[400px]:items-center" data-streak-panel-repair>
          <div className="min-w-0 flex-1 text-start">
            <p className="font-poppins text-[13px] font-bold text-white">{tr("streak.repairTitle", { days: repairable.days })}</p>
            <p className="font-poppins text-[12px] font-bold text-brand-yellow">{repairTime ? tr("streak.repairLeft", { time: repairTime }) : tr("streak.repairHow")}</p>
          </div>
          <button type="button" onClick={() => setConfirm("repair", repairable.lostDay)} disabled={starting || purchase.pending !== null}
            className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-brand-yellow px-4 min-[400px]:w-auto font-poppins text-[12px] font-bold uppercase tracking-wide text-[#0E1B3D] hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            data-streak-panel-repair-buy>
            {tr("streak.repairStore")}
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap normal-case"><CoinIcon size={15} />{repairable.repairCoins.toLocaleString()}</span>
          </button>
        </div>
      )}

      <section className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 px-1 pt-1 @min-[348px]:gap-x-4" data-streak-panel-hero>
        <div className="min-w-0">
          <div className={cn("font-poppins text-[clamp(38px,16cqw,64px)] font-extrabold leading-[0.9] tabular-nums rtl:text-right", alive ? "text-brand-yellow" : "text-white/40")} data-streak-panel-days={streak.days}>{streak.days}</div>
          <div className="mt-2 font-poppins text-[11px] font-bold uppercase tracking-[0.16em] text-white/80">{tr("streak.dayStreak")}</div>
        </div>
        <div className="col-start-2 row-start-1 flex max-w-[44cqw] flex-col items-center gap-2 @min-[348px]:row-span-2">
          <StreakFlame mood={alive ? "lit" : "out"} size={76} play={streak.countedToday} />
          <span className="rounded-full bg-black/20 text-center px-2.5 py-1 font-poppins text-[10px] font-bold uppercase tracking-[0.12em] text-white/85">{tr("streak.best", { days: streak.best })}</span>
        </div>
        <p className={cn("col-span-full mt-2 font-poppins @min-[348px]:col-span-1 text-[13px] font-semibold leading-snug", streak.countedToday ? "text-brand-yellow" : "text-white")} data-streak-panel-line>{line}</p>
      </section>

      <section className="rounded-[14px] bg-white/10 px-3 py-4 sm:px-4" data-streak-panel-week>
        <WeekTrack week={streak.week} today={streak.today ?? null} />
      </section>

      <section className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-[14px] bg-white/10 p-3 @min-[348px]:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-4" data-streak-freeze-card>
        <span className="grid size-12 shrink-0 place-items-center rounded-[12px] bg-white text-brand-blue" aria-hidden>
          <Snowflake className="size-6" strokeWidth={2.5} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-poppins text-[14px] font-extrabold uppercase leading-tight text-white">{tr("streak.freezeName")}</h3>
          <p className={cn("mt-0.5 font-poppins text-[12px] font-semibold [font-variant-numeric:tabular-nums]", full ? "text-brand-yellow" : "text-white/85")} data-freezes-held={streak.freezes} data-streak-freezes-label>
            {tr("streak.freezesHeldFull", { count: streak.freezes, max: streak.freezesMax })}
          </p>
          <p className="mt-0.5 font-poppins text-[11px] font-medium leading-snug text-white/65">{tr("streak.freezeEarnHint")}</p>
        </div>
        {!full && (
          <button
            type="button" disabled={starting || purchase.pending !== null} onClick={() => setConfirm("freeze")}
            className="col-span-full inline-flex min-h-11 items-center justify-center gap-2 @min-[348px]:col-span-1 rounded-full bg-brand-yellow px-4 font-poppins text-[12px] font-bold uppercase tracking-[0.08em] text-[#0E1B3D] transition-opacity hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            data-streak-buy-freeze
          >
            {tr("streak.buyFreeze")}
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap normal-case"><CoinIcon size={14} />{streak.freezeCoins.toLocaleString()}</span>
          </button>
        )}
      </section>

      {fitsPack && (demo || (viewer && pack && (!nativeStore || device.price(pack.slug)))) && (
        <button type="button" data-streak-buy-pack disabled={demo || starting || purchase.pending !== null}
          onClick={buyPack} aria-busy={starting}
          className="flex min-h-12 items-center gap-2 rounded-full bg-brand-yellow px-4 py-2 font-poppins text-sm font-bold text-black hover:brightness-105 disabled:cursor-default">
          <Snowflake aria-hidden className="size-5 shrink-0 text-brand-blue" />
          <span className="text-start">{tr("streak.freezePack")}</span>
          <span className="ms-auto whitespace-nowrap">{starting ? "…" : nativeStore ? device.price(pack?.slug) : formatUsd(pack?.quote.priceCents ?? 99, locale)}</span>
        </button>
      )}

      <StreakConfirm
        open={confirm !== null} kind={confirm === "repair" ? "repair" : "freeze"}
        title={confirm === "repair" ? tr("streak.repairTitle", { days: repairable?.days ?? 0 }) : tr("streak.freezeName")}
        body={confirm === "repair" ? tr("streak.repairConfirmBody") : tr("streak.freezeDesc")}
        action={confirm === "repair" ? tr("streak.repairStore") : tr("streak.buyFreeze")}
        coins={price} affordable={coins == null || coins >= price} pending={purchase.pending !== null}
        onConfirm={() => void onConfirm()} onClose={() => setConfirm(null)}
      />
    </div>
  );
}
