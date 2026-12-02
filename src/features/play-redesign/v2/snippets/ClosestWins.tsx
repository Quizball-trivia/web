"use client";

import { motion } from "motion/react";
import { ArrowLeft, Minus, Plus } from "lucide-react";

import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: the guess being slid towards the answer, Lock it in waiting. */
export const SNAPSHOT_AT = 4;

const MAX = 50;
const GUESS = [25, 25, 21, 18, 27, 27, 27, 27, 27, 27];
const ANSWER = 29;

/** Stat Sniper's daily (Closest wins): blue target and timer pills, the question card, the blue readout, the slider and Lock it in. */
export function ClosestWins() {
  const s = useLoop(10, 520);
  const guess = GUESS[s];
  const reveal = s >= 6;
  const points = Math.max(0, Math.round(100 * (1 - (Math.abs(guess - ANSWER) / MAX) * 4)));
  return (
    <div className="flex h-full flex-col px-3 pt-2.5">
      <header className="flex h-[22px] items-center gap-1.5">
        <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-white/[0.08]"><ArrowLeft className="size-3 text-white/80" /></span>
        <span className="flex h-full flex-1 items-center justify-center rounded-full bg-brand-blue text-[9.5px] font-semibold text-white">Target 4/10</span>
        <span className="mr-9 flex h-full w-[38px] items-center justify-center rounded-full bg-brand-blue text-[9.5px] font-semibold tabular-nums text-white">{reveal ? 9 : 15 - s}</span>
      </header>
      <div className="mt-1.5 rounded-[14px] border border-white/10 bg-white/5 px-3 py-1.5 text-center text-[10.5px] font-bold leading-snug text-white">League goals by Haddad in his best season?</div>
      <div className="mt-1.5 flex h-[44px] flex-col items-center justify-center rounded-[12px] bg-brand-blue shadow-[0_1px_5px_1px_rgba(22,69,255,0.25)]">
        <span className="text-[24px] font-black leading-none tabular-nums text-white">{guess}</span>
        <span className="text-[6.5px] font-bold uppercase tracking-wide text-white/70">Goals</span>
      </div>
      <Presence mode="wait" initial={false}>
        {reveal ? (
          <motion.div key="reveal" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 rounded-[12px] border border-white/10 bg-white/[0.04] px-2 py-1.5 text-center">
            <div className="flex items-baseline justify-center gap-2">
              <span className="text-[8.5px] font-bold text-white/70">You: {guess}</span>
              <span className="text-[11px] font-black text-white">Answer: {ANSWER} goals</span>
            </div>
            <div className="mt-1 flex items-center justify-center gap-1.5 text-[8px] font-bold">
              <span className="text-white/65">Off by {Math.abs(guess - ANSWER)} ({(Math.abs(guess - ANSWER) / MAX * 100).toFixed(0)}% of the range)</span>
              <span className="text-white/35">→</span>
              <span className="rounded-full bg-brand-green/15 px-2 py-0.5 text-brand-green-light">{points} points</span>
            </div>
            <div className="mt-1.5 flex h-[22px] items-center justify-center rounded-[10px] bg-brand-blue text-[8.5px] font-semibold uppercase tracking-[0.06em] text-white">Next</div>
          </motion.div>
        ) : (
          <motion.div key="slide" exit={{ opacity: 0 }}>
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className="flex size-[22px] shrink-0 items-center justify-center rounded-[7px] bg-white/[0.06] text-white/70"><Minus className="size-3" /></span>
              <div className="relative h-[5px] flex-1 rounded-full bg-white/10">
                <motion.span className="absolute top-1/2 size-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-blue" animate={{ left: `${(guess / MAX) * 100}%` }} transition={{ type: "spring", stiffness: 180, damping: 22 }} />
              </div>
              <span className="flex size-[22px] shrink-0 items-center justify-center rounded-[7px] bg-white/[0.06] text-white/70"><Plus className="size-3" /></span>
            </div>
            <div className="flex justify-between text-[6.5px] font-bold tabular-nums text-white/35"><span>0</span><span>{MAX}</span></div>
            <div className="mt-1 flex h-[30px] items-center justify-center rounded-[12px] bg-brand-green text-[10px] font-semibold uppercase tracking-[0.06em] text-white shadow-[0_1px_5px_1px_rgba(56,182,14,0.25)]">Lock it in</div>
          </motion.div>
        )}
      </Presence>
    </div>
  );
}
