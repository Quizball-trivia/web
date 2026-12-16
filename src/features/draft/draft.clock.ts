"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

/** The part of the time a match is given that its 90 minutes take; the rest shows the final score. */
export const PLAY_SHARE = 0.85;
export const MINUTES = 90;
/** The match clock: reaches the whistle just before the match leaves the screen, so the final score can be read. */
export function useMatchMinute(round: number, ms: number, final: boolean): number {
  const reduce = useReducedMotion();
  const [clock, setClock] = useState({ round, minute: 0 });
  useEffect(() => {
    if (final || reduce) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const minute = Math.min(MINUTES, Math.floor(((now - start) / (ms * PLAY_SHARE)) * MINUTES));
      setClock((c) => (c.round === round && c.minute === minute ? c : { round, minute }));
      if (minute < MINUTES) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [round, ms, final, reduce]);
  if (final || reduce) return MINUTES;
  return clock.round === round ? clock.minute : 0;
}
