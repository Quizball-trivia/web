"use client";

import { Check, ChevronDown, Flame, LifeBuoy, Snowflake } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { useDailyResetCountdown } from "@/features/play/playCards";
import { cn } from "@/lib/utils";
import { MATCHDAY_STEPS, type TodayModel, type TodayVariant } from "./todayModel";
import { RewardChip, StreakFlame, TodayFacts, TodayTrigger, chipLabel, poppins, useTodayText } from "./TodayParts";

/**
 * The Play page's one "Today" element: Matchday, streak, dailies and coins for new games in a single row, the next
 * reward up front, and the details on tap. Three designs for the owner to choose from (`?today=a|b|c`).
 */
export function TodayStrip({ model, variant, onStreak }: {
  model: TodayModel;
  variant: TodayVariant;
  /** Opens the streak sheet (given only where one is mounted); `returnTo` gets focus back when it closes. */
  onStreak?: (returnTo: HTMLElement | null) => void;
}) {
  const countdown = useDailyResetCountdown();
  const View = variant === "a" ? TrackView : variant === "b" ? TicketView : RingView;
  // A: the flame leads the row, so it can be its own button beside the details trigger (never one inside the other).
  const flameOutside = variant === "a" && onStreak != null && model.streak != null;
  return (
    <TodayTrigger
      model={model} variant={variant} countdown={countdown} countdownClassName={DETAILS_COUNTDOWN[variant]} onStreak={onStreak}
      lead={flameOutside ? <StreakLead model={model} onOpen={(el) => onStreak!(el)} /> : undefined}
    >
      <View model={model} countdown={countdown} flameOutside={flameOutside} />
    </TodayTrigger>
  );
}

function StreakLead({ model, onOpen }: { model: TodayModel; onOpen: (el: HTMLElement) => void }) {
  const { t } = useLocale();
  return (
    <button
      type="button" onClick={(e) => onOpen(e.currentTarget)}
      className="flex shrink-0 items-center rounded-l-[12px] py-2.5 pl-3 outline-none transition-colors hover:bg-white/[0.03] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-yellow md:pl-4"
      data-today-streak-open
    >
      <StreakFlame model={model} className="border-r border-white/10 pr-3 md:pr-4" />
      <span className="sr-only">{t("streak.seeStreak" as never)}</span>
    </button>
  );
}

type ViewProps = { model: TodayModel; countdown: string | null; flameOutside?: boolean };

/** The countdown shows once: the details hide theirs from the width where the strip's own `Countdown` appears. */
const DETAILS_COUNTDOWN: Record<TodayVariant, string> = { a: "xl:hidden", b: "md:hidden", c: "md:hidden" };

/** "New dailies in 11:43:02", desktop only (the details carry it below that; see `DETAILS_COUNTDOWN`). */
function Countdown({ countdown, className }: { countdown: string | null; className?: string }) {
  const { t } = useLocale();
  return (
    <span className={cn("hidden shrink-0 whitespace-nowrap font-poppins text-[10px] font-bold uppercase leading-none tracking-wide text-white/40 tabular-nums md:inline", className)} suppressHydrationWarning>
      {t("rewards.today.resetIn", { time: countdown ?? "--:--:--" })}
    </span>
  );
}

function Chevron({ className }: { className?: string }) {
  return <ChevronDown className={cn("size-4 shrink-0 text-white/40 transition-transform group-aria-expanded:rotate-180 group-hover:text-white/70", className)} aria-hidden />;
}

/** 7 short segments: ticked ones green, today's still-open one yellow, tomorrow's (once today is done) dim yellow. */
function MatchdayTrack({ model, className }: { model: TodayModel; className?: string }) {
  const open = model.phase === "open" || model.phase === "guest" ? model.step : null;
  const tomorrow = model.phase === "done" && model.ticked < MATCHDAY_STEPS ? model.ticked + 1 : null;
  return (
    <span className={cn("flex items-center gap-1", className)} aria-hidden data-today-track={model.ticked}>
      {model.steps.map((s) => (
        <span
          key={s.step}
          className={cn(
            "h-1.5 flex-1 rounded-full",
            s.done ? "bg-brand-green-light" : s.step === open ? "bg-brand-yellow" : s.step === tomorrow ? "bg-brand-yellow/35" : "bg-white/12",
          )}
        />
      ))}
      <LifeBuoy className={cn("ml-0.5 size-3.5 shrink-0", model.steps[MATCHDAY_STEPS - 1]?.done ? "text-white/30" : "text-brand-cyan")} />
    </span>
  );
}

