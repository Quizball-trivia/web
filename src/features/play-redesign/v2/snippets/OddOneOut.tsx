"use client";

import { motion } from "motion/react";
import { Check, UserRound, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { CLUBS, P, useLoop, Crest } from "./kit";

/** The Play-page snapshot: loop step 5 (the fake stamped, the true four ticked). */
export const SNAPSHOT_AT = 5;

/** The game's bg-pattern.webp, drawn as a few dark shapes (the image itself is too heavy for ~30 cards). */
function Backdrop() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <rect width="320" height="200" fill="#0F1420" />
      <g fill="#111111">
        <path d="M-10 26 L64 -8 L148 18 L122 52 L60 38 L6 72Z" />
        <path d="M184 -10 L262 8 L332 58 L302 92 L232 52 L192 42Z" />
        <path d="M24 124 L108 92 L170 132 L140 172 L80 152 L14 188Z" />
        <path d="M214 128 L300 110 L332 172 L284 212 L240 172Z" />
      </g>
    </svg>
  );
}

const FAKE = 2;
const MARKS = ["bg-brand-green-light", "bg-brand-red-soft", "bg-brand-green-light"];

export function OddOneOut() {
  const s = useLoop(9, 650);
  const selected = s >= 2 && s <= 3;
  const reveal = s >= 4;
  return (
    <div className="relative h-full overflow-hidden text-white">
      <Backdrop />
      <div className="relative flex h-full flex-col px-3 pt-1.5">
        {/* TopBar: exit, the brand, points */}
        <div className="flex h-[24px] items-center gap-2 pr-[34px]">
          <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-white/10"><X className="size-3" /></span>
          <span className="min-w-0 flex-1 truncate text-[10px] font-black uppercase tracking-tight">Football <span className="text-brand-green-light">Odd one out</span></span>
          <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-[8px] font-black tabular-nums">{reveal ? 3 : 2} pts</span>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span className="shrink-0 text-[7.5px] font-black uppercase tracking-wide text-white/55 tabular-nums">#42 · 4/10</span>
          <div className="flex flex-1 gap-[3px]">
            {Array.from({ length: 10 }, (_, i) => <span key={i} className={cn("h-[3px] flex-1 rounded-full", MARKS[i] ?? (i === 3 ? (reveal ? "bg-brand-green-light" : "bg-white") : "bg-white/15"))} />)}
          </div>
        </div>
        {/* DfClaim */}
        <div className="mt-1.5 flex items-center gap-2.5">
          <span className="grid size-[38px] shrink-0 place-items-center rounded-[11px] bg-white/10 text-white/50 ring-[1.5px] ring-white/15"><UserRound className="size-5" /></span>
          <div className="min-w-0">
            <p className="text-[7.5px] font-black uppercase tracking-[0.12em] text-brand-yellow">One of these is fake · find it</p>
            <p className="text-[14px] font-black leading-tight">{P[4]}</p>
            <p className="text-[10px] font-black uppercase leading-tight tracking-tight text-white/90">Played for <span className="text-brand-red-light">all</span> these clubs</p>
          </div>
        </div>
        {/* DfOptions */}
        <div className="mt-1.5 flex flex-col gap-[2px]">
          {CLUBS.slice(0, 5).map((c, i) => {
            const fake = reveal && i === FAKE;
            const truth = reveal && i !== FAKE;
            return (
              <motion.div key={c.name} animate={{ opacity: truth ? 0.7 : 1 }}
                className={cn("relative flex h-[18px] items-center gap-2 rounded-[8px] border-[1.5px] px-2",
                  fake ? "border-brand-red-soft bg-brand-red-soft/15" : selected && i === FAKE ? "border-brand-yellow bg-brand-yellow/10" : "border-white/15")}>
                <span className="relative flex w-[18px] justify-center"><Crest c={c.c} c2={c.c2} size={12} />
                  {fake && (
                    <motion.span initial={{ scale: 1.8, opacity: 0, rotate: -18 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ type: "spring", stiffness: 420, damping: 18 }}
                      className="absolute left-1/2 top-1/2 -ml-[17px] -mt-[6px] w-[34px] rounded-[3px] border-[1.5px] border-brand-red-soft bg-surface-page-alt/90 text-center text-[7px] font-black uppercase leading-[9px] tracking-wider text-brand-red-light">Fake</motion.span>
                  )}
                </span>
                <span className="min-w-0 flex-1 truncate text-[10.5px] font-bold">{c.name}</span>
                {fake && <span className="rounded-full bg-white px-1.5 text-[6.5px] font-black uppercase leading-[11px] tracking-wide text-black">Your pick</span>}
                {truth && <Check className="size-3 text-brand-green-light" strokeWidth={3} />}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
