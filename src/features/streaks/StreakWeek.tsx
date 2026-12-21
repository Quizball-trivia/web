"use client";

import { motion, useReducedMotion } from "motion/react";
import { Bandage, Minus, Snowflake } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import type { StreakDayState } from "@/features/rewards/rewards.api";

function MiniFlame({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 74" className={className} aria-hidden>
      <path d="M32 2C40 16 54 25 54 45C54 60 44 72 32 72C20 72 10 60 10 45C10 34 16 27 21 20C22 29 25 33 29 34C27 23 28 12 32 2Z" className="fill-current" />
    </svg>
  );
}

const cell: Record<StreakDayState, string> = {
  win: "bg-brand-orange text-surface-page",
  freeze: "bg-brand-cyan/15 text-brand-cyan ring-1 ring-inset ring-brand-cyan/60",
  repair: "bg-brand-yellow/12 text-brand-yellow ring-1 ring-inset ring-brand-yellow/50",
  missed: "bg-white/[0.05] text-white/65",
  today: "border-2 border-dashed border-white/45 text-white/50",
  pending: "bg-white/[0.06] text-white/60",
  future: "bg-white/[0.03] text-transparent",
  before: "bg-white/[0.03] text-transparent",
};

/**
 * The week as a football form guide, Monday to Sunday: a flame for a won day, ice for a frozen one, a patch for a
 * repaired one, a dash for a miss, a dashed box for today. `reveal`: the day whose box fills in now (the moments).
 */
export function StreakWeek({ week, today: todayDay, reveal, revealDelay = 0, atRisk = false, legend = false, size = "md", className }: {
  week: Array<{ day: string; state: StreakDayState }>;
  /** Today's date: marked with a dashed outline in every state (won or not). Defaults to the week's "today" day. */
  today?: string | null;
  reveal?: string | null;
  /** A small key under the row (for views where the week stays on screen). */
  legend?: boolean;
  revealDelay?: number;
  atRisk?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const { t, locale } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const reduced = useReducedMotion() ?? false;
  const box = size === "lg" ? "size-11 rounded-[12px]" : size === "sm" ? "size-7 rounded-[8px]" : "size-9 rounded-[10px]";
  const icon = size === "lg" ? "size-5" : size === "sm" ? "size-3.5" : "size-4";
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const today = todayDay ?? week.find((d) => d.state === "today")?.day ?? null;
  return (
    <div className={cn(legend && "flex flex-col gap-2.5", !legend && className)}>
    <ol className={cn("flex items-end justify-center gap-1.5", size === "lg" && "gap-2", legend && className)} data-streak-week>
      {week.map(({ day, state }) => {
        const isReveal = day === reveal && !reduced;
        const label = weekday.format(new Date(`${day}T00:00:00Z`)).replace(/\.$/, "").slice(0, 3);
        const isToday = day === today;
        return (
          <li key={day} className="flex flex-col items-center gap-1" data-day={day} data-state={state}>
            <span className="relative" aria-current={isToday ? "date" : undefined}>
              <span className={cn("flex items-center justify-center", box, isReveal ? "bg-white/[0.05]" : cell[state], state === "today" && atRisk && "border-brand-orange/80")}>
                {!isReveal && <DayGlyph state={state} className={icon} />}
              </span>
              {isReveal && (
                <motion.span
                  className={cn("absolute inset-0 flex items-center justify-center", box, cell[state])}
                  initial={{ scale: 0.2, opacity: 0 }}
                  animate={{ scale: [0.2, 1.18, 1], opacity: 1 }}
                  transition={{ duration: 0.22, delay: revealDelay, times: [0, 0.65, 1], ease: "easeOut" }}
                >
                  <DayGlyph state={state} className={icon} />
                </motion.span>
              )}
              {isToday && state !== "today" && (
                <span className={cn("pointer-events-none absolute -inset-[3px] border-2 border-dashed border-white/60", size === "lg" ? "rounded-[15px]" : size === "sm" ? "rounded-[10px]" : "rounded-[12px]")} aria-hidden />
              )}
              {state === "today" && atRisk && !reduced && (
                <motion.span
                  className={cn("pointer-events-none absolute inset-0 border-2 border-brand-orange", box)}
                  animate={{ opacity: [0.9, 0.15, 0.9] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                  aria-hidden
                />
              )}
            </span>
            <span className={cn("font-poppins text-[11px] font-bold uppercase text-white/50", isToday && "text-white")} aria-hidden>{label}</span>
            <span className="sr-only">{tr(`streak.day.${state}`, { day: new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`)) })}</span>
          </li>
        );
      })}
    </ol>
    {legend && <WeekKey states={week.map((d) => d.state)} hasToday={Boolean(today)} />}
    </div>
  );
}

/** The key for the states this week actually shows (only the less obvious ones). */
function WeekKey({ states, hasToday }: { states: StreakDayState[]; hasToday: boolean }) {
  const { t } = useLocale();
  const tr = t as unknown as (key: string) => string;
  const shown = (["win", "freeze", "repair", "missed", "pending"] as const).filter((s) => states.includes(s));
  if (shown.length === 0 && !hasToday) return null;
  return (
    <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1" data-streak-week-key>
      {hasToday && (
        <li className="inline-flex items-center gap-1 text-[11px] text-white/55">
          <span className="size-4 rounded-[5px] border-2 border-dashed border-white/60" aria-hidden />{tr("streak.key.today")}
        </li>
      )}
      {shown.map((s) => (
        <li key={s} className="inline-flex items-center gap-1 text-[11px] text-white/55">
          <span className={cn("flex size-4 items-center justify-center rounded-[5px]", cell[s])}><DayGlyph state={s} className="size-2.5" /></span>
          {tr(`streak.key.${s}`)}
        </li>
      ))}
    </ul>
  );
}

function DayGlyph({ state, className }: { state: StreakDayState; className?: string }) {
  if (state === "win") return <MiniFlame className={className} />;
  if (state === "freeze") return <Snowflake className={className} strokeWidth={2.5} aria-hidden />;
  if (state === "repair") return <Bandage className={className} strokeWidth={2.5} aria-hidden />;
  if (state === "missed") return <Minus className={className} strokeWidth={3} aria-hidden />;
  if (state === "pending") return <span className="size-2 rounded-full bg-white/70" aria-hidden />;
  return null;
}
