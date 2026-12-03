"use client";

import { useEffect, useState } from "react";
import { Snowflake } from "lucide-react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import type { StreakState } from "@/features/rewards/rewards.api";
import { cn } from "@/lib/utils";
import { StreakConfirm } from "./StreakConfirm";
import { StreakFlame } from "./StreakFlame";
import { StreakWeek } from "./StreakWeek";
import { timeLeft } from "./streakTime";
import { useStreakPurchase } from "./useStreakPurchase";

/**
 * Everything about the streak in one place: the repair while it is open, the streak and best, the week, and the
 * freezes held with a way to buy one (hidden at the max). `openFreeze`: start with the freeze purchase up.
 */
export function StreakPanel({ streak, coins, openFreeze = false }: { streak: StreakState; coins: number | null; openFreeze?: boolean }) {
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const purchase = useStreakPurchase();
  const [confirm, setConfirm] = useState<"freeze" | "repair" | null>(null);
  // The repair a confirmation was opened for: if the offer changes while it is open, nothing is bought.
  const [repairFor, setRepairFor] = useState<string | null>(null);
  const full = streak.freezes >= streak.freezesMax;
  const repairable = streak.lost?.canRepair ? streak.lost : null;
  const price = confirm === "repair" ? repairable?.repairCoins ?? 0 : streak.freezeCoins;

  // After mount, not during it: the sheet focuses its own close button first, so the confirm returns focus there.
  useEffect(() => {
    if (!openFreeze || full) return;
    const frame = requestAnimationFrame(() => setConfirm("freeze"));
    return () => cancelAnimationFrame(frame);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
    <div className="flex flex-col gap-3" data-streak-panel>
      {repairable && (
        <div className="flex flex-col gap-2.5 rounded-[14px] border border-brand-yellow/30 bg-brand-yellow/[0.07] p-3 min-[400px]:flex-row min-[400px]:items-center" data-streak-panel-repair>
          <div className="min-w-0 flex-1 text-left">
            <p className="font-poppins text-[13px] font-bold text-white">{tr("streak.repairTitle", { days: repairable.days })}</p>
            <p className="font-poppins text-[12px] font-bold text-brand-yellow">{timeLeft(repairable.repairUntil) ? tr("streak.repairLeft", { time: timeLeft(repairable.repairUntil)! }) : tr("streak.repairHow")}</p>
          </div>
          <button type="button" onClick={() => { setRepairFor(repairable.lostDay); setConfirm("repair"); }} disabled={purchase.pending !== null}
            className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-brand-yellow px-4 min-[400px]:w-auto font-poppins text-[12px] font-bold uppercase tracking-wide text-black hover:bg-brand-yellow-deep disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            data-streak-panel-repair-buy>
            {tr("streak.repairStore")}
            <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-2 py-0.5 normal-case"><CoinIcon size={15} />{repairable.repairCoins.toLocaleString()}</span>
          </button>
        </div>
      )}

      <section className="rounded-[16px] border border-white/10 bg-white/[0.03] p-4" data-streak-panel-week>
        <div className="flex items-center gap-3">
          <StreakFlame mood={streak.countedToday ? "lit" : streak.days > 0 ? "dim" : "out"} size={44} play={false} />
          <div className="min-w-0">
            <div className="font-poppins text-[28px] font-extrabold leading-none text-white tabular-nums" data-streak-panel-days={streak.days}>{streak.days}</div>
            <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">{tr("streak.dayStreak")}</div>
          </div>
          <span className="ml-auto self-start font-poppins text-[11px] font-bold uppercase tracking-wide text-white/45">{tr("streak.best", { days: streak.best })}</span>
        </div>
        <p className="mt-3 text-[13px] text-white/65">{tr(streak.rule === "play" ? "streak.storeSubtitlePlay" : "streak.storeSubtitle")}</p>
        <StreakWeek week={streak.week} today={streak.today} className="mt-3 justify-between" legend />
      </section>

      <section className="rounded-[16px] border border-brand-cyan/25 bg-brand-cyan/[0.04] p-4" data-streak-freeze-card>
        <h3 className="font-poppins text-base font-bold text-white">{tr("streak.freezeName")}</h3>
        <p className="mt-0.5 text-[13px] leading-snug text-white/65">{tr("streak.freezeDesc")}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-label={tr("rewards.freezes", { count: streak.freezes, max: streak.freezesMax })} data-freezes-held={streak.freezes}>
            {Array.from({ length: Math.max(streak.freezesMax, streak.freezes) }, (_, i) => (
              <span key={i} className={cn("flex size-8 items-center justify-center rounded-[9px]", i < streak.freezes ? "bg-brand-cyan/20 text-brand-cyan ring-1 ring-inset ring-brand-cyan/60" : "bg-white/[0.04] text-white/20")}>
                <Snowflake className="size-4" strokeWidth={2.5} aria-hidden />
              </span>
            ))}
            <span className={cn("ml-1 font-poppins text-[13px] font-bold tabular-nums", full ? "text-brand-cyan" : "text-white/60")} data-streak-freezes-label>{tr("streak.freezesHeldFull", { count: streak.freezes, max: streak.freezesMax })}</span>
          </div>
          {!full && (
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
        <p className="mt-3 text-[12px] text-white/50">{tr("streak.freezeEarnHint")}</p>
      </section>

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
