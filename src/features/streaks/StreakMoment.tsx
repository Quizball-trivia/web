"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, useIsPresent, useReducedMotion } from "motion/react";
import { Snowflake, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import type { StreakDayState, StreakPay } from "@/features/rewards/rewards.api";
import { ScoreboardNumber } from "./ScoreboardNumber";
import { StreakFire } from "./StreakFire";
import { StreakFlame, type FlameMood } from "./StreakFlame";
import { StreakWeek } from "./StreakWeek";
import { timeLeft } from "./streakTime";
import { OPEN_DIALOG, useShowingMoment } from "@/stores/moment.store";

export type StreakMomentKind = "extended" | "milestone" | "saved" | "warning" | "lost";

export interface StreakMomentData {
  kind: StreakMomentKind;
  /** The streak now (extended / milestone: after the win; lost: the streak that ended). */
  days: number;
  rule: "win" | "play" | "sky_shot";
  week: Array<{ day: string; state: StreakDayState }>;
  /** The day whose box fills in (today's win, the frozen day). */
  revealDay?: string | null;
  freezes: number;
  freezesMax: number;
  /** What a freeze costs (saved / warning offer one when none is left). */
  freezeCoins?: number;
  /** milestone: what it paid. */
  reward?: { coins: number; freeze: boolean } | null;
  /**
   * extended / milestone: what this streak day paid and where the pay goes next. With it the moment takes its time:
   * the fire catches, the count ticks up, today's box fills, then the coins and the ladder.
   */
  pay?: (StreakPay & { coins: number }) | null;
  /** saved: how many freezes this gap used. */
  savedCount?: number;
  /** warning: when today ends. lost: until when a repair is open. */
  until?: string | null;
  lost?: { canRepair: boolean; pending: boolean; repairCoins: number } | null;
}

type Tr = (key: string, params?: Record<string, string | number>) => string;

/** When each part lands (s). Extended: ignite → roll → today's box → words → actions, all inside 0.8 s. */
const T = {
  extended: { roll: 0.15, reveal: 0.25, title: 0.35, actions: 0.6 },
  milestone: { roll: 0.2, gold: 0.55, ring: 0.5, reveal: 0.5, title: 0.85, actions: 1.05 },
  saved: { roll: 0, reveal: 0.45, title: 0.45, actions: 0.7 },
  warning: { roll: 0, reveal: 0.15, title: 0, actions: 0.2 },
  lost: { roll: 0, out: 0.15, reveal: 0.3, title: 0.35, actions: 0.6 },
} as const;
/**
 * The same two moments when they show the day's coins (straight after Longshot, before its result): yesterday's count
 * under a low fire, the fire catches, the count ticks up, today's box fills, the words, then the coins counting in and
 * the ladder. Slow enough to be watched; a tap still jumps to the end.
 */
const T_PAY = {
  extended: { ignite: 0.55, roll: 0.75, reveal: 1.15, title: 1.4, pay: 1.8, actions: 2.75 },
  milestone: { ignite: 0.55, roll: 0.75, gold: 1.25, ring: 1.2, reveal: 1.2, title: 1.55, pay: 1.95, actions: 2.9 },
} as const;
const COUNT_S = 0.65;

const RING_C = 2 * Math.PI * 88;

const BURST = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + (i % 2 ? 0.15 : -0.1);
  const dist = 100 + (i % 4) * 26;
  return {
    x: Math.cos(angle) * dist, y: Math.sin(angle) * dist - 16, r: (i * 47) % 360,
    shape: i % 3, tone: ["bg-brand-yellow", "bg-brand-orange", "bg-brand-gold", "bg-brand-cyan", "bg-brand-green-light"][i % 5],
  };
});

/** One clock for a moment: true once `s` seconds have passed (all at once when skipped or under reduced motion). */
function useClock(instant: boolean) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (instant) return;
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      const s = (performance.now() - start) / 1000;
      setElapsed(s);
      if (s < 4) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [instant]);
  return (s: number) => instant || elapsed >= s;
}

type StreakMomentProps = {
  data: StreakMomentData;
  /** `scene`: shown over a game's own stage (Longshot's sky stays visible behind it), not over a page. */
  over?: "page" | "scene";
  onClose: () => void;
  onRepair?: () => void;
  onPlay?: () => void;
  /** saved / warning with no freeze left: offer one (the caller closes the moment and opens the purchase). */
  onBuyFreeze?: () => void;
  repairing?: boolean;
};

