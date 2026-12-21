"use client";

import { CheckCircle2, CircleDashed } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { MatchdayCalendar } from "./MatchdayCalendar";
import type { RewardsState } from "./rewards.api";
import { nextGoalText } from "./useRewards";

/** Home/Play: the compact Matchday calendar, whether today counted, today's paid games, and the next goal. */
export function MatchdayStrip({ state, className }: { state: RewardsState; className?: string }) {
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  return (
    <section className={cn("rounded-[12px] bg-white/[0.05] px-3 py-2.5 md:px-4", className)} data-matchday-strip aria-label={tr("rewards.calendarTitle")}>
      <div className="mb-2 flex items-center justify-between gap-2 font-poppins text-[10px] font-bold uppercase tracking-wide md:text-[11px]">
        <span className="flex min-w-0 items-center gap-1.5 truncate text-white/80">
          {state.today.counted
            ? <CheckCircle2 className="size-3.5 shrink-0 text-brand-green-light" aria-hidden />
            : <CircleDashed className="size-3.5 shrink-0 text-brand-yellow" aria-hidden />}
          <span className="truncate">{state.today.counted ? tr("rewards.todayCounted") : tr("rewards.todayOpen")}</span>
        </span>
        <span className="shrink-0 tabular-nums text-white/55">{tr("rewards.gamesToday", { count: state.today.gamesCounted, cap: state.today.gamesCap })}</span>
      </div>
      <MatchdayCalendar calendar={state.calendar} countedToday={state.today.counted} compact />
      <p className="mt-2 truncate text-[11px] text-white/60 md:text-xs" data-next-goal={state.nextGoal.kind}>{nextGoalText(t as never, state.nextGoal)}</p>
    </section>
  );
}
