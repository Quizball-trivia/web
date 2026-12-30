"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { poppins } from "../board.style";
import type { FxFloat } from "./useBoardFx";

/** "+150 M" / "−90 M" rising from a standings row (`inline`: money and points side by side, for a one-line bar). */
export function Floats({ floats, inline }: { floats: FxFloat[]; inline?: boolean }) {
  return (
    <span aria-hidden className="pointer-events-none absolute right-3 top-1 flex flex-col items-end">
      {floats.map((f) => (
        <motion.span key={f.key} className={cn("absolute right-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-black tabular-nums",
          f.tone === "good" ? "bg-brand-green text-black" : f.tone === "bad" ? "bg-brand-red text-play-ink" : "bg-brand-yellow text-black")}
          style={{ top: inline ? -22 : f.tone === "gold" ? 22 : 0, right: f.tone === "gold" && inline ? 76 : 0, ...poppins }}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: [0, 1, 1, 0], y: [8, 0, -4, -16] }}
          transition={{ delay: f.at / 1000, duration: 1.6, times: [0, 0.15, 0.75, 1] }}>
          {f.text}
        </motion.span>
      ))}
    </span>
  );
}
