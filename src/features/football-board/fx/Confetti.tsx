"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

const CONFETTI = ["bg-brand-yellow", "bg-brand-green", "bg-brand-blue", "bg-white", "bg-brand-green-light", "bg-brand-cyan"];
/** Seconds the burst lasts. */
const DURATION_S = 1.6;

export function Confetti({ delay = 0, count = 36 }: { delay?: number; count?: number }) {
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + (i % 5) * 0.21;
    const r = 90 + ((i * 37) % 110);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 - 30, rot: (i * 47) % 360, tone: CONFETTI[i % CONFETTI.length], w: 5 + (i % 3) * 2 };
  }), [count]);
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {bits.map((b, i) => (
        <motion.span key={i} className={cn("absolute block rounded-[1px]", b.tone)} style={{ width: b.w, height: b.w * 1.6 }}
          initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 120], opacity: [0, 1, 1, 0], rotate: b.rot + 360 }}
          transition={{ delay, duration: DURATION_S, ease: "easeOut", times: [0, 0.35, 1] }} />
      ))}
    </span>
  );
}
