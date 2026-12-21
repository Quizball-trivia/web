"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/** lit: today is won or the streak is alive · dim: at risk tonight · frozen: a freeze held it · out: lost · gold: milestone */
export type FlameMood = "lit" | "dim" | "frozen" | "out" | "gold";

const OUTER = "M32 2C40 16 54 25 54 45C54 60 44 72 32 72C20 72 10 60 10 45C10 34 16 27 21 20C22 29 25 33 29 34C27 23 28 12 32 2Z";
const INNER = "M33 26C38 34 44 39 44 49C44 58 39 64 32 64C25 64 20 58 20 50C20 44 24 40 27 35C28 41 30 43 32 43C31 37 31 31 33 26Z";
/** Frozen (owner 12-04): the same flame turned to ice, one highlight, a frost line on the ball. No extra shapes. */
const ICE = { outer: "#3FA9F5", inner: "#DDF3FF", edge: "#1C6FC4" };
const TWINKLES = [
  { x: 9, y: 20, r: 5, d: 0.8 },
  { x: 56, y: 30, r: 3.6, d: 1.1 },
];
const twinkle = (r: number) => `M0 ${-r}Q${r * 0.18} ${-r * 0.18} ${r} 0Q${r * 0.18} ${r * 0.18} 0 ${r}Q${-r * 0.18} ${r * 0.18} ${-r} 0Q${-r * 0.18} ${-r * 0.18} 0 ${-r}Z`;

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
export function StreakFlame({ mood = "lit", size = 48, play = true, rich = false, className, title }: {
  mood?: FlameMood;
  size?: number;
  play?: boolean;
  /** The big flame of a moment: a wider, redder flame licking behind it and a white-hot core (lit and gold only). */
  rich?: boolean;
  className?: string;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const reduced = useReducedMotion() ?? false;
  const animate = play && !reduced;
  const c = tone[mood];
  const burning = rich && (mood === "lit" || mood === "gold");
  const flicker = mood === "dim"
    ? { scaleY: [1, 0.86, 0.97, 0.8, 1], scaleX: [1, 1.04, 0.98, 1.05, 1], opacity: [1, 0.7, 0.95, 0.6, 1] }
    : { scaleY: [1, 1.06, 0.97, 1.03, 1], scaleX: [1, 0.97, 1.02, 0.98, 1], opacity: 1 };
  return (
    <svg viewBox="-6 -8 76 96" width={size} height={size * (96 / 76)} className={cn("shrink-0 overflow-visible", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} data-flame={mood}>
      {title && <title>{title}</title>}
      {burning && (
        <motion.g
          style={{ originX: "32px", originY: "70px" }}
          initial={false}
          animate={animate
            ? { scaleY: [1.14, 1.3, 1.1, 1.24, 1.14], scaleX: [1.2, 1.1, 1.24, 1.14, 1.2], rotate: [-2.5, 3, -3.5, 2, -2.5] }
            : { scaleY: 1.18, scaleX: 1.16, rotate: 0 }}
          transition={{ duration: 1.25, repeat: Infinity, ease: "easeInOut" }}
          data-flame-back
        >
          <path d={OUTER} className={mood === "gold" ? "fill-brand-yellow/45" : "fill-brand-red-soft/75"} />
        </motion.g>
      )}
      <motion.g
        style={{ originX: "32px", originY: "70px" }}
        initial={false}
        animate={mood === "out"
          ? { scaleY: 0.08, scaleX: 0.5, opacity: 0 }
          : animate && mood !== "frozen" ? flicker : { scaleY: 1, scaleX: 1, opacity: 1 }}
        transition={mood === "out"
          ? { duration: animate ? 0.7 : 0, ease: [0.5, 0, 0.75, 0] }
          : { duration: mood === "dim" ? 1.1 : 1.8, repeat: Infinity, ease: "easeInOut" }}
      >
        <path d={OUTER} className={c.outer} />
        <path d={INNER} className={c.inner} />
        {burning && (
          <motion.path
            d={INNER} className="fill-white/85"
            style={{ originX: "32px", originY: "64px" }}
            initial={false}
            animate={animate ? { scale: [0.5, 0.58, 0.46, 0.54, 0.5], opacity: [0.9, 1, 0.75, 1, 0.9] } : { scale: 0.5, opacity: 0.9 }}
            transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
        {mood === "frozen" && (
          <>
            <defs>
              {/* The ice climbs the flame from the ball up; the ball stays in front, as for the lit flame. */}
              <clipPath id={`${uid}-c`}>
                <motion.rect x="-6" width="76" height="96" initial={animate ? { y: 80 } : false} animate={{ y: -8 }} transition={{ duration: 0.7, ease: [0.3, 0.6, 0.3, 1] }} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${uid}-c)`}>
              <path d={OUTER} fill={ICE.outer} stroke={ICE.edge} strokeWidth="1.6" strokeLinejoin="round" />
              <path d={INNER} fill={ICE.inner} />
              <path d="M22 30C19.5 36 18.6 42 19.6 48" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.85" />
            </g>
          </>
        )}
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
          <motion.path
            d="M19.2 58.6A15 15 0 0 1 44.8 58.6" stroke={ICE.outer} strokeWidth="3.2" strokeLinecap="round" fill="none"
            initial={animate ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: animate ? 0.5 : 0 }}
          />
          {TWINKLES.map((t, i) => (
            <motion.path
              key={i} d={twinkle(t.r)} fill="#FFFFFF"
              style={{ x: t.x, y: t.y }}
              initial={animate ? { scale: 0, opacity: 0 } : false}
              animate={animate ? { scale: [0, 1.2, 1], opacity: [0, 1, 1] } : { scale: 1, opacity: 1 }}
              transition={animate ? { duration: 0.6, delay: t.d } : undefined}
            />
          ))}
        </g>
      )}
    </svg>
  );
}
