"use client";

import { motion } from "motion/react";
import { Check, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { P, CLUBS, useLoop, typed, Crest } from "./kit";

/** The Play-page snapshot: loop step 4 (both clubs face up, the green prompt with its clock draining, a name being typed). */
export const SNAPSHOT_AT = 4;

/** The game's ClubTile: the crest on a white badge in a glassy tile, the name underneath. */
function ClubTile({ club, open }: { club: (typeof CLUBS)[number]; open: boolean }) {
  return (
    <motion.div key={open ? club.name : "hidden"} initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: 0.25 }}
      className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[12px] border border-white/10 bg-white/[0.06] px-2 py-2 shadow-lg shadow-black/25">
      {open
        ? <span className="flex size-[50px] items-center justify-center rounded-[11px] bg-white"><Crest c={club.c} c2={club.c2} size={34} /></span>
        : <span className="flex size-[50px] items-center justify-center text-[32px] font-black text-white/35">?</span>}
      <span className={cn("text-[10px] font-black uppercase leading-tight", open ? "text-white" : "text-white/35")}>{open ? club.name : "· · ·"}</span>
    </motion.div>
  );
}

export function PlayedForBoth() {
  const s = useLoop(10, 520);
  const open = s >= 1;
  const found = s >= 6 && s <= 8;
  const draft = typed(P[1], s, 2, 3).toUpperCase();
  const share = open ? Math.max(0.15, 1 - (s - 1) * 0.12) : 1;
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-surface-page-alt px-3 pt-2 font-poppins text-white">
      <header className="flex h-[22px] items-center gap-2">
        <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-white/10"><X className="size-3" /></span>
        <p className="min-w-0 flex-1 truncate text-[10px] font-black uppercase tracking-tight">Played for <span className="text-brand-green-light">Both</span></p>
        <span className="text-[8.5px] font-black uppercase tracking-wide text-white/55">Pair 4/10</span>
        <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[8.5px] font-black tabular-nums text-white/60">{open ? Math.max(4, 30 - (s - 1) * 4) : 30} s</span>
      </header>
      <div className="mt-2 flex items-center gap-1.5" style={{ perspective: 600 }}>
        <ClubTile club={CLUBS[0]} open={open} />
        <X className="size-3.5 shrink-0 text-white/40" />
        <ClubTile club={CLUBS[1]} open={open} />
      </div>
      <div className="mt-2 rounded-[12px] bg-brand-green px-2.5 py-1.5 shadow-lg shadow-black/20">
        <p className="text-[9.5px] font-black uppercase leading-snug tracking-wide">Type a footballer who played for both</p>
        <div className="mt-1 h-[5px] overflow-hidden rounded-full bg-black/25"><div className={cn("h-full rounded-full", share < 0.3 ? "bg-brand-yellow" : "bg-white")} style={{ width: `${share * 100}%` }} /></div>
      </div>
      <div className="mt-2 flex h-[30px] items-center justify-center rounded-[13px] bg-brand-blue px-3 text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ boxShadow: "0 1px 4px 1px rgba(22,69,255,0.25)" }}>
        {draft ? <span>{draft}<span className="ml-px inline-block h-3 w-px animate-pulse bg-white align-middle" /></span> : <span className="tracking-[0.08em] text-white/55">Type a footballer</span>}
      </div>
      <Presence>
        {found && (
          <motion.div key="found" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="absolute inset-x-3 bottom-2 rounded-[12px] bg-brand-blue px-3 py-2 shadow-lg shadow-black/20">
            <p className="flex items-center gap-1.5 text-[15px] font-black"><span className="flex size-[18px] items-center justify-center rounded-full bg-brand-green"><Check className="size-3" strokeWidth={3} /></span>Correct!</p>
            <p className="mt-0.5 text-[9px] font-semibold">Your answer: {P[1]}</p>
            <div className="mt-1 flex gap-1">{[P[4], P[12], P[17]].map((n) => <span key={n} className="rounded-full bg-white/15 px-1.5 py-px text-[8px] font-medium">{n}</span>)}</div>
          </motion.div>
        )}
      </Presence>
    </div>
  );
}
