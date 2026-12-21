"use client";

import { Bandage, Check, Snowflake } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import type { StreakDayState } from "@/features/rewards/rewards.api";

/** Days that keep the streak going: joined by the track. */
const KEPT: ReadonlySet<StreakDayState> = new Set(["win", "freeze", "repair"]);

const dot: Record<StreakDayState, string> = {
  win: "bg-brand-yellow text-[#0E1B3D]",
  freeze: "bg-white text-brand-blue",
  repair: "bg-brand-green-light text-[#0E1B3D]",
  missed: "bg-white/15",
  today: "bg-white/15",
  pending: "bg-white/20",
  future: "bg-white/15",
  before: "bg-white/15",
};

/**
 * The streak window's week (owner 12-04, Duolingo-style): the weekday over a round marker, kept days filled and joined by
 * a track, today ringed in yellow. Monday to Sunday, as the backend sends it.
 */
export function WeekTrack({ week, today: todayDay, onBlue = true }: { week: Array<{ day: string; state: StreakDayState }>; today: string | null; onBlue?: boolean }) {
  const { t, locale } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const short = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
  const today = todayDay ?? week.find((d) => d.state === "today")?.day ?? null;
  return (
    <ol className="grid grid-cols-7" data-streak-week>
      {week.map(({ day, state }, i) => {
        const date = new Date(`${day}T00:00:00Z`);
        const isToday = day === today;
        const joinNext = KEPT.has(state) && KEPT.has(week[i + 1]?.state ?? "future");
        const tone = state === "freeze" || week[i + 1]?.state === "freeze" ? "bg-white/45" : state === "repair" || week[i + 1]?.state === "repair" ? "bg-brand-green-light/35" : "bg-brand-yellow/35";
        return (
          <li key={day} className="relative flex flex-col items-center gap-2" data-day={day} data-state={state}>
            <span className={cn("font-poppins text-[11px] font-bold uppercase", isToday ? "text-brand-yellow" : "text-white/70")} aria-hidden>
              {short.format(date).replace(/\.$/, "").slice(0, 3)}
            </span>
            <span className="relative flex w-full justify-center">
              {joinNext && <span className={cn("absolute left-1/2 top-1/2 h-2.5 w-full -translate-y-1/2", tone)} aria-hidden />}
              <span
                className={cn(
                  "relative grid size-9 place-items-center rounded-full sm:size-10",
                  dot[state],
                  isToday && !KEPT.has(state) && "ring-2 ring-inset ring-brand-yellow",
                  isToday && KEPT.has(state) && (onBlue ? "ring-2 ring-white/80 ring-offset-2 ring-offset-[#2d58ff]" : "ring-2 ring-inset ring-white/80"),
                )}
                aria-current={isToday ? "date" : undefined}
              >
                <Glyph state={state} />
              </span>
            </span>
            <span className="sr-only">{tr(`streak.day.${state}`, { day: long.format(date) })}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Glyph({ state }: { state: StreakDayState }) {
  if (state === "win") return <Check className="size-4" strokeWidth={3.5} aria-hidden />;
  if (state === "freeze") return <Snowflake className="size-4" strokeWidth={3} aria-hidden />;
  if (state === "repair") return <Bandage className="size-4" strokeWidth={3} aria-hidden />;
  if (state === "missed") return <span className="h-0.5 w-3 rounded-full bg-white/55" aria-hidden />;
  if (state === "pending") return <span className="size-1.5 rounded-full bg-white/70" aria-hidden />;
  return null;
}
