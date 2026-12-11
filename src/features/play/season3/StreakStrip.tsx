"use client";

import { Check, ChevronRight, Flame } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";

/**
 * The Play page's daily line (owner 12-04): only the streak and its one rule, win one online game today. No Matchday
 * calendar, dailies or first-play counts beside it. Tap opens the streak window; the at-risk clock is StreakNotices'.
 */
export function StreakStrip({ days, wonToday, rule = "win", onOpen }: {
  days: number;
  wonToday: boolean;
  rule?: "win" | "play";
  /** Opens the streak window; absent for guests and older backends. */
  onOpen?: (returnTo: HTMLElement) => void;
}) {
  const { t } = useLocale();
  const tr = t as (key: string, values?: Record<string, string | number>) => string;
  const running = days > 0;
  const line = wonToday ? tr("streak.wonToday") : running ? tr(rule === "play" ? "streak.needPlay" : "streak.needWin") : tr("streak.startHint");
  const body = (
    <>
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", running ? "bg-brand-yellow/15" : "bg-white/[0.06]")} aria-hidden>
        <Flame className={cn("size-5", running ? "fill-brand-yellow text-brand-yellow" : "text-white/40")} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className="truncate font-poppins text-[15px] font-bold leading-tight text-white" data-streak-days={days}>
          {running ? tr("rewards.streak", { count: days }) : tr("streak.kicker")}
        </span>
        <span className={cn("flex items-center gap-1 font-poppins text-[13px] font-semibold leading-tight", wonToday ? "text-brand-green-light" : running ? "text-brand-yellow" : "text-white/65")}>
          {wonToday && <Check className="size-3.5 shrink-0" strokeWidth={3} aria-hidden />}
          <span className="truncate">{line}</span>
        </span>
      </span>
      {onOpen && <ChevronRight className="size-4 shrink-0 text-white/40 transition-colors group-hover:text-white/70" aria-hidden />}
    </>
  );
  const shell = "group flex w-full items-center gap-3 rounded-[12px] bg-white/[0.05] px-3 py-2.5 md:px-4";
  if (!onOpen) return <div className={shell} data-streak-strip>{body}</div>;
  return (
    <button
      type="button"
      onClick={(e) => onOpen(e.currentTarget)}
      className={cn(shell, "outline-none transition-colors hover:bg-white/[0.07] focus-visible:ring-2 focus-visible:ring-brand-yellow")}
      data-streak-strip
    >
      {body}
    </button>
  );
}
