"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import { StreakConfirm } from "./StreakConfirm";
import { cn } from "@/lib/utils";
import type { StreakState } from "@/features/rewards/rewards.api";
import { StreakFlame } from "./StreakFlame";
import { StreakMoment } from "./StreakMoment";
import { markSeen, noticeFor, seen } from "./streakMoments";
import { atRisk, timeLeft } from "./streakTime";
import { useStreakPurchase } from "./useStreakPurchase";

/** Where "Play online" goes: the Quiz Match game page (its yellow button is the online queue). */
export const PLAY_ONLINE_HREF = "/play/game/match";

const noSubscribe = () => () => {};

/** Play page (Season 3): the once-only "Streak saved" / "Streak lost" moments, and the evening card. */
export function StreakNotices({ streak }: { streak: StreakState | null }) {
  const notice = streak ? noticeFor(streak) : null;
  // Read from storage on the client only (the server treats every notice as seen, so nothing flashes on hydration).
  const alreadySeen = useSyncExternalStore(noSubscribe, () => (notice ? seen(notice.key) : true), () => true);
  const [closed, setClosed] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const purchase = useStreakPurchase();
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const open = notice && !alreadySeen && closed !== notice.key ? notice : null;

  const close = () => {
    if (!notice) return;
    markSeen(notice.key);
    setClosed(notice.key);
  };

  const repair = async () => {
    if (!streak?.lost) return;
    const ok = await purchase.repair(streak.lost.lostDay);
    setConfirming(false);
    if (ok) {
      toast.success(tr("streak.repaired", { days: streak.lost.days }));
      close();
    } else {
      toast.error(tr(purchase.error === "not_enough_coins" ? "streak.notEnoughCoins" : "streak.repairFailed"));
    }
  };

  return (
    <>
      {streak && <StreakRiskCard streak={streak} />}
      <AnimatePresence>
        {open && <StreakMoment key={open.key} data={open.data} onClose={close} onRepair={() => setConfirming(true)} repairing={purchase.pending === "repair"} />}
      </AnimatePresence>
      {streak?.lost && (
        <StreakConfirm
          open={confirming} kind="repair"
          title={tr("streak.repairTitle", { days: streak.lost.days })} body={tr("streak.repairConfirmBody")}
          action={tr("streak.repairRestore")} coins={streak.lost.repairCoins}
          affordable pending={purchase.pending === "repair"}
          onConfirm={() => void repair()} onClose={() => setConfirming(false)}
        />
      )}
    </>
  );
}

/**
 * Evening, today not won: the time left and the way to an online game. Orange when the streak would end; cyan, calmer,
 * when a freeze would cover today.
 */
export function StreakRiskCard({ streak, className, now }: { streak: StreakState; className?: string; now?: number }) {
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const [tick, setTick] = useState(() => now ?? Date.now());
  useEffect(() => {
    if (now != null) return;
    const timer = setInterval(() => setTick(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [now]);
  if (!atRisk(streak, tick)) return null;
  const left = timeLeft(streak.todayEndsAt, tick) ?? "";
  const covered = streak.freezes > 0;
  return (
    <Link
      href={PLAY_ONLINE_HREF}
      className={cn(
        "group flex items-center gap-3 rounded-[12px] border px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow md:px-4",
        covered ? "border-brand-cyan/30 bg-brand-cyan/[0.06] hover:bg-brand-cyan/[0.1]" : "border-brand-orange/40 bg-brand-orange/[0.09] hover:bg-brand-orange/[0.14]",
        className,
      )}
      data-streak-risk={covered ? "covered" : "open"}
    >
      <StreakFlame mood={covered ? "frozen" : "dim"} size={30} />
      <span className="min-w-0 flex-1">
        <span className={cn("block font-poppins text-[13px] font-bold leading-tight md:text-sm", covered ? "text-white" : "text-brand-orange")}>
          {covered ? tr("streak.riskFreezeTitle") : tr("streak.riskTitle", { time: left })}
        </span>
        <span className="mt-0.5 block text-[12px] leading-tight text-white/70">
          {covered ? <>{tr("streak.riskFreeze")} · <span className="whitespace-nowrap">{tr("streak.clock", { time: left })}</span></> : tr(streak.rule === "play" ? "streak.riskBodyPlay" : "streak.riskBody", { days: streak.days })}
        </span>
      </span>
      <span className="inline-flex min-h-9 shrink-0 items-center rounded-full bg-brand-green px-3.5 font-poppins text-[12px] font-bold uppercase tracking-wide text-surface-page group-hover:bg-brand-green-light">
        <span className="sm:hidden">{tr("streak.play")}</span><span className="hidden sm:inline">{tr("streak.playOnline")}</span>
      </span>
    </Link>
  );
}
