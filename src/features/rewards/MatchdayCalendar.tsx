"use client";

import { Check, LifeBuoy } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import type { RewardsState } from "./rewards.api";

/**
 * The Matchday calendar's 7 steps: paid ones checked, today's ringed, the next one to earn highlighted. A missed day
 * pauses it; it never resets.
 */
export function MatchdayCalendar({ calendar, countedToday, compact = false, className }: {
  calendar: RewardsState["calendar"];
  countedToday: boolean;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useLocale();
  const next = calendar.steps.find((s) => !s.done)?.step ?? null;
  return (
    <ol className={cn("grid grid-cols-7 gap-1.5", className)} aria-label={t("rewards.calendarTitle")} data-matchday-calendar>
      {calendar.steps.map((s) => {
        const upNext = !countedToday && s.step === next;
        return (
          <li
            key={s.step}
            data-step={s.step}
            data-done={s.done || undefined}
            data-today={s.today || undefined}
            className={cn(
              "flex min-w-0 flex-col items-center justify-center rounded-[10px] border text-center tabular-nums",
              compact ? "gap-0.5 px-0.5 py-1.5" : "gap-1 px-1 py-2.5",
              s.done ? "border-brand-green/50 bg-brand-green/15" : "border-white/10 bg-white/[0.04]",
              s.today && "ring-2 ring-brand-yellow ring-offset-0",
              upNext && "border-brand-yellow/60 bg-brand-yellow/10",
            )}
          >
            <span className={cn("font-poppins font-bold uppercase leading-none text-white/55", compact ? "text-[8px]" : "text-[9px] md:text-[10px]")}>
              {t("rewards.calendarStep", { step: s.step })}
            </span>
            {s.done && <span className="sr-only">{t("rewards.paid")}</span>}
            {s.done ? (
              <Check className={cn("text-brand-green-light", compact ? "size-3.5" : "size-4")} aria-hidden />
            ) : s.helplines > 0 ? (
              <LifeBuoy className={cn("text-brand-cyan", compact ? "size-3.5" : "size-4")} aria-hidden />
            ) : (
              <CoinIcon size={compact ? 12 : 14} />
            )}
            <span className={cn("font-poppins font-semibold leading-none", compact ? "text-[9px]" : "text-[11px]", s.done ? "text-white/60" : "text-white")}>
              {s.coins}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