/** How long each animation stays before it closes by itself (ms): the burst of a milestone needs the longest. */
const AUTO_CLOSE_MS: Partial<Record<StreakMomentKind, number>> = { extended: 2200, milestone: 3000, saved: 2400 };
const AUTO_CLOSE_REDUCED_MS = 1600;

/**
 * Extended, milestone and saved play as an animation only (owner 12-21, "like Duolingo, and that's it"): the flame,
 * the number rolling up and the week filling in, then it closes by itself. No buttons, words or coins; a tap or Esc
 * ends it sooner. Warning and lost keep the full moment (the streak lab only).
 */
export function StreakMoment(props: StreakMomentProps) {
  // Longshot's own moment with the day's coins (web#1023) keeps its full form until the owner decides on it.
  const animated = props.data.kind in AUTO_CLOSE_MS && !props.data.pay;
  return animated ? <StreakAnimation data={props.data} onClose={props.onClose} over={props.over} /> : <StreakMomentFull {...props} />;
}

function StreakAnimation({ data, onClose, over = "page" }: { data: StreakMomentData; onClose: () => void; over?: "page" | "scene" }) {
  const onTop = useShowingMoment("moment");
  const { t } = useLocale();
  const tr = t as unknown as Tr;
  const reduced = useReducedMotion() ?? false;
  const closeRef = useRef(onClose);
  const closed = useRef(false);
  // Leaving (its exit fade, or the tab hidden): the timer must not count it as seen.
  const present = useIsPresent();
  const presentRef = useRef(present);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => { presentRef.current = present; }, [present]);
  const close = useCallback(() => {
    if (closed.current || !presentRef.current) return;
    closed.current = true;
    closeRef.current();
  }, []);

  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Focus sits on the animation while it covers the page, so no hidden button under it can be pressed.
    const opener = document.activeElement as HTMLElement | null;
    const root = rootRef.current;
    root?.focus({ preventScroll: true });
    // A dialog that opened over it and closed again may drop focus on the page: take it back while nothing else is up.
    const onFocusIn = (event: FocusEvent) => {
      if (!root || root.contains(event.target as Node) || otherDialogOpen(root)) return;
      root.focus({ preventScroll: true });
    };
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      const now = document.activeElement;
      if (!now || now === document.body || root?.contains(now)) opener?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (!present) return;
    // Covered by a dialog that opened meanwhile (a letter, a ceremony): it ends only once it can be seen again.
    const end = () => {
      if (coveredByOther(rootRef.current)) timer = window.setTimeout(end, 500);
      else close();
    };
    let timer = window.setTimeout(end, reduced ? AUTO_CLOSE_REDUCED_MS : AUTO_CLOSE_MS[data.kind]);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || !onTop()) return;
      // A dialog opened over the animation (not a moment layer) owns its Escape.
      if (coveredByOther(rootRef.current)) return;
      close();
    };
    window.addEventListener("keydown", onKey);
    return () => { window.clearTimeout(timer); window.removeEventListener("keydown", onKey); };
  }, [close, onTop, reduced, data.kind, present]);

  const glow = { extended: "bg-brand-orange/25", milestone: "bg-brand-gold/15", saved: "bg-brand-cyan/25" }[data.kind as "extended" | "milestone" | "saved"];

  if (typeof document === "undefined") return null;
  return createPortal(
    <motion.div
      ref={rootRef}
      tabIndex={-1}
      className={cn("fixed inset-0 z-[95] flex flex-col text-white outline-none", over === "scene" ? "bg-skyshot-night/85 backdrop-blur-md" : "bg-surface-page")}
      role="dialog" aria-modal="true" aria-label={streakTitle(data, tr)}
      onKeyDown={(event) => {
        if (event.key === "Tab") event.preventDefault();
        else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); close(); }
      }}
      initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduced ? undefined : { opacity: 0 }} transition={{ duration: 0.18 }}
      onClick={close}
      data-streak-moment={data.kind}
      data-streak-animation
    >
      <div className={cn("pointer-events-none absolute left-1/2 top-[38%] size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px]", glow)} aria-hidden />
      <div className="relative mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
        <Stage data={data} instant={reduced} tr={tr} bare />
      </div>
    </motion.div>,
    document.body,
  );
}

