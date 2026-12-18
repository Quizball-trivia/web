"use client";

/** Sky Shot's HUD pieces, shared by the daily game and the Monday show. */

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { poppins } from "@/features/wordgames/ui";
import { cn } from "@/lib/utils";
import { ALTITUDE_MARKS, formatAltitude, heightOfScore, metresAt, TIER_EMOJI, TOP_Y } from "./skyShot.logic";

/** How high a run with this score has climbed, as the counter writes it. */
export const altitudeOfScore = (score: number) => formatAltitude(metresAt(heightOfScore(score)));
export const TIER_GLOW = ["#ffffff", "#7dd3ff", "#8dffb0", "#ffd24a", "#ff8cf0"] as const;

/** The visible part of the window: on a phone the keyboard takes the rest, and the answer bar must stay above it. */
export function useVisibleViewport() {
  const [box, setBox] = useState<{ height: number; top: number } | null>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const read = () => setBox({ height: viewport.height, top: viewport.offsetTop });
    read();
    viewport.addEventListener("resize", read);
    viewport.addEventListener("scroll", read);
    return () => { viewport.removeEventListener("resize", read); viewport.removeEventListener("scroll", read); };
  }, []);
  return box;
}

export const GLASS = "border border-white/15 bg-skyshot-night/70 backdrop-blur-md";
export const CTA = "flex h-16 w-full items-center justify-center gap-2 rounded-full bg-brand-yellow text-lg font-black uppercase italic tracking-wide text-black shadow-[0_6px_0_#b98a00,0_14px_34px_rgba(255,210,74,0.45)] transition-transform active:translate-y-1 active:shadow-[0_2px_0_#b98a00] disabled:opacity-50";
export const ROUND = "flex size-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md hover:bg-black/60";

export function Logo({ words, className }: { words: readonly [string, string]; className?: string }) {
  return (
    <h1 className={cn("-skew-x-6 font-black uppercase italic leading-[0.82] tracking-tight drop-shadow-[0_6px_0_rgba(0,0,0,0.35)]", className)} style={poppins}>
      <span className="block leading-[0.95] text-white">{words[0]}</span>
      <span className="block leading-[0.95] text-brand-yellow">{words[1]}</span>
    </h1>
  );
}

/** A clock that empties round its number. */
export function TimerRing({ seconds, share, urgent }: { seconds: number; share: number; urgent: boolean }) {
  const around = 2 * Math.PI * 20;
  return (
    <div className="relative size-14 shrink-0" role="timer" aria-label={`${seconds}`}>
      <svg viewBox="0 0 48 48" className="size-full -rotate-90">
        <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="5" />
        <circle cx="24" cy="24" r="20" fill="none" stroke={urgent ? "#ff5d5d" : "#ffd24a"} strokeWidth="5" strokeLinecap="round" strokeDasharray={around} strokeDashoffset={around * (1 - Math.max(0, Math.min(1, share)))} />
      </svg>
      <span className={cn("absolute inset-0 flex items-center justify-center text-lg font-black tabular-nums", urgent ? "text-brand-red-soft" : "text-white")} style={poppins}>{seconds}</span>
    </div>
  );
}

/** The day's kicks as a row of slots: what each one reached, and which one is up. */
export function Pips({ results, current, total }: { results: ReadonlyArray<{ tier: number | null }>; current: number | null; total: number }) {
  return (
    <ol className="flex min-w-0 flex-1 items-center justify-center gap-0.5 sm:gap-1.5" data-sky-shot-pips>
      {Array.from({ length: total }, (_, i) => {
        const done = results[i];
        return (
          <li key={i} className={cn("flex aspect-square min-w-0 w-8 shrink items-center justify-center rounded-full border text-[clamp(10px,3.3vw,14px)]", done ? "border-white/25 bg-black/55" : i === current ? "animate-pulse border-brand-yellow bg-brand-yellow/25" : "border-white/20 bg-black/30")}>
            {done ? (done.tier === null ? <X className="size-4 max-w-full text-brand-red-soft" strokeWidth={3} aria-hidden /> : TIER_EMOJI[done.tier]) : <span className="size-1.5 rounded-full bg-white/50" />}
          </li>
        );
      })}
    </ol>
  );
}

