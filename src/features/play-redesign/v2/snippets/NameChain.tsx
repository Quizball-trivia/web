"use client";

import { motion } from "motion/react";
import { ArrowRight, Check, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: Romandi on the board, the next name half typed into the blue box. */
export const SNAPSHOT_AT = 5;

const CHAIN = ["Okafor", "Romandi", "Ibarra", "Achterberg"];
/** Steps 0-2 answer link 1, 3-5 link 2, 6-8 link 3: [link on the board, letters typed so far]. */
const TYPED = [0, 3, 7, 0, 2, 6, 0, 3, 6];

/** Name Chain's daily turn: the last name with its letter picked out, the green turn panel, the blue answer box. */
export function NameChain() {
  const s = useLoop(9, 650);
  const at = Math.floor(s / 3);
  const cur = CHAIN[at];
  const next = CHAIN[at + 1];
  const letter = cur.slice(-1).toUpperCase();
  const typed = next.slice(0, TYPED[s]);
  const share = 1 - (s % 3) * 0.28;
  return (
    <div className="flex h-full flex-col px-3 pt-2.5">
      <header className="flex h-[18px] items-center gap-2">
        <span className="flex size-[18px] items-center justify-center rounded-full bg-white/10"><X className="size-2.5 text-white" /></span>
        <span className="flex-1 text-[10px] font-black uppercase tracking-tight text-white">Name <span className="text-brand-green-light">Chain</span></span>
        <span className="mr-9 text-[8px] font-black uppercase tracking-wide text-white/55">Chain 1/3</span>
      </header>
      <div className="mt-[5px] rounded-[12px] border border-white/10 px-3 pb-1.5 pt-1 text-center">
        <p className="text-[7px] font-black uppercase tracking-wide text-white/55">You</p>
        <Presence mode="wait" initial={false}>
          <motion.p key={cur} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}
            className="text-[25px] font-black uppercase leading-[1.05] text-white">
            {cur.slice(0, -1)}<span className="text-brand-yellow">{cur.slice(-1)}</span>
          </motion.p>
        </Presence>
        <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[7.5px] font-bold uppercase tracking-wide text-white/60">
          Next letter<ArrowRight className="size-2.5" />
          <span className="flex size-[19px] items-center justify-center rounded-[6px] bg-brand-yellow text-[11px] font-black text-black">{letter}</span>
        </div>
      </div>
      <div className="mt-[5px] rounded-[12px] bg-brand-green px-2.5 py-1.5 text-white">
        <p className="text-[8.5px] font-black uppercase leading-tight tracking-wide">Your turn: a footballer starting with {letter}</p>
        <div className="mt-1 h-1 overflow-hidden rounded-full bg-black/25">
          <motion.div className={cn("h-full rounded-full", share < 0.5 ? "bg-brand-yellow" : "bg-white")} animate={{ width: `${share * 100}%` }} transition={{ duration: 0.6, ease: "linear" }} />
        </div>
      </div>
      <div className="mt-[5px] flex h-[15px] items-center gap-1">
        {at > 0 && <span className="flex size-3 items-center justify-center rounded-full bg-brand-green"><Check className="size-2 text-white" strokeWidth={3.5} /></span>}
        {at > 0 && <span className="mr-1 text-[8.5px] font-bold text-white">{cur}</span>}
        {CHAIN.slice(0, at).map((n) => <span key={n} className="rounded-full border border-brand-green/60 bg-brand-green/20 px-1.5 text-[7.5px] font-semibold text-white">{n}</span>)}
      </div>
      <div className="mt-[5px] flex h-[30px] items-center justify-center rounded-[12px] bg-brand-blue text-[11px] font-semibold uppercase tracking-[0.08em] shadow-[0_1px_4px_1px_rgba(22,69,255,0.25)]">
        {typed ? <span className="text-white">{typed}<span className="ml-px inline-block h-3 w-px animate-pulse bg-white align-middle" /></span> : <span className="text-white/55">Type a footballer</span>}
      </div>
    </div>
  );
}
