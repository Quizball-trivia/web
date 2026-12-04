"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import { Snowflake } from "lucide-react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { StreakConfirm } from "./StreakConfirm";
import { cn } from "@/lib/utils";
import type { StreakState } from "@/features/rewards/rewards.api";
import { useRewardsViewer } from "@/features/rewards/useRewards";
import { StreakFlame } from "./StreakFlame";
import { StreakMoment } from "./StreakMoment";
import { StreakSheetHost } from "./StreakSheet";
import { openStreakSheet } from "./streakSheetStore";
import { markSeen, noticeFor, seen } from "./streakMoments";
import { atRisk, timeLeft } from "./streakTime";
import { useStreakPurchase } from "./useStreakPurchase";

/** Where "Play online" goes: the Quiz Match game page (its yellow button is the online queue). */
export const PLAY_ONLINE_HREF = "/play/game/match";

const noSubscribe = () => () => {};

/** Play page (Season 3): the once-only "Streak saved" / "Streak lost" moments, the evening card and the streak sheet. */
export function StreakNotices({ streak }: { streak: StreakState | null }) {
  const notice = streak ? noticeFor(streak) : null;
  // Read from storage on the client only (the server treats every notice as seen, so nothing flashes on hydration).
  const alreadySeen = useSyncExternalStore(noSubscribe, () => (notice ? seen(notice.key) : true), () => true);
  const [closed, setClosed] = useState<string | null>(null);
  // The repair confirm is for the account that opened it: another account signing in closes it.
  const viewer = useRewardsViewer();
  const [confirmFor, setConfirmFor] = useState<{ owner: string | undefined } | null>(null);
  const [openedAs, setOpenedAs] = useState(viewer);
  if (openedAs !== viewer) {
    setOpenedAs(viewer);
    setConfirmFor(null);
  }
  const confirming = confirmFor !== null && confirmFor.owner === viewer;
  const purchase = useStreakPurchase();
  const wallet = useStoreWallet({ enabled: streak != null });
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const open = notice && !alreadySeen && closed !== notice.key ? notice : null;

  const close = () => {
    if (!notice) return;
    markSeen(notice.key);
    setClosed(notice.key);
  };

  const buyFreeze = () => {
    close();
    openStreakSheet("freeze");
  };

  const repair = async () => {
    if (!streak?.lost || !confirmFor) return;
    const ok = await purchase.repair(streak.lost.lostDay, confirmFor.owner);
    setConfirmFor(null);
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
        {open && <StreakMoment key={open.key} data={open.data} onClose={close} onRepair={() => setConfirmFor({ owner: viewer })} onBuyFreeze={buyFreeze} repairing={purchase.pending === "repair"} />}
      </AnimatePresence>
      {streak && <StreakSheetHost streak={streak} coins={wallet.data?.coins ?? null} />}
      {streak?.lost && (
        <StreakConfirm
          open={confirming} kind="repair"
          title={tr("streak.repairTitle", { days: streak.lost.days })} body={tr("streak.repairConfirmBody")}
          action={tr("streak.repairRestore")} coins={streak.lost.repairCoins}
          affordable pending={purchase.pending === "repair"}
          onConfirm={() => void repair()} onClose={() => setConfirmFor(null)}
        />
      )}
    </>
  );
}

/**
 * Evening, today not won: the time left and the way to an online game. Orange when the streak would end, with a freeze
 * to buy beside it; cyan, calmer, when a freeze would cover today.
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
  const canBuy = !covered && streak.freezes < streak.freezesMax;
  return (
    <div
      className={cn(
        "flex items-center rounded-[12px] border transition-colors",
        covered ? "border-brand-cyan/30 bg-brand-cyan/[0.06]" : "border-brand-orange/40 bg-brand-orange/[0.09]",
        className,
      )}
      data-streak-risk={covered ? "covered" : "open"}
    >
      <Link
        href={PLAY_ONLINE_HREF}
        className={cn(
          "group flex min-w-0 flex-1 items-center gap-3 rounded-[11px] px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow md:px-4",
          covered ? "hover:bg-brand-cyan/[0.04]" : "hover:bg-brand-orange/[0.05]",
          canBuy && "pr-2 md:pr-2",
        )}
        data-streak-risk-play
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
      {canBuy && (
        <button
          type="button" onClick={(e) => openStreakSheet("freeze", e.currentTarget)}
          aria-label={`${tr("streak.buyAFreeze")} · ${streak.freezeCoins.toLocaleString()}`}
          className="mr-3 inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-brand-cyan/60 px-2.5 font-poppins text-[12px] font-bold uppercase tracking-wide text-brand-cyan transition-colors hover:bg-brand-cyan/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 md:mr-4 md:px-3"
          data-streak-risk-freeze
        >
          <Snowflake className="size-3.5" strokeWidth={2.5} aria-hidden />
          <span className="hidden sm:inline">{tr("streak.freezeShort")}</span>
          <span className="inline-flex items-center gap-0.5 normal-case text-white tabular-nums"><CoinIcon size={13} />{streak.freezeCoins.toLocaleString()}</span>
        </button>
      )}
    </div>
  );
}
