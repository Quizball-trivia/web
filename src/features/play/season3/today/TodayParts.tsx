"use client";

import { useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronRight, LifeBuoy, Snowflake } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SignInLink } from "@/features/marketing/public/PublicLinks";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { MATCHDAY_STEPS, NEW_GAME_COINS, type Reward, type TodayModel } from "./todayModel";
import { StreakFlame as FlameBall, type FlameMood } from "@/features/streaks/StreakFlame";

/** The flame-ball's mood in the strip: lit once today is won, dimmed while today still needs a win, out at 0. */
export function stripMood(model: TodayModel): FlameMood {
  if (!model.streak) return "out";
  if (model.streakToday === "won") return "lit";
  return model.streakToday === "open" ? "dim" : "lit";
}

export const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;

/** The reward up for grabs: coins, plus the helpline Matchday 7 (and some streak bonuses) add. */
export function RewardChip({ reward, label, size = "md", tone = "yellow", className }: { reward: Reward; label?: string | null; size?: "md" | "lg"; tone?: "yellow" | "muted"; className?: string }) {
  const { t } = useLocale();
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full font-poppins font-bold tabular-nums",
        size === "lg" ? "px-2.5 py-1 text-base" : "px-2 py-0.5 text-[12px] md:text-[13px]",
        tone === "yellow" ? "bg-brand-yellow/15 text-brand-yellow" : "bg-white/[0.07] text-white/75",
        className,
      )}
      data-today-reward={reward.coins}
    >
      {label && <span className="mr-0.5 text-[9px] uppercase tracking-wide opacity-70 md:text-[10px]">{label}</span>}
      <CoinIcon size={size === "lg" ? 18 : 14} />+{reward.coins}
      {reward.helplines > 0 && (
        <span className="ml-0.5 inline-flex items-center gap-0.5 text-brand-cyan" title={t("rewards.helplines", { count: reward.helplines })}>
          <LifeBuoy className={size === "lg" ? "size-4" : "size-3.5"} aria-hidden />+{reward.helplines}
          <span className="sr-only">{t("rewards.helplines", { count: reward.helplines })}</span>
        </span>
      )}
    </span>
  );
}

/** Flame + days, and the freezes held (a snowflake per freeze). */
export function StreakFlame({ model, className }: { model: TodayModel; className?: string }) {
  const { t } = useLocale();
  if (model.streak == null) return null;
  const days = model.streak;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5", className)} data-today-streak={days}>
      <FlameBall mood={stripMood(model)} size={20} play={false} />
      <span className="text-lg leading-none text-white tabular-nums" style={poppins} aria-hidden>{days}</span>
      <span className="sr-only">{days > 0 ? t("rewards.streak", { count: days }) : t("rewards.today.noStreak")}</span>
      {model.freezes && model.freezes.count > 0 && (
        <span className="hidden items-center gap-0.5 font-poppins text-[12px] font-bold text-brand-cyan tabular-nums md:inline-flex" title={t("rewards.freezes", { count: model.freezes.count, max: model.freezes.max })} data-today-freezes={model.freezes.count}>
          <Snowflake className="size-3.5" aria-hidden />{model.freezes.count}
          <span className="sr-only">{t("rewards.freezes", { count: model.freezes.count, max: model.freezes.max })}</span>
        </span>
      )}
    </span>
  );
}

/** The headline: what to do for the reward (open / guest), or what was done today and what comes tomorrow. */
/** "Matchday 1" never splits at a line end (a lone "1" opening the next line on phones). */
const glueNumber = (text: string) => text.replace(/ (\d)/, "\u00A0$1");

export function useTodayText(model: TodayModel): { lead: string; next: string | null } {
  const { t } = useLocale();
  if (model.phase === "open" || model.phase === "guest") return { lead: glueNumber(t("rewards.today.open", { step: model.step })), next: null };
  if (model.phase === "done") {
    // A streak bonus tomorrow is named; a calendar step speaks through the track. The chip says "Tomorrow" either way.
    const next = model.tomorrow?.kind === "streak" ? t("rewards.today.streakBonus", { days: model.tomorrow.days }) : null;
    return { lead: glueNumber(t("rewards.today.done", { step: model.step })), next };
  }
  return { lead: t("rewards.today.title"), next: null };
}

type T = ReturnType<typeof useLocale>["t"];
/** "Tomorrow" on the reward chip once today's Matchday is done (the reward shown is tomorrow's). */
export function chipLabel(t: T, model: TodayModel): string | null {
  return model.phase === "done" ? t("rewards.today.tomorrow") : null;
}
export function dailiesText(t: T, model: TodayModel): string {
  if (model.phase === "guest") return t("rewards.today.dailiesGuest", { total: model.dailies.total });
  return t("rewards.today.dailies", { done: model.dailies.done, total: model.dailies.total });
}

