"use client";

import { motion } from "motion/react";
import { ArrowLeft, Check, Send } from "lucide-react";

import { Presence } from "../snippetFrame";
import { P, useLoop, pop } from "./kit";

/** The Play-page snapshot: loop step 7 (three answers found, the next one half typed). */
export const SNAPSHOT_AT = 7;

/** The daily screens' bg-pattern.webp, drawn as a few dark shapes (the image itself is too heavy for ~30 cards). */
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

const ANSWERS = [P[0], P[2], P[3], P[4]];
const FOUND = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4];
const TYPED = ["", "MA", "MARÍN", "", "PET", "PETRESCU", "", "HAD", "HADDAD", ""];
const POPUP: Record<number, string> = { 3: ANSWERS[1], 6: ANSWERS[2], 9: ANSWERS[3] };

export function Countdown() {
  const s = useLoop(10, 600);
  const found = ANSWERS.slice(0, FOUND[s]);
  const popup = POPUP[s];
  return (
    <div className="relative h-full overflow-hidden text-white">
      <Backdrop />
      <div className="relative flex h-full flex-col px-3 pt-2.5">
        {/* DailyChallengeHeader */}
        <div className="flex h-[30px] items-stretch gap-2 pr-[36px]">
          <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-white/75"><ArrowLeft className="size-4" /></span>
          <span className="flex flex-1 items-center justify-center rounded-[12px] bg-brand-blue text-[13px] font-semibold leading-none">Round 1/3</span>
          <span className="flex w-[44px] items-center justify-center rounded-[12px] bg-brand-blue text-[13px] font-semibold tabular-nums leading-none">{30 - s * 2}</span>
        </div>
        {/* CountdownBoard */}
        <div className="mt-1.5 flex flex-col items-center gap-1 text-center">
          <span className="rounded-[6px] bg-brand-cyan px-2 py-[3px] text-[9px] font-black uppercase leading-none tracking-[0.14em]">Lantern Cup</span>
          <p className="text-[14px] font-black leading-tight">Every captain to lift the Lantern Cup</p>
        </div>
        <div className="relative mt-1.5 flex h-[34px] items-center justify-center rounded-[12px] bg-brand-blue px-9 text-[13px] font-semibold uppercase tracking-[0.08em]"
          style={{ boxShadow: "0 1.76px 6.334px 1.32px rgba(22, 69, 255, 0.25)" }}>
          {TYPED[s] ? <span>{TYPED[s]}<span className="ml-px inline-block h-3.5 w-px animate-pulse bg-white align-middle" /></span> : <span className="text-[11px] text-white/55">Press enter to send</span>}
          <Send className="absolute right-3 size-3.5 text-white/85" />
        </div>
        <div className="mt-2 flex items-center justify-between px-1">
          <span className="text-[9px] font-black uppercase tracking-[0.22em] text-white/55">Answers found</span>
          <span className="rounded-[6px] bg-brand-cyan/15 px-1.5 py-px text-[10px] font-black text-brand-cyan">{found.length}</span>
        </div>
        <div className="mt-1 grid grid-cols-2 gap-1 px-1">
          {found.map((a) => (
            <motion.span key={a} {...pop} className="flex h-[21px] items-center rounded-[7px] border border-brand-green/25 px-2 text-[11px] font-black text-brand-green">{a}</motion.span>
          ))}
        </div>
      </div>
      {/* The "Correct!" card that pops in the middle of the screen for each answer found. */}
      <Presence>
        {popup && (
          <motion.div key={popup} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="absolute left-1/2 top-[78px] -ml-[78px] flex w-[156px] items-center gap-2.5 rounded-[16px] border border-brand-green-light/40 bg-surface-card px-3.5 py-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-green-light"><Check className="size-4" /></span>
            <span className="min-w-0">
              <span className="block text-[10px] text-brand-slate">Correct!</span>
              <span className="block truncate text-[14px] font-black leading-tight">{popup}</span>
            </span>
          </motion.div>
        )}
      </Presence>
    </div>
  );
}
