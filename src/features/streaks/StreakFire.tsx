"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { StreakFlame, type FlameMood } from "./StreakFlame";

/** A fixed scatter (no Math.random: the same fire every render and on every device). */
const spread = (i: number, salt: number) => {
  const x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const EMBERS = Array.from({ length: 16 }, (_, i) => ({
  left: 18 + spread(i, 1) * 64, // % across the fire
  drift: (spread(i, 2) - 0.5) * 46,
  rise: 0.75 + spread(i, 3) * 0.55, // share of the fire's height it climbs
  size: 3 + Math.round(spread(i, 4) * 5),
  duration: 1.5 + spread(i, 5) * 1.3,
  delay: spread(i, 6) * 2.2,
  tone: ["bg-brand-yellow", "bg-brand-orange", "bg-white", "bg-brand-gold"][i % 4],
}));

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + (i % 2 ? 0.2 : -0.12);
  return { angle, far: 0.72 + spread(i, 7) * 0.5, long: i % 3 === 0 };
});

/**
 * The streak flame as the centre of a moment: a glow breathing behind it, embers climbing off it, and, when `ignited`
 * turns true, one burst of sparks and a ring thrown outwards (the day being added). Still under reduced motion.
 */
export function StreakFire({ mood, size, ignited, play = true, className }: {
  mood: FlameMood;
  /** The flame's width in px (the fire takes about 1.9× that). */
  size: number;
  /** False before the day is added (a low, dim fire), true once it burns. */
  ignited: boolean;
  play?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion() ?? false;
  const moving = play && !reduced;
  const alight = ignited && (mood === "lit" || mood === "gold");
  const box = Math.round(size * 1.9);
  const gold = mood === "gold";
  const embers = useMemo(() => EMBERS, []);
  return (
    <div className={cn("relative flex items-end justify-center", className)} style={{ width: box, height: box }} data-streak-fire={alight ? "lit" : "low"}>
      <motion.div
        className="pointer-events-none absolute rounded-full"
        style={{
          width: box, height: box, left: 0, top: size * 0.12,
          background: gold
            ? "radial-gradient(circle, hsl(var(--brand-gold) / 0.55) 0%, hsl(var(--brand-yellow) / 0.2) 38%, transparent 68%)"
            : "radial-gradient(circle, hsl(var(--brand-orange) / 0.6) 0%, hsl(var(--brand-red) / 0.22) 40%, transparent 68%)",
        }}
        initial={false}
        animate={alight ? (moving ? { opacity: [0.7, 1, 0.78, 1, 0.7], scale: [1, 1.1, 0.97, 1.07, 1] } : { opacity: 0.9, scale: 1 }) : { opacity: 0.18, scale: 0.6 }}
        transition={alight && moving ? { duration: 2.1, repeat: Infinity, ease: "easeInOut" } : { duration: 0.35 }}
        aria-hidden
      />

      {alight && moving && (
        <>
          <motion.span
            key="ring"
            className={cn("pointer-events-none absolute left-1/2 rounded-full border-2", gold ? "border-brand-gold" : "border-brand-yellow")}
            style={{ width: size, height: size, marginLeft: -size / 2, bottom: size * 0.3 }}
            initial={{ scale: 0.4, opacity: 0.9 }} animate={{ scale: 2.3, opacity: 0 }} transition={{ duration: 0.75, ease: "easeOut" }}
            aria-hidden
          />
          {SPARKS.map((spark, i) => (
            <motion.span
              key={`spark-${i}`}
              className={cn("pointer-events-none absolute left-1/2 rounded-full", i % 2 ? "bg-brand-yellow" : "bg-brand-orange", spark.long ? "h-3 w-1" : "size-1.5")}
              style={{ bottom: size * 0.75, rotate: `${(spark.angle * 180) / Math.PI + 90}deg` }}
              initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              animate={{ x: Math.cos(spark.angle) * size * spark.far, y: Math.sin(spark.angle) * size * spark.far, opacity: 0, scale: 0.3 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              aria-hidden
            />
          ))}
          {embers.map((ember, i) => (
            <motion.span
              key={`ember-${i}`}
              className={cn("pointer-events-none absolute rounded-full", ember.tone)}
              style={{ left: `${ember.left}%`, bottom: size * 0.55, width: ember.size, height: ember.size }}
              initial={{ y: 0, x: 0, opacity: 0, scale: 1 }}
              animate={{ y: -box * ember.rise, x: ember.drift, opacity: [0, 1, 0.9, 0], scale: [1, 1, 0.6, 0.2] }}
              transition={{ duration: ember.duration, delay: ember.delay, repeat: Infinity, ease: "easeOut", times: [0, 0.15, 0.6, 1] }}
              aria-hidden
            />
          ))}
        </>
      )}

      <motion.div
        className="relative"
        initial={false}
        animate={alight ? { scale: moving ? [0.72, 1.16, 1] : 1, opacity: 1 } : { scale: 0.72, opacity: 0.75 }}
        transition={alight ? { duration: 0.5, times: [0, 0.6, 1], ease: "easeOut" } : { duration: 0.2 }}
        style={{ transformOrigin: "50% 85%" }}
      >
        <StreakFlame mood={alight ? mood : mood === "lit" || mood === "gold" ? "dim" : mood} size={size} play={play} rich />
      </motion.div>
    </div>
  );
}
