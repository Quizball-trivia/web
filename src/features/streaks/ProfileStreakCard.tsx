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
    <section className={cn("rounded-xl bg-surface p-4", className)} data-profile-streak>
      <button
        type="button"
        onClick={(e) => openStreakSheet("view", e.currentTarget)}
        className="group flex w-full items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
      >
        <StreakFlame mood={alive ? "lit" : "out"} size={44} play={false} />
        <span className="min-w-0 flex-1">
          <span className={cn("block font-poppins text-4xl font-extrabold leading-none tabular-nums", alive ? "text-brand-yellow" : "text-white")}>{streak.days}</span>
          <span className="mt-1 block font-poppins text-xs font-bold text-white">{tr("streak.dayStreak")}</span>
        </span>
        <span className="rounded-full bg-line/30 px-2.5 py-1 font-poppins text-xs font-bold text-white">{tr("streak.best", { days: streak.best })}</span>
        <ChevronRight className="size-4 shrink-0 text-white/70 transition-colors group-hover:text-white" aria-hidden />
      </button>
      <div className="mt-4 rounded-xl bg-line/50 px-2 py-3">
        <WeekTrack week={streak.week} today={streak.today ?? null} />
      </div>
    </section>
  );
}
