"use client";

import { Flame, LifeBuoy } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { MatchdayCalendar } from "./MatchdayCalendar";
import type { RewardsState } from "./rewards.api";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;

type Streak = RewardsState["streak"];

/** The closest unpaid milestone above today's streak, else the next "every N days" multiple. */
export function nextStreakBonus(streak: Streak): { days: number; coins: number; helplines: number } | null {
  const milestone = streak.milestones.filter((m) => !m.paid && m.days > streak.days).sort((a, b) => a.days - b.days)[0];
  if (milestone) return { days: milestone.days, coins: milestone.coins, helplines: milestone.helplines };
  if (streak.every.days <= 0) return null;
  return { days: (Math.floor(streak.days / streak.every.days) + 1) * streak.every.days, coins: streak.every.coins, helplines: 0 };
}

/** Profile: the one streak number (Matchdays in a row), the calendar, and the next streak bonus. */
export function MatchdayStreakCard({ state, className }: { state: RewardsState; className?: string }) {
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const days = state.streak.days;
  const next = nextStreakBonus(state.streak);
  return (
    <section className={cn("rounded-[16px] bg-white/[0.04] p-4", className)} data-profile-streak data-matchday-streak>
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-full bg-brand-orange/15">
          <Flame className={cn("size-6", days > 0 ? "fill-brand-orange text-brand-orange" : "text-white/40")} aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="text-[22px] leading-none text-white tabular-nums" style={poppins}>{days}</div>
          <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{tr("rewards.streakTitle")}</div>
        </div>
      </div>
      <MatchdayCalendar calendar={state.calendar} countedToday={state.today.counted} compact className="mt-3" />
      {next && (
        <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/70" data-streak-next={next.days}>
          {tr("rewards.streakNext", { days: next.days, coins: next.coins })}
          {next.helplines > 0 && <LifeBuoy className="size-3 text-brand-cyan" aria-hidden />}
        </p>
      )}
    </section>
  );
}
