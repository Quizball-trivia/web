"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { Confetti } from "./Confetti";
import { MomentCard } from "./MomentCard";
import type { FxMoment } from "./useBoardFx";

/** Moment cards over the board's middle: one after another, each popping in, holding, and fading out on its own. */
export function MomentLayer({ moments, onSkip, skipLabel }: { moments: FxMoment[]; onSkip?: () => void; skipLabel?: string }) {
  return (
    <div aria-live="polite" onClick={onSkip} title={onSkip ? skipLabel : undefined}
      className={cn("absolute inset-0 z-30 flex items-center justify-center", onSkip ? "cursor-pointer" : "pointer-events-none")}>
      {moments.map((m) => (
        <motion.div key={m.key} className="absolute flex flex-col items-center" initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: [0, 1, 1, 0], scale: [0.5, 1.08, 1, 0.92], y: [10, 0, 0, -6] }}
          transition={{ delay: m.at / 1000, duration: m.dur / 1000, times: [0, 0.18, 0.82, 1], ease: "easeOut" }}>
          <MomentCard m={m} />
          {m.confetti && <Confetti delay={m.at / 1000 + 0.1} />}
        </motion.div>
      ))}
    </div>
  );
}