/** The climb as a ruler up the side of the screen: a mark every hundred points, and the ball's own marker. */
export function AltitudeGauge({ marker, score, labels = false }: { marker?: RefObject<HTMLDivElement | null>; /** The run's score so far: marks it has passed light up. */ score: number; labels?: boolean }) {
  const height = heightOfScore(score);
  return (
    <div className="pointer-events-none absolute bottom-[30%] right-2 top-[24%] w-9" dir="ltr" aria-hidden data-sky-shot-gauge>
      <div className="absolute inset-y-0 right-3 w-1 rounded-full bg-white/20" />
      {ALTITUDE_MARKS.map((mark, i) => (
        <div key={i} className="absolute right-0 flex translate-y-1/2 flex-row items-center justify-end gap-1" style={{ bottom: `${(mark.y / TOP_Y) * 100}%` }}>
          {labels && <span className="whitespace-nowrap rounded-full bg-black/80 px-2 py-0.5 text-[11px] font-black tabular-nums backdrop-blur-sm" style={{ ...poppins, color: TIER_GLOW[Math.min(i, TIER_GLOW.length - 1)] }}>{formatAltitude(mark.metres)}</span>}
          <span className={cn("text-base drop-shadow", labels || height >= mark.y ? "opacity-100" : "opacity-55")}>{mark.emoji}</span>
          <span className="h-0.5 w-3 rounded-full bg-white/70" />
        </div>
      ))}
      {marker && <div ref={marker} className="absolute right-[7px] size-3.5 translate-y-1/2 rounded-full border-2 border-black bg-brand-yellow shadow-[0_0_12px_#ffd24a]" style={{ bottom: `${(height / TOP_Y) * 100}%` }} />}
    </div>
  );
}

/** Sparks thrown out when a rare answer lands. */
export function Burst({ colour }: { colour: string }) {
  const sparks = useMemo(() => Array.from({ length: 18 }, (_, i) => ({ angle: (i / 18) * Math.PI * 2 + (i % 2) * 0.2, far: 90 + ((i * 53) % 70), size: 6 + ((i * 7) % 7) })), []);
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
      {sparks.map((spark, i) => (
        <motion.span key={i} className="absolute rounded-full" style={{ width: spark.size, height: spark.size, background: i % 3 === 0 ? "#ffffff" : colour }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }} animate={{ x: Math.cos(spark.angle) * spark.far, y: Math.sin(spark.angle) * spark.far, opacity: 0, scale: 0.3 }} transition={{ duration: 0.9, ease: "easeOut" }} />
      ))}
    </div>
  );
}

export function Chips({ names }: { names: readonly string[] }) {
  return <div className="mt-1.5 flex flex-wrap gap-1.5">{names.map((name) => <span key={name} className="rounded-full bg-white/12 px-3 py-1 text-sm font-semibold">{name}</span>)}</div>;
}

/** A panel that rises from the bottom edge over the scene. */
export function Sheet({ children, onClose, closeLabel, tall = false }: { children: ReactNode; onClose?: () => void; closeLabel?: string; tall?: boolean }) {
  return (
    <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 30 }}
      className={cn("pointer-events-auto absolute inset-x-0 bottom-0 overflow-y-auto rounded-t-[32px] border-t border-white/15 bg-skyshot-night/90 px-5 pb-(--sheet-pad) pt-3 backdrop-blur-xl", tall ? "max-h-[60%]" : "max-h-[50%]")}
      // Exposed so a row pinned to the sheet's bottom can cover the padding (and sit above the home indicator).
      style={{ "--sheet-pad": "max(env(safe-area-inset-bottom), 20px)" } as CSSProperties}>
      <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />
      {onClose && <button type="button" onClick={onClose} aria-label={closeLabel} className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><X className="size-4" /></button>}
      {children}
    </motion.div>
  );
}
