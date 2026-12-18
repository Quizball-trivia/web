"use client";

import { ChevronRight } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import type { StreakState } from "@/features/rewards/rewards.api";
import { StreakFlame } from "./StreakFlame";
import { openStreakSheet } from "./streakSheetStore";
import { WeekTrack } from "./WeekTrack";

/** Own profile (owner 12-04): the streak window's layout on the profile's blue card, in place of the old Matchday Day 1–7 coin calendar. */
export function ProfileStreakCard({ streak, className }: { streak: StreakState; className?: string }) {
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const alive = streak.days > 0;
  return (
    <section className={cn("@container rounded-[16px] bg-brand-blue p-4", className)} data-profile-streak>
      <button
        type="button"
        onClick={(e) => openStreakSheet("view", e.currentTarget)}
        className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-[10px] text-start @min-[350px]:grid-cols-[auto_minmax(0,1fr)_auto_auto] outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
      >
        <StreakFlame mood={alive ? "lit" : "out"} size={44} play={false} />
        <span className="min-w-0">
          <span className={cn("block whitespace-nowrap font-poppins text-[34px] font-extrabold leading-none tabular-nums rtl:text-right", alive ? "text-brand-yellow" : "text-white/85")}>{streak.days}</span>
          <span className="mt-1 block font-poppins text-[11px] font-bold uppercase tracking-[0.14em] text-white/90">{tr("streak.dayStreak")}</span>
        </span>
        <span className="col-start-2 max-w-full justify-self-start rounded-full bg-white/[0.06] @min-[350px]:col-start-3 px-2.5 py-1 font-poppins text-[10px] font-bold uppercase tracking-[0.12em] text-white/85">{tr("streak.best", { days: streak.best })}</span>
        <ChevronRight className="col-start-3 row-start-1 size-4 shrink-0 text-white/80 rtl:rotate-180 @min-[350px]:col-start-4 transition-colors group-hover:text-white" aria-hidden />
      </button>
      <div className="mt-4 rounded-[12px] bg-white/10 px-2 py-3">
        <WeekTrack week={streak.week} today={streak.today ?? null} />
      </div>
    </section>
  );
}