/** A: a slim track. Streak · what to do + the reward chip · the 7-step track · today's facts. */
function TrackView({ model, countdown, flameOutside = false }: ViewProps) {
  const { t } = useLocale();
  const { lead, next } = useTodayText(model);
  const hasCalendar = model.steps.length > 0;
  return (
    <span
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 transition-colors md:gap-4 md:px-4",
        flameOutside ? "rounded-r-[12px] group-hover:bg-white/[0.02]" : "rounded-[12px] bg-white/[0.05] group-hover:bg-white/[0.07]",
      )}
      data-today-a
    >
      {model.streak != null && !flameOutside && <StreakFlame model={model} className="border-r border-white/10 pr-3 md:pr-4" />}
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 md:flex-row md:items-center md:gap-4">
        <span className="flex min-w-0 items-center gap-2 md:min-w-[12rem] md:flex-1 lg:flex-initial">
          {model.phase === "done" && <Check className="size-4 shrink-0 text-brand-green-light" aria-hidden />}
          <span className="min-w-0 text-balance font-poppins text-[13px] font-semibold leading-tight text-white md:line-clamp-2 md:text-sm">
            {lead}
            {/* The dot stays at the end of the line it follows, never opening the next one. */}
            {next && <span className="text-white/50">{"\u00A0· "}{next}</span>}
            {model.phase === "guest" && <span className="text-brand-yellow">{"\u00A0· "}{t("rewards.today.guestKeep")}</span>}
          </span>
          {/* Phone, done: the short "Matchday 3 done" leaves room for the chip; the track gets the next line to itself. */}
          {hasCalendar && model.phase === "done" && <RewardChip reward={model.reward} label={chipLabel(t, model)} tone="muted" className="ml-auto md:hidden" />}
        </span>
        {hasCalendar && (
          <span className="flex items-center gap-3 md:contents">
            <RewardChip reward={model.reward} label={chipLabel(t, model)} tone={model.phase === "done" ? "muted" : "yellow"} className={cn("order-last md:order-none", model.phase === "done" && "hidden md:inline-flex")} />
            <MatchdayTrack model={model} className="min-w-0 flex-1 md:hidden xl:flex xl:w-44 xl:flex-none" />
          </span>
        )}
        <TodayFacts model={model} className="md:ml-auto md:min-w-min md:justify-end" />
      </span>
      <Countdown countdown={countdown} className="md:hidden xl:inline" />
      <Chevron />
    </span>
  );
}

/** B: a matchday ticket. Left stub = the Matchday number, middle = the fixture, right stub = what it pays. */
function TicketView({ model, countdown }: ViewProps) {
  const { t } = useLocale();
  const { lead, next } = useTodayText(model);
  const done = model.phase === "done";
  const perforation = <span className="w-0 border-l border-dashed border-white/20" aria-hidden />;
  const hasCalendar = model.steps.length > 0;
  // Done: the stub already says "✓ 3", so the title names what tomorrow brings.
  const title = model.phase === "open" || model.phase === "guest"
    ? t("rewards.today.anyGame")
    : done ? next ?? t("rewards.today.tomorrowStep", { step: model.tomorrow?.kind === "step" ? model.tomorrow.step : 1 }) : lead;
  return (
    <span className="relative flex items-stretch overflow-hidden rounded-[12px] bg-white/[0.05] transition-colors group-hover:bg-white/[0.07]" data-today-b>
      {hasCalendar && (
        <span className={cn("flex w-[68px] shrink-0 flex-col items-center justify-center py-2 md:w-[84px]", done ? "bg-brand-green text-white" : "bg-brand-yellow text-black")}>
          <span className="font-poppins text-[8px] font-bold uppercase tracking-wider opacity-80 md:text-[9px]">{t("rewards.today.matchday")}</span>
          <span className="flex items-center gap-0.5 text-[26px] leading-none tabular-nums md:text-[30px]" style={poppins}>
            {done && <Check className="size-5" strokeWidth={3} aria-hidden />}{model.step}
          </span>
          <span className="font-poppins text-[9px] font-bold opacity-80 tabular-nums">/{MATCHDAY_STEPS}</span>
        </span>
      )}
      {hasCalendar && perforation}
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-3 py-2 md:px-4">
        <span className="flex min-w-0 items-center gap-2 font-poppins text-[9px] font-bold uppercase tracking-wider text-white/45 md:text-[10px]">
          <span className="truncate">{model.phase === "guest" ? <span className="text-brand-yellow">{t("rewards.today.guestKeep")}</span> : done ? t("rewards.today.fullTime") : t("rewards.today.fixture")}</span>
          {model.streak != null && <StreakFlame model={model} className="ml-auto scale-90 md:ml-1" />}
        </span>
        <span className="line-clamp-2 text-balance text-[14px] uppercase leading-tight text-white md:truncate md:text-base" style={poppins}>{title}</span>
        <span className="flex min-w-0 items-center gap-3">
          {hasCalendar && <MatchdayTrack model={model} className="hidden w-32 shrink-0 md:flex" />}
          <TodayFacts model={model} />
          <Countdown countdown={countdown} className="ml-auto" />
        </span>
      </span>
      {hasCalendar && perforation}
      {hasCalendar && (
        <span className="flex w-[84px] shrink-0 flex-col items-center justify-center gap-1 bg-white/[0.04] px-1 py-2 md:w-[120px]">
          <span className="font-poppins text-[8px] font-bold uppercase tracking-wider text-white/50 md:text-[9px]">{done ? t("rewards.today.tomorrow") : t("rewards.today.pays")}</span>
          <RewardChip reward={model.reward} size="lg" tone={done ? "muted" : "yellow"} className="max-w-full flex-wrap justify-center gap-y-0.5 bg-transparent px-0 py-0" />
        </span>
      )}
    </span>
  );
}

