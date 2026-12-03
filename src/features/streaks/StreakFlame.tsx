"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/** lit: today is won or the streak is alive · dim: at risk tonight · frozen: a freeze held it · out: lost · gold: milestone */
export type FlameMood = "lit" | "dim" | "frozen" | "out" | "gold";

const OUTER = "M32 2C40 16 54 25 54 45C54 60 44 72 32 72C20 72 10 60 10 45C10 34 16 27 21 20C22 29 25 33 29 34C27 23 28 12 32 2Z";
const INNER = "M33 26C38 34 44 39 44 49C44 58 39 64 32 64C25 64 20 58 20 50C20 44 24 40 27 35C28 41 30 43 32 43C31 37 31 31 33 26Z";
const SHARDS = [
  { d: "M8 30l5-9 5 9-5 9z", x: -10, y: -6, r: -18 },
  { d: "M46 18l4-7 4 7-4 7z", x: 10, y: -10, r: 22 },
  { d: "M52 46l4-6 4 6-4 6z", x: 12, y: 4, r: 30 },
  { d: "M4 52l4-6 4 6-4 6z", x: -12, y: 6, r: -24 },
  { d: "M28 0l3-5 3 5-3 5z", x: 0, y: -12, r: 0 },
];

const tone: Record<FlameMood, { outer: string; inner: string }> = {
  lit: { outer: "fill-brand-orange", inner: "fill-brand-yellow" },
  gold: { outer: "fill-brand-gold", inner: "fill-white" },
  dim: { outer: "fill-brand-orange/45", inner: "fill-brand-yellow/40" },
  frozen: { outer: "fill-brand-orange", inner: "fill-brand-yellow" },
  out: { outer: "fill-brand-slate/50", inner: "fill-brand-slate/30" },
};

/**
 * The streak mark: a flat football with a flame rising out of it. `play`: the mood's own motion (flicker, ice
 * forming, flame going out); off under reduced motion, where the final frame shows at once.
 */
export function StreakFlame({ mood = "lit", size = 48, play = true, className, title }: {
  mood?: FlameMood;
  size?: number;
  play?: boolean;
  className?: string;
  title?: string;
}) {
  const reduced = useReducedMotion() ?? false;
  const animate = play && !reduced;
  const c = tone[mood];
  const flicker = mood === "dim"
    ? { scaleY: [1, 0.86, 0.97, 0.8, 1], scaleX: [1, 1.04, 0.98, 1.05, 1], opacity: [1, 0.7, 0.95, 0.6, 1] }
    : { scaleY: [1, 1.06, 0.97, 1.03, 1], scaleX: [1, 0.97, 1.02, 0.98, 1], opacity: 1 };
  return (
    <svg viewBox="-6 -8 76 96" width={size} height={size * (96 / 76)} className={cn("shrink-0 overflow-visible", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} data-flame={mood}>
      {title && <title>{title}</title>}
      <motion.g
        style={{ originX: "32px", originY: "70px" }}
        initial={false}
        animate={mood === "out"
          ? { scaleY: 0.08, scaleX: 0.5, opacity: 0 }
          : animate ? flicker : { scaleY: 1, scaleX: 1, opacity: 1 }}
        transition={mood === "out"
          ? { duration: animate ? 0.7 : 0, ease: [0.5, 0, 0.75, 0] }
          : { duration: mood === "dim" ? 1.1 : 1.8, repeat: Infinity, ease: "easeInOut" }}
      >
        <path d={OUTER} className={c.outer} />
        <path d={INNER} className={c.inner} />
      </motion.g>

      {mood === "out" && animate && [0, 1, 2].map((i) => (
        <motion.circle
          key={i}
          cx={26 + i * 6} cy={44} r={5 + i}
          className="fill-brand-slate-light/35"
          initial={animate ? { opacity: 0, y: 8, scale: 0.4 } : false}
          animate={{ opacity: animate ? [0, 0.8, 0] : 0.45, y: animate ? -30 - i * 8 : -14 - i * 8, scale: animate ? 1.4 : 1 }}
          transition={{ duration: 1.6, delay: animate ? 0.35 + i * 0.18 : 0, repeat: animate ? 1 : 0, ease: "easeOut" }}
        />
      ))}

      <g>
        <circle cx="32" cy="64" r="15" className={mood === "out" ? "fill-brand-slate-light" : "fill-white"} />
        <path d="M32 56l6.7 4.9-2.6 7.9h-8.2l-2.6-7.9z" className="fill-surface-play-card" />
        <path d="M17.6 60.5l4.5-.9 2.7 6.6-2.9 4.5a15 15 0 0 1-4.3-10.2z" className="fill-surface-play-card" />
        <path d="M46.4 60.5l-4.5-.9-2.7 6.6 2.9 4.5a15 15 0 0 0 4.3-10.2z" className="fill-surface-play-card" />
        <path d="M27 78.2l1.4-5h7.2l1.4 5a15 15 0 0 1-10 0z" className="fill-surface-play-card" />
        <path d="M24.5 50.9l3.5 3.6h8l3.5-3.6a15 15 0 0 0-15 0z" className="fill-surface-play-card" />
      </g>

      {mood === "frozen" && (
        <g>
          <motion.circle
            cx="32" cy="64" r="15" className="fill-brand-cyan/25 stroke-brand-cyan" strokeWidth="1.5"
            initial={animate ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: animate ? 0.5 : 0 }}
          />
          {SHARDS.map((s, i) => (
            <motion.path
              key={i} d={s.d} className="fill-brand-cyan"
              initial={animate ? { opacity: 0, x: s.x * 3, y: s.y * 3, rotate: s.r * 2 } : false}
              animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 22, delay: animate ? 0.15 + i * 0.07 : 0 }}
            />
          ))}
        </g>
      )}
    </svg>
  );
}