/** What the animation says to a screen reader (it shows no words of its own). */
function streakTitle(data: StreakMomentData, tr: Tr): string {
  const title = data.kind === "saved" ? tr("streak.savedTitle")
    : data.kind === "milestone" ? (data.days === 7 ? tr("streak.milestoneTitle7") : data.days === 30 ? tr("streak.milestoneTitle30") : tr("streak.milestoneTitle", { days: data.days }))
    : tr("streak.extendedTitle");
  return `${title} · ${data.days} ${tr("streak.dayStreak")}`;
}

/** Another dialog is up and actually over the animation (one that opened under it must not hold it open). */
const coveredByOther = (root: HTMLElement | null) => {
  if (!root || !otherDialogOpen(root)) return false;
  const top = document.elementFromPoint?.(window.innerWidth / 2, window.innerHeight / 2);
  return !top || !root.contains(top);
};

const otherDialogOpen = (root: HTMLElement | null) =>
  [...document.querySelectorAll(OPEN_DIALOG)].some((el) => el !== root && !root?.contains(el));

/**
 * The full moment with its words and actions: warning and lost (the streak lab), and Longshot's streak with the day's
 * coins. Skip / Esc close at once; a tap anywhere jumps to the end; reduced motion shows the end with no motion.
 */
function StreakMomentFull({ data, onClose, onRepair, onPlay, onBuyFreeze, repairing = false, over = "page" }: StreakMomentProps) {
  const onTop = useShowingMoment("moment");
  const { t } = useLocale();
  const tr = t as unknown as Tr;
  const reduced = useReducedMotion() ?? false;
  const [skipped, setSkipped] = useState(false);
  const instant = reduced || skipped;
  const skipRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const root = rootRef.current;
    skipRef.current?.focus({ preventScroll: true });
    return () => {
      // Unmounts after its exit fade: by then a sheet opened from here may hold focus, which must stay there.
      const now = document.activeElement;
      if (!now || now === document.body || root?.contains(now)) opener?.focus?.();
    };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    // Another layer opened over this one (focus may still be here): the keys are its.
    if (!onTop()) return;
    if (event.key === "Escape") { event.stopPropagation(); onClose(); return; }
    if (event.key !== "Tab") return;
    const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled])"));
    if (focusable.length === 0) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  const glow = {
    extended: "bg-brand-orange/25", milestone: "bg-brand-gold/15", saved: "bg-brand-cyan/25",
    warning: data.freezes > 0 ? "bg-brand-cyan/15" : "bg-brand-orange/20", lost: "bg-brand-slate/25",
  }[data.kind];

  if (typeof document === "undefined") return null;
  // On the body: a page's own stacking context (the Play page) must never put the app's bottom bar above the moment.
  return createPortal(
    <motion.div
      ref={rootRef}
      className={cn("fixed inset-0 z-[95] flex flex-col text-white", over === "scene" ? "bg-skyshot-night/85 backdrop-blur-md" : "bg-surface-page")}
      role="dialog" aria-modal="true" aria-labelledby="streak-moment-title"
      initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduced ? undefined : { opacity: 0 }} transition={{ duration: 0.18 }}
      onKeyDown={onKeyDown}
      onClick={() => setSkipped(true)}
      data-streak-moment={data.kind} data-streak-pay={data.pay ? data.pay.coins : undefined}
    >
      <div className={cn("pointer-events-none absolute left-1/2 top-[34%] size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px]", glow)} aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[repeating-linear-gradient(90deg,transparent_0_46px,hsl(var(--brand-green)/0.045)_46px_92px)] [mask-image:linear-gradient(to_top,black,transparent)]" aria-hidden />

      <header className="relative flex items-center justify-between pl-4 pr-1.5 pt-[calc(0.5rem+env(safe-area-inset-top))] md:pl-8 md:pr-5">
        <span className="font-poppins text-[11px] font-bold uppercase tracking-[0.2em] text-brand-yellow">{tr("streak.skyTitle")}</span>
        <button
          ref={skipRef} type="button" onClick={(e) => { e.stopPropagation(); onClose(); }}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full px-3 font-poppins text-[12px] font-bold uppercase tracking-wide text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          data-streak-skip
        >
          {tr("streak.skip")}<X className="size-4" aria-hidden />
        </button>
      </header>

      <div className={cn("relative mx-auto flex w-full max-w-sm flex-1 flex-col justify-center overflow-y-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:flex-none", data.pay ? "md:pt-[4vh]" : "md:pt-[8vh]")}>
        <Stage key={instant ? "final" : "play"} data={data} instant={instant} tr={tr} />
        <div className={data.pay ? "mt-5" : "mt-7"} onClick={(e) => e.stopPropagation()}>
          <Actions key={instant ? "final" : "play"} data={data} tr={tr} instant={instant} onClose={onClose} onRepair={onRepair} onPlay={onPlay} onBuyFreeze={onBuyFreeze} repairing={repairing} />
        </div>
      </div>
    </motion.div>,
    document.body,
  );
}

