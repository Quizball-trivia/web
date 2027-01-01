"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SoundButton } from "@/features/auction/components/shared/AuctionAudioControl";
import { cn } from "@/lib/utils";
import type { PartnerLocale } from "../../partnerCopy";

/** Freecroco's own colours (from freecroco.com and its logo), used by every Freecroco screen. "navy" is their dark teal. */
export const PAPER = {
  "--navy": "#00141e",
  "--cream": "#f4fbf7",
  "--coral": "#ff5f6d",
  "--sun": "#fbae34",
  "--leaf": "#27b654",
  "--sky": "#5cc6ff",
  "--lilac": "#b98af2",
  "--violet": "#662d91",
  "--action": "#0f7a33",
  "--navy-soft": "#002c3a",
  "--leaf-ink": "#0f7a33",
  "--cream-shade": "#b9d2c6",
  "--pitch": "#0b5a2a",
  "--pitch-dark": "#063c1c",
  "--pitch-stripe": "#1fa24a",
  "--pitch-open": "#9be8a8",
} as CSSProperties;

export type StepMark = "right" | "wrong" | "done" | null;

/** Full-screen paper stage: back, steps, points, then the game. */
export function PlayFrame({ onBack, backLabel, steps, score, scoreTestId, scoreLabel, locale, clock, children, className, ...rest }: {
  onBack: () => void;
  backLabel: string;
  steps?: { index: number; marks: StepMark[] };
  score: number;
  scoreTestId?: string;
  scoreLabel?: string;
  locale: PartnerLocale;
  /** Seconds left of the open question (`key`); once `stopped` the last time stays. Null hides the bar. */
  clock?: (ClockProps & { key: string | number }) | null;
  children: ReactNode;
  className?: string;
} & { [key: `data-${string}`]: string | number | boolean | undefined }) {
  return (
    <div data-play-frame style={PAPER} className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[var(--navy)] bg-[linear-gradient(to_bottom,color-mix(in_srgb,var(--action)_55%,var(--navy)),var(--navy)_260px)] font-poppins text-white" {...rest}>
      <div className={cn("mx-auto flex min-h-0 w-full max-w-[560px] flex-1 flex-col px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] lg:max-w-[1040px] lg:px-8 lg:pb-6", className)}>
        <header className="flex shrink-0 items-center gap-2.5">
          <button type="button" onClick={onBack} aria-label={backLabel} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
            <ArrowLeft className="size-5" aria-hidden />
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-1.5" role="img" aria-label={steps ? `${Math.min(steps.index + 1, steps.marks.length)}/${steps.marks.length}` : undefined}>
            {steps?.marks.map((mark, i) => (
              <span key={i} className={cn("h-2.5 flex-1 rounded-full transition-colors duration-300", mark === "right" ? "bg-[var(--leaf)]" : mark === "wrong" ? "bg-[var(--coral)]" : mark === "done" ? "bg-white/45" : i === steps.index ? "bg-[var(--cream)]" : "bg-white/15")} />
            ))}
          </div>
          <SoundButton plain className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70" />
          <ScorePill score={score} testId={scoreTestId} label={scoreLabel} locale={locale} />
        </header>
        {clock && <ClockBar key={clock.key} left={clock.left} total={clock.total} stopped={clock.stopped} />}
        {/* The game keeps the height it needs and scrolls on a screen too low for it; a phone on its side gets a playable one. */}
        <main className="-mx-4 -mb-2 flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden px-4 pb-2 pt-4 [scrollbar-width:thin] lg:-mx-8 lg:px-8">
          <div className="flex flex-[1_0_auto] flex-col [@media(max-height:480px)]:min-h-[560px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

function ScorePill({ score, testId, label, locale }: { score: number; testId?: string; label?: string; locale: PartnerLocale }) {
  return (
    <motion.span key={score} initial={{ scale: score > 0 ? 1.25 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 14 }} aria-label={label ? `${label}: ${score}` : undefined} data-testid={testId} className="flex h-11 min-w-[60px] shrink-0 items-center justify-center rounded-full bg-[var(--sun)] px-4 text-lg font-black tabular-nums text-[var(--navy)]">
      {score.toLocaleString(locale === "ru" ? "ru-RU" : locale === "ka" ? "ka-GE" : "en-GB")}
    </motion.span>
  );
}

interface ClockProps { left: number; total: number; stopped: boolean }

function ClockBar({ left: now, total, stopped }: ClockProps) {
  const [shown, setShown] = useState(now);
  if (!stopped && shown !== now) setShown(now);
  const left = stopped ? shown : now;
  const hurry = left <= 5;
  return (
    <div className="mt-3 flex shrink-0 items-center gap-3">
      <div className={cn("h-2.5 flex-1 overflow-hidden rounded-full bg-white/15 transition-opacity", stopped && "opacity-50")}>
        <div className={cn("h-full rounded-full transition-[width,background-color] duration-1000 ease-linear", hurry ? "bg-[var(--coral)]" : "bg-[var(--cream)]")} style={{ width: `${Math.min(100, (left / total) * 100)}%` }} />
      </div>
      <motion.span key={hurry ? left : "calm"} initial={{ scale: hurry ? 1.35 : 1 }} animate={{ scale: 1 }} data-testid="play-clock" className={cn("w-8 text-right text-xl font-black leading-none tabular-nums", hurry ? "text-[var(--coral)]" : "text-[var(--cream)]")}>{left}</motion.span>
    </div>
  );
}

/** The wedges around every picture, thrown outward once. */
export function Rays({ show, color = "var(--sun)", className }: { show: boolean; color?: string; className?: string }) {
  const still = useReducedMotion() ?? false;
  if (!show || still) return null;
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden className={cn("pointer-events-none absolute left-1/2 top-1/2 size-[420px] -translate-x-1/2 -translate-y-1/2 overflow-visible", className)}>
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 30 + 15})`}>
          <motion.path d="M-5 0 0-34 5 0 0 3Z" fill={color} initial={{ y: -38, scale: 0.2, opacity: 1 }} animate={{ y: [-38, -84, -104], scale: [0.2, 1, 0.3], opacity: [1, 1, 0] }} transition={{ duration: 0.75, ease: "easeOut", delay: (i % 3) * 0.03 }} />
        </g>
      ))}
    </svg>
  );
}

export interface Verdict { right: boolean; text: string }

/** What the answer was worth, stuck near the top of the game, clear of the answers; right ones come with the wedges. */
export function VerdictSticker({ verdict, rays }: { verdict: Verdict | null; rays?: string | number }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center">
      <div className="relative">
        <Rays key={`rays-${rays}`} show={verdict?.right ?? false} />
        <AnimatePresence>
          {verdict && (
            <motion.p
              role="status"
              initial={{ scale: 0, rotate: -16 }}
              animate={{ scale: 1, rotate: verdict.right ? -5 : 4 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 15 }}
              className={cn("relative whitespace-nowrap rounded-2xl border-4 border-[var(--navy)] px-5 py-2 font-black tabular-nums text-[var(--navy)]", verdict.right ? "bg-[var(--sun)] text-3xl" : "bg-[var(--coral)] text-xl")}
            >
              {verdict.text}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
