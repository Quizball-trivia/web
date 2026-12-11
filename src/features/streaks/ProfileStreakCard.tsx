"use client";

import { ChevronRight } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { useStoreWallet } from "@/lib/queries/store.queries";
import type { StreakState } from "@/features/rewards/rewards.api";
import { StreakFlame } from "./StreakFlame";
import { StreakSheetHost } from "./StreakSheet";
import { openStreakSheet } from "./streakSheetStore";
import { WeekTrack } from "./WeekTrack";

/** Own profile (owner 12-04): the streak window's layout on the profile's light card, in place of the old Matchday Day 1–7 coin calendar. */
export function ProfileStreakCard({ streak, className }: { streak: StreakState; className?: string }) {
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const wallet = useStoreWallet({ enabled: true });
  const alive = streak.days > 0;
  return (
    <>
      <section className={cn("rounded-[16px] bg-white/[0.035] p-4", className)} data-profile-streak>
        <button
          type="button"
          onClick={(e) => openStreakSheet("view", e.currentTarget)}
          className="group flex w-full items-center gap-3 rounded-[10px] text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
        >
          <StreakFlame mood={alive ? "lit" : "out"} size={44} play={false} />
          <span className="min-w-0 flex-1">
            <span className={cn("block font-poppins text-[34px] font-extrabold leading-none tabular-nums", alive ? "text-brand-yellow" : "text-white/45")}>{streak.days}</span>
            <span className="mt-1 block font-poppins text-[11px] font-bold uppercase tracking-[0.14em] text-white/60">{tr("streak.dayStreak")}</span>
          </span>
          <span className="rounded-full bg-white/[0.06] px-2.5 py-1 font-poppins text-[10px] font-bold uppercase tracking-[0.12em] text-white/85">{tr("streak.best", { days: streak.best })}</span>
          <ChevronRight className="size-4 shrink-0 text-white/40 transition-colors group-hover:text-white" aria-hidden />
        </button>
        <div className="mt-4 rounded-[12px] bg-white/[0.03] px-2 py-3">
          <WeekTrack week={streak.week} today={streak.today ?? null} onBlue={false} />
        </div>
      </section>
      <StreakSheetHost streak={streak} coins={wallet.data?.coins ?? null} />
    </>
  );
}
