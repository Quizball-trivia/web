"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * A number that changes like a stadium scoreboard: each digit that changes rolls out and the new one rolls in (up when
 * the number grows, down when it falls). Starts at `from` and rolls to `to` after `delay` seconds (key it by both).
 */
export function ScoreboardNumber({ from, to, delay = 0, play = true, className }: {
  from: number;
  to: number;
  delay?: number;
  play?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion() ?? false;
  const instant = !play || reduced;
  const [rolled, setRolled] = useState(false);
  useEffect(() => {
    if (instant) return;
    const timer = setTimeout(() => setRolled(true), delay * 1000);
    return () => clearTimeout(timer);
  }, [delay, instant]);
  const value = instant || rolled ? to : from;
  const up = to >= from;
  const width = Math.max(String(from).length, String(to).length);
  const digits = String(value).padStart(width, " ").split("");
  return (
    <span className={cn("inline-flex tabular-nums leading-none", className)} aria-label={String(to)} data-scoreboard={value}>
      {digits.map((digit, i) => (
        <span key={i} className={cn("relative inline-block overflow-hidden", digit === " " && "hidden")} aria-hidden style={{ height: "1em", width: "0.62em" }}>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={`${i}-${digit}`}
              className="absolute inset-0 flex items-center justify-center"
              initial={instant ? false : { y: up ? "100%" : "-100%" }}
              animate={{ y: "0%" }}
              exit={{ y: up ? "-100%" : "100%" }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
            >
              {digit}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}