/** `bare`: the animation only (no title or words under it, no reward chips; the caller names it for screen readers). */
function Stage({ data, instant, tr, bare = false }: { data: StreakMomentData; instant: boolean; tr: Tr; bare?: boolean }) {
  const at = useClock(instant);
  const { locale } = useLocale();
  const { kind } = data;
  const rolls = kind === "extended" || kind === "milestone";
  const pay = rolls ? data.pay ?? null : null;
  const paced = pay ? T_PAY[kind as "extended" | "milestone"] : null;
  const time = paced ?? T[kind];
  const igniteAt = paced?.ignite ?? 0.12;
  const goldAt = paced && "gold" in paced ? paced.gold : T.milestone.gold;
  const ringAt = paced && "ring" in paced ? paced.ring : T.milestone.ring;
  const protectedTonight = kind === "warning" && data.freezes > 0;
  const mood: FlameMood =
    kind === "lost" ? (at(T.lost.out) ? "out" : "dim")
    : kind === "warning" ? (protectedTonight ? "frozen" : "dim")
    : kind === "saved" ? "frozen"
    : kind === "milestone" && at(goldAt) ? "gold"
    : rolls && !at(igniteAt) ? "dim" : "lit";
  const fade = (delay: number) => (instant ? { initial: false as const } : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.25 } });
  const coveredDay = data.revealDay ? new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(new Date(`${data.revealDay}T00:00:00Z`)) : "";
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (kind !== "warning") return;
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [kind]);
  const clock = data.until ? timeLeft(data.until, now) : null;

  const title = {
    extended: tr(data.days <= 1 ? "streak.startedTitle" : "streak.extendedTitle"),
    milestone: data.days === 7 ? tr("streak.milestoneTitle7") : data.days === 30 ? tr("streak.milestoneTitle30") : tr("streak.milestoneTitle", { days: data.days }),
    saved: tr("streak.savedTitle"),
    warning: protectedTonight ? tr("streak.warningTitleFreeze") : tr("streak.skyNeed"),
    lost: tr("streak.lostTitle"),
  }[kind];
  const body = {
    extended: tr("streak.skyDone"),
    milestone: tr("streak.skyDone"),
    saved: tr("streak.savedBody", { day: coveredDay }),
    warning: tr("streak.skyHint"),
    lost: tr("streak.skyNeed"),
  }[kind];
  const big = kind === "milestone" ? 96 : kind === "warning" ? 72 : 124;

  return (
    <main className="flex flex-col items-center text-center">
      <div className={cn("relative flex items-center justify-center", kind === "milestone" && "size-[184px]", kind === "warning" && "size-[132px]")}>
        {kind === "milestone" && !instant && BURST.map((b, i) => (
          <motion.span
            key={i}
            className={cn("absolute left-1/2 top-1/2", b.tone, b.shape === 0 ? "h-3 w-1.5 rounded-[2px]" : b.shape === 1 ? "size-2.5 rounded-full" : "size-3 [clip-path:polygon(50%_0,100%_100%,0_100%)]")}
            initial={{ x: 0, y: 0, opacity: 0, rotate: 0, scale: 0.4 }}
            animate={{ x: b.x, y: [0, b.y, b.y + 50], opacity: [0, 1, 0], rotate: b.r + 180, scale: 1 }}
            transition={{ delay: goldAt, duration: 1.3, ease: "easeOut", times: [0, 0.45, 1] }}
            aria-hidden
          />
        ))}
        {kind === "milestone" && (
          <svg viewBox="0 0 184 184" className="absolute inset-0 size-full -rotate-90" aria-hidden>
            <circle cx="92" cy="92" r="88" fill="none" strokeWidth="4" className="stroke-brand-gold/15" />
            <motion.circle
              cx="92" cy="92" r="88" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-brand-gold"
              strokeDasharray={RING_C}
              initial={instant ? false : { strokeDashoffset: RING_C }} animate={{ strokeDashoffset: 0 }}
              transition={{ delay: ringAt, duration: 0.4, ease: "easeInOut" }}
            />
          </svg>
        )}
        {kind === "warning" && data.until && <RiskRing until={data.until} protectedTonight={protectedTonight} />}
        {pay ? (
          <StreakFire mood={kind === "milestone" && at(goldAt) ? "gold" : "lit"} size={kind === "milestone" ? 84 : 104} ignited={at(igniteAt)} play={!instant} className={kind === "milestone" ? "-mt-10" : "-mb-4 -mt-12"} />
        ) : (
          <motion.div
            initial={instant ? false : { scale: rolls ? 0.75 : 0.92, opacity: rolls ? 0.6 : 0 }}
            animate={{ scale: rolls ? [0.75, 1.12, 1] : 1, opacity: 1 }}
            transition={{ duration: rolls ? 0.45 : 0.25, times: rolls ? [0, 0.6, 1] : undefined, ease: "easeOut" }}
          >
            <StreakFlame mood={mood} size={big} play={!instant || kind === "warning"} />
          </motion.div>
        )}
      </div>

      {kind === "warning" ? (
        <div className="mt-3 flex flex-col items-center" data-streak-clock>
          <span className={cn("font-poppins text-[40px] font-extrabold leading-none tabular-nums", protectedTonight ? "text-brand-cyan" : "text-brand-orange")}>
            {tr("streak.clock", { time: clock ?? "0m" })}
          </span>
        </div>
      ) : (
        <div className={cn("flex flex-col items-center", kind === "milestone" ? "mt-4" : "mt-2")} aria-live="polite">
          <ScoreboardNumber
            key={`${kind}:${data.days}`}
            from={rolls ? Math.max(0, data.days - 1) : data.days} to={data.days} delay={time.roll} play={!instant && rolls}
            className={cn("font-poppins font-extrabold", pay ? "text-[64px] md:text-[80px]" : "text-[80px] md:text-[92px]", kind === "milestone" ? "text-brand-gold" : kind === "lost" ? "text-brand-slate-light" : "text-white")}
          />
          <span className="mt-1 font-poppins text-[12px] font-bold uppercase tracking-[0.18em] text-white/55">{tr("streak.dayStreak")}</span>
        </div>
      )}

      {bare ? null : <motion.h2 id="streak-moment-title" className={cn("text-balance font-poppins text-[22px] font-bold leading-tight md:text-2xl", pay ? "mt-3" : "mt-4")} {...fade(time.title)}>{title}</motion.h2>}
      {body && !pay && !bare && <motion.p className="mt-1.5 text-balance text-[14px] leading-snug text-white/70" {...fade(time.title + 0.05)}>{body}</motion.p>}

      {kind !== "lost" && (
        <motion.div className={pay ? "mt-4" : "mt-5"} {...fade(Math.max(0, time.reveal - 0.15))}>
          <StreakWeek
            week={data.week} today={rolls ? data.revealDay ?? undefined : undefined}
            reveal={instant ? null : data.revealDay} revealDelay={time.reveal} atRisk={kind === "warning" && !protectedTonight} size="lg"
          />
        </motion.div>
      )}

      {pay && paced && (
        <motion.div className="mt-5 w-full" {...fade(paced.pay)}>
          <PayCard pay={pay} days={data.days} delay={paced.pay + 0.1} instant={instant} tr={tr} locale={locale} />
        </motion.div>
      )}

      {kind === "milestone" && data.reward && !bare && (data.reward.freeze || (!pay && data.reward.coins > 0)) && (
        <motion.ul className="mt-4 flex flex-nowrap items-center justify-center gap-1.5" {...fade(time.title)} data-streak-rewards>
          {!pay && data.reward.coins > 0 && <Chip><CoinIcon size={14} />+{data.reward.coins.toLocaleString()}</Chip>}
          {data.reward.freeze && <Chip tone="cyan"><Snowflake className="size-3.5" aria-hidden />{tr("streak.freezeEarned")}</Chip>}
        </motion.ul>
      )}
      {kind === "saved" && !bare && (
        <motion.p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand-cyan/12 px-3 py-1 font-poppins text-[12px] font-bold text-brand-cyan" {...fade(T.saved.title + 0.1)}>
          <Snowflake className="size-3.5" aria-hidden />{tr("streak.freezesLeft", { count: data.freezes })}
        </motion.p>
      )}
    </main>
  );
}

