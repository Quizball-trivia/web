"use client";

import { motion } from "motion/react";

/** Points towards the treble, with marks at the first two trophy targets. */
export function PointsBar({ points, targets }: { points: number; targets: [number, number, number] }) {
  const max = targets[2];
  return (
    <span className="relative block h-1.5 w-full overflow-hidden rounded-full bg-surface-page">
      <motion.span className="absolute inset-y-0 left-0 rounded-full bg-brand-green" initial={false} animate={{ width: `${Math.min(100, (points / max) * 100)}%` }} />
      {targets.slice(0, 2).map((t) => <span key={t} aria-hidden className="absolute inset-y-0 w-px bg-white/50" style={{ left: `${(t / max) * 100}%` }} />)}
    </span>
  );
}