const RING_R = 21;
const RING_C = 2 * Math.PI * RING_R;
const GAP = 3;

/** C: a ring of the 7 Matchday steps around today's Matchday number, then one sentence: streak · what to do · reward. */
function RingView({ model, countdown }: ViewProps) {
  const { t } = useLocale();
  const { lead, next } = useTodayText(model);
  const open = model.phase === "open" || model.phase === "guest" ? model.step : null;
  const seg = RING_C / MATCHDAY_STEPS;
  const days = model.streak ?? 0;
  const streakText = model.streak == null ? null : days > 0 ? t("rewards.streak", { count: days }) : t("rewards.today.noStreak");
  const hasCalendar = model.steps.length > 0;
  return (
    <span className="flex items-center gap-3 rounded-[12px] bg-white/[0.05] px-3 py-2.5 transition-colors group-hover:bg-white/[0.07] md:gap-4 md:px-4" data-today-c>
      {hasCalendar && (
        <span className="relative size-[52px] shrink-0" aria-hidden>
          <svg viewBox="0 0 52 52" className="size-full -rotate-90">
            {model.steps.map((s, i) => (
              <circle
                key={s.step}
                cx="26" cy="26" r={RING_R} fill="none" strokeWidth={s.step === open ? 5 : 4} strokeLinecap="butt"
                strokeDasharray={`${seg - GAP} ${RING_C - seg + GAP}`}
                strokeDashoffset={-i * seg}
                className={s.done ? "stroke-brand-green-light" : s.step === open ? "stroke-brand-yellow" : s.helplines > 0 ? "stroke-brand-cyan/40" : "stroke-white/12"}
              />
            ))}
          </svg>
          <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
            <span className={cn("text-[17px] tabular-nums", model.phase === "done" ? "text-brand-green-light" : "text-white")} style={poppins}>{model.step}</span>
            <span className="mt-0.5 font-poppins text-[8px] font-bold text-white/45 tabular-nums">/{MATCHDAY_STEPS}</span>
          </span>
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-center md:gap-4">
        <span className="min-w-0 text-balance text-[13px] leading-snug text-white/75 md:line-clamp-2 md:flex-1 md:text-sm">
          {streakText && (
            <b className="whitespace-nowrap font-poppins font-bold text-white" data-today-streak={days}>
              <Flame className={cn("mr-1 inline size-4 align-[-3px]", days > 0 ? "fill-brand-orange text-brand-orange" : "text-white/35")} aria-hidden />
              {streakText}
            </b>
          )}
          {model.freezes && model.freezes.count > 0 && (
            <span className="ml-1.5 whitespace-nowrap font-poppins font-bold text-brand-cyan" data-today-freezes={model.freezes.count} title={t("rewards.freezes", { count: model.freezes.count, max: model.freezes.max })}>
              <Snowflake className="mr-0.5 inline size-3.5 align-[-2px]" aria-hidden />{model.freezes.count}
              <span className="sr-only">{t("rewards.freezes", { count: model.freezes.count, max: model.freezes.max })}</span>
            </span>
          )}
          {streakText && " · "}
          <span className={cn(model.phase === "done" ? "text-white/75" : "text-white")}>{lead}</span>
          {next && <span className="text-white/50"> · {next}</span>}
          {hasCalendar && <RewardChip reward={model.reward} label={chipLabel(t, model)} tone={model.phase === "done" ? "muted" : "yellow"} className="ml-1.5 align-[-2px]" />}
          {model.phase === "guest" && <span className="text-brand-yellow"> · {t("rewards.today.guestKeep")}</span>}
        </span>
        <span className="flex items-center gap-3 md:shrink-0">
          <TodayFacts model={model} />
          <Countdown countdown={countdown} className="ml-auto" />
        </span>
      </span>
      <Chevron />
    </span>
  );
}
