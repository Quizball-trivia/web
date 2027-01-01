"use client";

import { motion, useReducedMotion } from "motion/react";
import { Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { PaperBall } from "../../game-kit/play/shapes";
import type { TriviaMinesState } from "@/lib/repositories/triviaMines.repo";

const SHIRT = "M34 5 17 12Q13 14 11 18L2 38l15 8 2-3v41q0 4 4 4h54q4 0 4-4V43l2 3 15-8-9-20q-2-4-6-6L66 5q-4 10-16 10T34 5Z";

export function DefenderShirt({ className, faded = false }: { className?: string; faded?: boolean }) {
  return (
    <svg viewBox="0 0 100 92" aria-hidden className={cn(faded && "opacity-30", className)}>
      <path d={SHIRT} fill="var(--lilac)" />
      <path d="M43 20q7 1 14 0v67H43z" fill="var(--cream)" />
    </svg>
  );
}

/** The pitch: 25 patches of grass with defenders under some of them. The ball stands on the last safe patch. */
export function MinesBoard({ state, locked, onPick, className }: {
  state: TriviaMinesState;
  locked: boolean;
  onPick: (tile: number) => void;
  className?: string;
}) {
  const still = useReducedMotion() ?? false;
  const side = Math.round(Math.sqrt(state.board_size));
  const last = state.opened[state.opened.length - 1];
  const lost = state.status === "lost";
  return (
    <motion.div
      animate={lost && !still ? { x: [0, -7, 6, -4, 2, 0] } : { x: 0 }}
      transition={{ duration: 0.4 }}
      className={cn("relative rounded-[26px] bg-[var(--pitch)] p-2.5", className)}
    >
      <svg viewBox="0 0 100 100" aria-hidden className="pointer-events-none absolute inset-2.5 z-[1] opacity-35" fill="none" stroke="var(--cream)" strokeWidth="0.8">
        <path d="M0 50h100" /><circle cx="50" cy="50" r="15" /><path d="M28 0v13h44V0M28 100V87h44v13" />
      </svg>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${side}, minmax(0, 1fr))` }}>
        {Array.from({ length: state.board_size }, (_, i) => {
          const opened = state.opened.includes(i);
          const flagged = state.flagged.includes(i);
          const bust = state.bust_tile === i;
          const revealed = state.reveal?.defenders.includes(i) ?? false;
          const closed = !opened && !flagged && !bust && !revealed;
          const light = (Math.floor(i / side) + i) % 2 === 0;
          return (
            <button
              key={i}
              type="button"
              data-testid="trivia-mines-tile"
              data-tile={i}
              aria-label={String(i + 1)}
              disabled={locked || opened || flagged}
              onClick={() => onPick(i)}
              className={cn(
                "relative flex aspect-square items-center justify-center rounded-[10px] transition-[background-color,transform,filter] duration-150 focus-visible:z-[2] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sun)] sm:rounded-xl",
                bust ? "bg-[var(--sun)]"
                  : flagged ? "bg-[var(--lilac)]"
                  : revealed ? "bg-[var(--pitch-dark)]"
                  : opened ? "bg-[var(--pitch-open)]"
                  : light ? "bg-[var(--leaf)]" : "bg-[var(--pitch-stripe)]",
                closed && !locked && "hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 active:scale-95",
                closed && state.status !== "active" && "brightness-[0.62]",
              )}
            >
              {opened && i === last && !lost && (
                <motion.span layoutId={still ? undefined : `mines-ball-${state.round_id}`} transition={{ type: "spring", stiffness: 420, damping: 26 }} className="z-[2] flex size-[62%]"><PaperBall className="size-full" /></motion.span>
              )}
              {opened && (i !== last || lost) && <span className="size-[18%] rounded-full bg-[var(--pitch)]/55" />}
              {(bust || revealed || flagged) && (
                <motion.span
                  initial={still ? false : { scale: 0, rotate: -14 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 17, delay: bust || flagged ? 0 : 0.35 + (i % 5) * 0.07 }}
                  className="z-[2] flex size-[70%]"
                >
                  <DefenderShirt className="size-full" />
                </motion.span>
              )}
              {flagged && !lost && <Eye className="absolute right-1 top-1 z-[2] size-3.5 text-[var(--navy)] sm:size-4" aria-hidden />}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
