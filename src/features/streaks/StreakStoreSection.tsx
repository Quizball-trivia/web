"use client";

import { useState } from "react";
import { Snowflake } from "lucide-react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { StreakConfirm } from "./StreakConfirm";
import { useRewardsState } from "@/features/rewards/useRewards";
import { isStreakState, type StreakState } from "@/features/rewards/rewards.api";
import { cn } from "@/lib/utils";
import { StreakFlame } from "./StreakFlame";
import { StreakWeek } from "./StreakWeek";
import { timeLeft } from "./streakTime";
import { useStreakPurchase } from "./useStreakPurchase";

const POPPINS = { fontFamily: "'Poppins', sans-serif", fontWeight: 800 } as const;

/** Season 3 store: the Streak slot. Freezes (held x/max, buy one) and, while a lost streak can be repaired, the repair. */
export function StreakStoreSection({ coins }: { coins: number | null }) {
  const rewards = useRewardsState();
  if (!rewards || !isStreakState(rewards.streak)) return null;
  return <StreakStoreView streak={rewards.streak} coins={coins} />;
}

export function StreakStoreView({ streak, coins }: { streak: StreakState; coins: number | null }) {
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const purchase = useStreakPurchase();
  const [confirm, setConfirm] = useState<"freeze" | "repair" | null>(null);
  // The repair a confirmation was opened for: if the offer changes while it is open, nothing is bought.
  const [repairFor, setRepairFor] = useState<string | null>(null);
  const full = streak.freezes >= streak.freezesMax;
  const repairable = streak.lost?.canRepair ? streak.lost : null;
  const price = confirm === "repair" ? repairable?.repairCoins ?? 0 : streak.freezeCoins;

  const onConfirm = async () => {
    if (confirm === "repair" && (!repairable || repairable.lostDay !== repairFor)) {
      toast.error(tr("streak.offerEnded"));
      setConfirm(null);
      return;
    }
    const ok = confirm === "repair" ? await purchase.repair(repairFor!) : await purchase.buyFreeze();
    if (ok) toast.success(confirm === "repair" ? tr("streak.repaired", { days: repairable?.days ?? 0 }) : tr("streak.freezeBought"));
    else toast.error(tr(purchase.error === "not_enough_coins" ? "streak.notEnoughCoins" : purchase.error === "freezes_full" ? "streak.freezesFull" : "streak.buyFailed"));
    setConfirm(null);
  };

  return (
    <section id="streak" data-store-slot="streak" className="scroll-mt-24">
      <div className="mb-6">
        <h3 className="text-[28px] uppercase text-white sm:text-[32px]" style={POPPINS}>{tr("streak.storeTitle")}</h3>
        <p className="mt-1.5 text-[13px] uppercase tracking-[0.04em] text-white/70 sm:text-[15px]" style={POPPINS}>{tr(streak.rule === "play" ? "streak.storeSubtitlePlay" : "streak.storeSubtitle")}</p>
      </div>

      <div className="grid items-start gap-3 md:grid-cols-[1.15fr_1fr]">
        <article className={cn("relative overflow-hidden rounded-[20px] border border-brand-cyan/25 bg-surface-play-card p-4 md:p-5", (repairable || full) && "order-2 md:order-none")} data-streak-freeze-card>
          <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-brand-cyan/15 blur-3xl" aria-hidden />
          <div className="relative flex items-start gap-4">
            <StreakFlame mood="frozen" size={64} play={false} />
            <div className="min-w-0 flex-1">
              <h4 className="font-poppins text-lg font-bold text-white">{tr("streak.freezeName")}</h4>
              <p className="mt-0.5 text-[13px] leading-snug text-white/65">{tr("streak.freezeDesc")}</p>
              <div className="mt-3 flex items-center gap-1.5" aria-label={tr("rewards.freezes", { count: streak.freezes, max: streak.freezesMax })} data-freezes-held={streak.freezes}>
                {Array.from({ length: Math.max(streak.freezesMax, streak.freezes) }, (_, i) => (
                  <span key={i} className={cn("flex size-8 items-center justify-center rounded-[9px]", i < streak.freezes ? "bg-brand-cyan/20 text-brand-cyan ring-1 ring-inset ring-brand-cyan/60" : "bg-white/[0.04] text-white/20")}>
                    <Snowflake className="size-4" strokeWidth={2.5} aria-hidden />
                  </span>
                ))}
                <span className={cn("ml-1 font-poppins text-[13px] font-bold tabular-nums", full ? "text-brand-cyan" : "text-white/60")} data-streak-freezes-label>{tr("streak.freezesHeldFull", { count: streak.freezes, max: streak.freezesMax })}</span>
              </div>
            </div>
          </div>
          <div className="relative mt-4 flex items-center justify-between gap-3">
            <span className="text-[12px] text-white/50">{tr("streak.freezeEarnHint")}</span>
            {full ? null : (
              <button
                type="button" disabled={purchase.pending !== null} onClick={() => setConfirm("freeze")}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-brand-cyan px-4 font-poppins text-[13px] font-bold uppercase tracking-wide text-black transition-colors hover:bg-brand-cyan-deep disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                data-streak-buy-freeze
              >
                {tr("streak.buyFreeze")}
                <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-2 py-0.5 normal-case"><CoinIcon size={15} />{streak.freezeCoins.toLocaleString()}</span>
              </button>
            )}
          </div>
        </article>

        <article className={cn("rounded-[20px] border border-white/10 bg-surface-play-card p-4 md:p-5", (repairable || full) && "order-1 md:order-none")} data-streak-store-week>
          {repairable && (
            <div className="mb-4 flex flex-col gap-2.5 rounded-[14px] border border-brand-yellow/30 bg-brand-yellow/[0.07] p-3 min-[480px]:flex-row min-[480px]:items-center" data-streak-store-repair>
              <div className="min-w-0 flex-1 text-left">
                <p className="font-poppins text-[13px] font-bold text-white">{tr("streak.repairTitle", { days: repairable.days })}</p>
                <p className="font-poppins text-[12px] font-bold text-brand-yellow">{timeLeft(repairable.repairUntil) ? tr("streak.repairLeft", { time: timeLeft(repairable.repairUntil)! }) : tr("streak.repairHow")}</p>
              </div>
              <button type="button" onClick={() => { setRepairFor(repairable.lostDay); setConfirm("repair"); }} disabled={purchase.pending !== null}
                className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-brand-yellow px-4 min-[480px]:w-auto font-poppins text-[12px] font-bold uppercase tracking-wide text-black hover:bg-brand-yellow-deep disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
                {tr("streak.repairStore")}
                <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-2 py-0.5 normal-case"><CoinIcon size={15} />{repairable.repairCoins.toLocaleString()}</span>
              </button>
            </div>
          )}
          <div className="flex items-center gap-3">
            <StreakFlame mood={streak.countedToday ? "lit" : streak.days > 0 ? "dim" : "out"} size={40} play={false} />
            <div>
              <div className="font-poppins text-2xl font-extrabold leading-none text-white tabular-nums">{streak.days}</div>
              <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">{tr("streak.dayStreak")}</div>
            </div>
            <span className="ml-auto font-poppins text-[11px] font-bold uppercase tracking-wide text-white/45">{tr("streak.best", { days: streak.best })}</span>
          </div>
          <StreakWeek week={streak.week} today={streak.today} className="mt-4 justify-between" legend />
        </article>
      </div>

      <StreakConfirm
        open={confirm !== null} kind={confirm === "repair" ? "repair" : "freeze"}
        title={confirm === "repair" ? tr("streak.repairTitle", { days: repairable?.days ?? 0 }) : tr("streak.freezeName")}
        body={confirm === "repair" ? tr("streak.repairConfirmBody") : tr("streak.freezeDesc")}
        action={confirm === "repair" ? tr("streak.repairStore") : tr("streak.buyFreeze")}
        coins={price} affordable={coins == null || coins >= price} pending={purchase.pending !== null}
        onConfirm={() => void onConfirm()} onClose={() => setConfirm(null)}
      />
    </section>
  );
}