/** Dailies x/y and new games x/6, as small uppercase facts. */
export function TodayFacts({ model, className }: { model: TodayModel; className?: string }) {
  const { t } = useLocale();
  return (
    <span className={cn("inline-flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/50 md:text-[11px]", className)}>
      <span className={cn("inline-flex items-center gap-1 whitespace-nowrap", model.dailies.allDone && "text-brand-green-light")} data-today-dailies={`${model.dailies.done}/${model.dailies.total}`}>
        {model.dailies.allDone && <Check className="size-3" aria-hidden />}{dailiesText(t, model)}
      </span>
      {model.games && (
        <span className={cn("inline-flex items-center gap-1 whitespace-nowrap", model.games.allPaid && "text-brand-green-light")} data-today-games={`${model.games.paid}/${model.games.cap}`}>
          {model.games.allPaid && <Check className="size-3" aria-hidden />}{t("rewards.today.newGames", { count: model.games.paid, cap: model.games.cap })}
        </span>
      )}
    </span>
  );
}

/**
 * The whole element is one button; tapping it opens the details (one row per reward, "How it works" folded).
 * `lead`: a sibling control in front of it, on the same card (the streak flame, which opens the streak sheet).
 */
export function TodayTrigger({ model, variant, countdown, countdownClassName, className, lead, onStreak, children }: {
  model: TodayModel;
  variant: string;
  countdown: string | null;
  /** Hides the details' countdown at the widths where the strip already shows it. */
  countdownClassName?: string;
  className?: string;
  lead?: ReactNode;
  onStreak?: (returnTo: HTMLElement | null) => void;
  children: ReactNode;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const toSheet = useRef(false);
  const trigger = (
    <PopoverTrigger asChild>
      <button
        ref={triggerRef}
        type="button"
        data-today-open
        data-today-variant={variant}
        data-today-phase={model.phase}
        data-today-step={model.step}
        className={cn("group text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow", lead ? "min-w-0 flex-1 rounded-r-[12px]" : "block w-full", className)}
      >
        {children}
        <span className="sr-only">{t("rewards.today.seeDetails")}</span>
      </button>
    </PopoverTrigger>
  );
  const openStreak = () => {
    toSheet.current = true;
    setOpen(false);
    onStreak?.(triggerRef.current);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      {lead ? <div className="flex items-stretch rounded-[12px] bg-white/[0.05]">{lead}{trigger}</div> : trigger}
      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={16}
        // Closing towards the streak sheet: the sheet takes focus, so the popover must not hand it back to the strip.
        onCloseAutoFocus={(event) => { if (toSheet.current) { toSheet.current = false; event.preventDefault(); } }}
        className="z-50 max-h-[min(80vh,var(--radix-popover-content-available-height))] w-[min(400px,calc(100vw-32px))] overflow-y-auto rounded-[16px] border-white/10 bg-surface-play-card p-0 text-white shadow-2xl"
      >
        <TodayDetails model={model} countdown={countdown} countdownClassName={countdownClassName} onStreak={onStreak ? openStreak : undefined} />
      </PopoverContent>
    </Popover>
  );
}

function Row({ name, children, right }: { name: string; children: ReactNode; right?: ReactNode }) {
  return (
    <li className="flex min-h-11 items-center gap-3 border-t border-white/[0.06] px-4 py-2 first:border-t-0" data-today-row={name}>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 font-poppins text-[13px] font-semibold text-white">{children}</span>
      {right}
    </li>
  );
}

/** 7 small dots: ticked green, today's open one yellow, the rest dim; a helpline mark for Matchday 7. */
function MatchdayDots({ model }: { model: TodayModel }) {
  const open = model.phase === "open" || model.phase === "guest" ? model.step : null;
  return (
    <span className="inline-flex items-center gap-[3px]" aria-hidden>
      {model.steps.map((s) => (
        <span key={s.step} data-step={s.step} data-done={s.done || undefined}
          className={cn("size-1.5 rounded-full", s.done ? "bg-brand-green-light" : s.step === open ? "bg-brand-yellow" : "bg-white/15", s.today && "ring-2 ring-brand-green-light/40")} />
      ))}
      <LifeBuoy className={cn("ml-0.5 size-3", model.steps[MATCHDAY_STEPS - 1]?.done ? "text-white/30" : "text-brand-cyan")} />
    </span>
  );
}

function Count({ children }: { children: ReactNode }) {
  return <span className="text-white/50 tabular-nums">{children}</span>;
}

/** The details: one row per reward (progress + the single next reward), the reasons folded under "How it works". */
export function TodayDetails({ model, countdown, countdownClassName, onStreak }: { model: TodayModel; countdown: string | null; countdownClassName?: string; onStreak?: () => void }) {
  const { t } = useLocale();
  const guest = model.phase === "guest";
  const how = [
    model.steps.length > 0 && t("rewards.today.calendarHow"),
    model.streak != null && t("rewards.today.streakHow"),
    model.freezes && t("rewards.freezesHint"),
    model.games && t("rewards.today.gamesHow", { coins: NEW_GAME_COINS, cap: model.games.cap }),
  ].filter((line): line is string => Boolean(line));
  return (
    <div data-today-details>
      <div className="flex items-baseline justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
        <h2 className="text-base uppercase text-white" style={poppins}>{t("rewards.today.detailsTitle")}</h2>
        <span className={cn("font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45 tabular-nums", countdownClassName)} data-today-countdown suppressHydrationWarning>
          {t("rewards.today.resetIn", { time: countdown ?? "--:--:--" })}
        </span>
      </div>

      <ul>
        {model.steps.length > 0 && (
          <Row name="matchday" right={<RewardChip reward={model.reward} label={model.phase === "done" ? t("rewards.today.tomorrow") : t("rewards.today.title")} tone={model.phase === "done" ? "muted" : "yellow"} />}>
            <span className="whitespace-nowrap">{t("rewards.today.matchday")} <Count>{model.ticked}/{MATCHDAY_STEPS}</Count></span>
            <MatchdayDots model={model} />
          </Row>
        )}

        {model.streak != null && (
          <Row name="streak" right={model.nextBonus && <RewardChip reward={model.nextBonus} label={t("rewards.today.nextBonus", { days: model.nextBonus.days })} tone="muted" />}>
            {onStreak ? (
              <button
                type="button" onClick={onStreak}
                className="-mx-1.5 inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-[8px] px-1.5 outline-none hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-brand-yellow"
                data-today-streak-open
              >
                <FlameBall mood={stripMood(model)} size={16} play={false} />
                {model.streak > 0 ? t("rewards.streak", { count: model.streak }) : t("rewards.today.noStreak")}
                <ChevronRight className="size-3.5 text-white/45" aria-hidden />
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <FlameBall mood={stripMood(model)} size={16} play={false} />
                {model.streak > 0 ? t("rewards.streak", { count: model.streak }) : t("rewards.today.noStreak")}
              </span>
            )}
            {model.streakToday && model.streak != null && (
              <span className={cn("whitespace-nowrap text-[11px] font-bold uppercase tracking-wide", model.streakToday === "won" ? "text-brand-green-light" : "text-brand-orange")} data-today-streak-state={model.streakToday}>
                {model.streakToday === "won" ? t("streak.wonToday" as never) : t((model.streakRule === "play" ? "streak.needPlay" : "streak.needWin") as never)}
              </span>
            )}
            {model.freezes && (
              <span className="inline-flex items-center gap-0.5 whitespace-nowrap text-[12px] font-bold text-brand-cyan tabular-nums" title={t("rewards.freezes", { count: model.freezes.count, max: model.freezes.max })} data-today-freezes={model.freezes.count}>
                <Snowflake className="size-3.5" aria-hidden />
                <span aria-hidden>{model.freezes.count}/{model.freezes.max}</span>
                <span className="sr-only">{t("rewards.freezes", { count: model.freezes.count, max: model.freezes.max })}</span>
              </span>
            )}
          </Row>
        )}

        {model.games && (
          <Row
            name="games"
            right={model.games.allPaid
              ? <Check className="size-4 shrink-0 text-brand-green-light" aria-hidden />
              : <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-poppins text-[12px] font-semibold text-white/60"><CoinIcon size={14} /><b className="font-bold text-brand-yellow">+{NEW_GAME_COINS}</b>{t("rewards.today.perNewGame")}</span>}
          >
            <span className={cn("whitespace-nowrap", model.games.allPaid && "text-brand-green-light")}>{t("rewards.today.newGames", { count: model.games.paid, cap: model.games.cap })}</span>
          </Row>
        )}

        {!guest && (
          <Row name="dailies" right={model.dailies.allDone && <Check className="size-4 shrink-0 text-brand-green-light" aria-hidden />}>
            <span className={cn("whitespace-nowrap", model.dailies.allDone && "text-brand-green-light")}>{t("rewards.today.dailies", { done: model.dailies.done, total: model.dailies.total })}</span>
          </Row>
        )}
      </ul>

      {guest && (
        <div className="border-t border-white/[0.06] px-4 py-3">
          <SignInLink placement="play_today" className="block w-full rounded-full bg-brand-green py-2.5 text-center font-poppins text-sm font-bold uppercase tracking-wide text-white hover:bg-brand-green-deep">
            {t("rewards.guestTraySignUp")}
          </SignInLink>
          <p className="mt-2 text-center text-[12px] text-white/55">{t("rewards.today.guestKeep")}</p>
        </div>
      )}

      {how.length > 0 && (
        <details className="group/how border-t border-white/[0.06]" data-today-how>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55 outline-none hover:text-white/80 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-yellow [&::-webkit-details-marker]:hidden">
            {t("rewards.today.howItWorks")}
            <ChevronDown className="size-4 shrink-0 transition-transform group-open/how:rotate-180" aria-hidden />
          </summary>
          <ul className="space-y-1.5 px-4 pb-3 text-[12px] leading-snug text-white/60">
            {how.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