/** A number counting in from zero (the coins landing). */
function CountUp({ to, delay, instant, locale }: { to: number; delay: number; instant: boolean; locale: string }) {
  const [value, setValue] = useState(instant ? to : 0);
  useEffect(() => {
    if (instant) return;
    let frame = 0;
    const start = performance.now() + delay * 1000;
    const tick = () => {
      const p = Math.max(0, Math.min(1, (performance.now() - start) / (COUNT_S * 1000)));
      setValue(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, delay, instant]);
  return <span className="tabular-nums" data-count-up={to}>{(instant ? to : value).toLocaleString(locale)}</span>;
}

/**
 * What this streak day paid, and the ladder it sits on: every step of the streak that pays more, the ones reached lit,
 * the one being paid now marked, and one line for the next step (or that this is the top).
 */
function PayCard({ pay, days, delay, instant, tr, locale }: { pay: StreakPay & { coins: number }; days: number; delay: number; instant: boolean; tr: Tr; locale: string }) {
  const current = pay.tiers.reduce((at, tier, i) => (days >= tier.from ? i : at), 0);
  const short = (coins: number) => (coins >= 1000 && coins % 1000 === 0 ? `${coins / 1000}k` : String(coins));
  return (
    <section className="rounded-[20px] border border-brand-yellow/25 bg-brand-yellow/[0.07] px-4 pb-3.5 pt-3 text-left" data-streak-pay-card>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-poppins text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">{tr("streak.payEarned")}</p>
          <p className="mt-0.5 truncate font-poppins text-[13px] font-semibold text-white/80">{tr("streak.payDay", { days })}</p>
        </div>
        <p className="flex shrink-0 items-center gap-1.5 font-poppins text-[34px] font-extrabold leading-none text-brand-yellow" data-streak-pay-coins={pay.coins}>
          <CoinIcon size={30} />
          <span aria-hidden>+</span><CountUp to={pay.coins} delay={delay} instant={instant} locale={locale} />
        </p>
      </div>
      <ol className="mt-3 grid gap-1" style={{ gridTemplateColumns: `repeat(${pay.tiers.length}, minmax(0, 1fr))` }} data-streak-ladder>
        {pay.tiers.map((tier, i) => {
          const reached = i <= current;
          const now = i === current;
          return (
            <li key={tier.from} className="flex flex-col items-center gap-1" data-tier={tier.from} data-reached={reached || undefined} aria-current={now ? "step" : undefined}>
              <motion.span
                className={cn(
                  "flex h-8 w-full items-center justify-center rounded-[9px] font-poppins text-[12px] font-extrabold tabular-nums",
                  now ? "bg-brand-yellow text-black" : reached ? "bg-brand-orange/85 text-surface-page" : "bg-white/[0.07] text-white/55",
                )}
                initial={instant || !now ? false : { scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: delay + COUNT_S, type: "spring", stiffness: 420, damping: 14 }}
              >
                {short(tier.coins)}
              </motion.span>
              <span className={cn("font-poppins text-[10px] font-bold uppercase leading-none tracking-wide", now ? "text-brand-yellow" : "text-white/45")}>
                {tr("rewards.calendarStep", { step: tier.from })}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-2.5 text-center text-[13px] font-semibold leading-snug text-white/80" data-streak-pay-next={pay.next?.days ?? "top"}>
        {pay.next ? tr("streak.payNext", { days: pay.next.days, coins: pay.next.coins.toLocaleString(locale) }) : tr("streak.payTop", { coins: pay.coins.toLocaleString(locale) })}
      </p>
    </section>
  );
}

function Chip({ children, tone = "yellow" }: { children: ReactNode; tone?: "yellow" | "cyan" }) {
  return (
    <li className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 font-poppins text-[12px] font-bold tabular-nums", tone === "yellow" ? "bg-brand-yellow/15 text-brand-yellow" : "bg-brand-cyan/15 text-brand-cyan")}>
      {children}
    </li>
  );
}

/** Warning: what is left of today as a ring at its real size (no drain: the clock under it says it in words). */
function RiskRing({ until, protectedTonight }: { until: string; protectedTonight: boolean }) {
  const [left] = useState(() => Math.max(0, Math.min(1, (Date.parse(until) - Date.now()) / 86_400_000)));
  return (
    <svg viewBox="0 0 184 184" className="absolute inset-0 size-full -rotate-90" aria-hidden>
      <circle cx="92" cy="92" r="88" fill="none" strokeWidth="5" className="stroke-white/10" />
      <circle
        cx="92" cy="92" r="88" fill="none" strokeWidth="5" strokeLinecap="round"
        className={protectedTonight ? "stroke-brand-cyan" : "stroke-brand-orange"}
        strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - left)}
      />
    </svg>
  );
}

function Actions({ data, tr, instant, onClose, onRepair, onPlay, onBuyFreeze, repairing }: {
  data: StreakMomentData; tr: Tr; instant: boolean;
  onClose: () => void; onRepair?: () => void; onPlay?: () => void; onBuyFreeze?: () => void; repairing: boolean;
}) {
  const at = useClock(instant);
  const paced = data.pay && (data.kind === "extended" || data.kind === "milestone") ? T_PAY[data.kind] : null;
  const actionsAt = (paced ?? T[data.kind]).actions;
  const shown = at(actionsAt);
  const appear = instant ? { initial: false as const } : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { delay: Math.max(0, actionsAt - 0.15), duration: 0.15 } };
  const primary = "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 font-poppins text-sm font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-60";
  const quiet = "min-h-11 w-full rounded-full font-poppins text-[13px] font-bold uppercase tracking-wide text-white/65 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70";
  const green = "bg-brand-green text-surface-page hover:bg-brand-green-light";
  const offerFreeze = onBuyFreeze && data.freezeCoins != null && data.freezes === 0 && data.freezesMax > 0;
  const freezeButton = (label: string) => (
    <button type="button" onClick={onBuyFreeze} disabled={!shown} className={cn(primary, "min-h-11 border border-brand-cyan/50 text-brand-cyan hover:bg-brand-cyan/10")} data-streak-moment-buy-freeze>
      <Snowflake className="size-4" aria-hidden />{label}
      <span className="inline-flex items-center gap-1 rounded-full bg-brand-cyan/15 px-2 py-0.5 normal-case text-white"><CoinIcon size={15} />{data.freezeCoins?.toLocaleString()}</span>
    </button>
  );

  let body: ReactNode;
  if (data.kind === "lost" && data.lost) {
    const left = data.until ? timeLeft(data.until) : null;
    const offer = data.lost.canRepair && onRepair;
    body = (
      <div className="flex flex-col gap-2">
        {offer ? (
          <div className="flex flex-col gap-2" data-streak-repair>
            {left && <p className="text-center font-poppins text-[12px] font-bold text-white/70">{tr("streak.repairLeft", { time: left })}</p>}
            <button type="button" onClick={onRepair} disabled={repairing || !shown} className={cn(primary, "bg-brand-yellow text-black hover:bg-brand-yellow-deep")} data-streak-repair-buy>
              {tr("streak.repairRestore")}
              <span className="inline-flex items-center gap-1 normal-case"><CoinIcon size={15} />{data.lost.repairCoins.toLocaleString()}</span>
            </button>
          </div>
        ) : null}
        <button type="button" onClick={onClose} disabled={!shown} className={offer ? cn(primary, "border border-white/20 text-white hover:bg-white/[0.06]") : cn(primary, green)} data-streak-later>
          {offer ? tr("streak.continueWithout") : tr("rewards.continue")}
        </button>
      </div>
    );
  } else if (data.kind === "warning") {
    body = (
      <div className="flex flex-col gap-2">
        {onPlay && <button type="button" onClick={onPlay} disabled={!shown} className={cn(primary, green)} data-streak-play>{tr("streak.play")}</button>}
        {offerFreeze && freezeButton(tr("streak.buyAFreeze"))}
        <button type="button" onClick={onClose} disabled={!shown} className={quiet}>{tr("streak.later")}</button>
      </div>
    );
  } else {
    const continueButton = (
      <button type="button" onClick={onClose} disabled={!shown} className={cn(primary, data.kind === "milestone" ? "bg-brand-gold text-black hover:bg-brand-yellow-deep" : green)} data-streak-continue>
        {tr("rewards.continue")}
      </button>
    );
    body = data.kind === "saved" && offerFreeze
      ? <div className="flex flex-col gap-2">{continueButton}{freezeButton(tr("streak.getAnotherFreeze"))}</div>
      : continueButton;
  }
  return <motion.div {...appear} inert={!shown || undefined}>{body}</motion.div>;
}
