"use client";

import { motion } from "motion/react";
import { Check, Timer, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: four names in, the fifth half typed, the turn clock past half. */
export const SNAPSHOT_AT = 6;

const TOTAL = 30;
const NAMES = ["Okafor", "Lindqvist", "Haddad", "Sørby", "Fenwick", "Tavane"];
/** Per step: [names said, letters of the next name typed]. */
const STEPS: [number, number][] = [[2, 0], [2, 3], [2, 7], [3, 0], [3, 3], [4, 0], [4, 4], [5, 0], [5, 3]];

/** Last Answer Standing's turn: points and list pills, the list card with its count, the green clock panel, the answer box. */
export function Ultimo() {
  const s = useLoop(STEPS.length, 700);
  const [said, letters] = STEPS[s];
  const next = NAMES[said];
  const typed = next.slice(0, letters);
  const share = letters === 0 ? 1 : 1 - letters * 0.11;
  return (
    <div className="flex h-full flex-col px-3 pt-2.5">
      <header className="flex h-[18px] items-center gap-2">
        <span className="flex size-[18px] items-center justify-center rounded-full bg-white/10"><X className="size-2.5 text-white" /></span>
        <span className="flex-1 text-[10px] font-black uppercase tracking-tight text-white">Last answer <span className="text-brand-green-light">standing</span></span>
      </header>
      <div className="mt-[5px] flex items-center gap-2 rounded-[10px] bg-brand-green/15 px-2 py-1 ring-1 ring-brand-green">
        <div className="flex-1">
          <p className="text-[7px] font-bold text-white/80">You</p>
          <p className="text-[14px] font-black leading-none tabular-nums text-white">{12 + said}<span className="ml-0.5 text-[7px] font-bold text-white/55">pts</span></p>
        </div>
        <div className="flex gap-[3px]">
          {[0, 1, 2, 3, 4].map((i) => <span key={i} className={cn("h-[5px] w-3 rounded-full", i < 2 ? "bg-brand-green" : i === 2 ? "bg-white/40" : "bg-white/15")} />)}
        </div>
      </div>
      <div className="mt-[5px] rounded-[10px] border border-white/10 px-2.5 py-1.5">
        <div className="flex items-center justify-between text-[7px] font-black uppercase tracking-wide text-white/55">
          <span>List 3/5</span>
          <span className="flex items-center gap-0.5"><Timer className="size-2" />12 s per turn</span>
        </div>
        <p className="mt-0.5 text-[11px] font-black leading-tight text-white">Most caps for Brennow</p>
        <div className="mt-1 flex items-center gap-1.5">
          <div className="h-[4px] flex-1 overflow-hidden rounded-full bg-white/10">
            <motion.div className="h-full rounded-full bg-brand-yellow" animate={{ width: `${(said / TOTAL) * 100}%` }} />
          </div>
          <span className="text-[7px] font-bold tabular-nums text-white/70">{TOTAL - said} of {TOTAL} left</span>
        </div>
      </div>
      <div className="mt-[5px] rounded-[10px] bg-brand-green px-2.5 py-1.5 text-white">
        <div className="flex items-center justify-between">
          <p className="text-[8.5px] font-black uppercase tracking-wide">Your turn</p>
          <span className="flex items-center gap-1">
            <span className="text-[6.5px] font-bold uppercase tracking-wide text-white/75">Errors</span>
            {[0, 1, 2].map((i) => <span key={i} className={cn("size-[6px] rounded-full", i < 1 ? "bg-brand-red-soft ring-1 ring-white/80" : "bg-white/35")} />)}
          </span>
        </div>
        <div className="mt-1 h-[5px] overflow-hidden rounded-full bg-black/25">
          <motion.div className={cn("h-full rounded-full", share < 0.5 ? "bg-brand-yellow" : "bg-white")} animate={{ width: `${share * 100}%` }} transition={{ duration: 0.6, ease: "linear" }} />
        </div>
      </div>
      <div className="mt-[4px] flex h-[14px] items-center gap-1 overflow-hidden">
        <Presence mode="wait" initial={false}>
          <motion.span key={said} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1 text-[8px] font-bold text-white">
            <Check className="size-2.5 text-brand-green-light" strokeWidth={3.5} />{NAMES[said - 1]}
          </motion.span>
        </Presence>
        {NAMES.slice(0, said - 1).map((n) => <span key={n} className="rounded-full border border-brand-green/60 bg-brand-green/20 px-1.5 text-[7px] font-semibold text-white">{n}</span>)}
      </div>
      <div className="mt-[4px] flex h-[28px] items-center justify-center rounded-[12px] bg-brand-blue text-[11px] font-semibold uppercase tracking-[0.08em] shadow-[0_1px_4px_1px_rgba(22,69,255,0.25)]">
        {typed ? <span className="text-white">{typed}<span className="ml-px inline-block h-3 w-px animate-pulse bg-white align-middle" /></span> : <span className="text-white/55">Name a player</span>}
      </div>
    </div>
  );
}
