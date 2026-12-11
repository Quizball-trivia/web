"use client";

import { motion } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { P, CLUBS, useLoop, typed, Crest } from "./kit";

/** The Play-page snapshot: loop step 5 (the career on screen, a name typed into the blue answer pill). */
export const SNAPSHOT_AT = 5;

const pill = "flex items-center justify-center rounded-[11px] bg-brand-blue font-poppins text-[12px] font-semibold text-white";

export function CareerPath() {
  const s = useLoop(10, 520);
  const stops = [CLUBS[3], CLUBS[5], CLUBS[1], CLUBS[4]];
  const answer = typed(P[7], s, 2, 3).toUpperCase();
  const ok = s >= 6;
  return (
    <div className="relative flex h-full flex-col bg-surface-page-alt px-3 pt-2.5 font-poppins text-white">
      <div className="flex h-[28px] items-stretch gap-1.5">
        <span className="flex size-[28px] items-center justify-center rounded-full bg-white/[0.06] text-white/75"><ArrowLeft className="size-3.5" /></span>
        <span className={cn(pill, "flex-1")}>Question 2/5</span>
        <span className={cn(pill, "w-[44px] tabular-nums")}>{String(Math.max(3, 14 - s)).padStart(2, "0")}</span>
      </div>
      <div className="mt-2 flex items-start justify-center gap-1.5">
        {stops.map((c, i) => (
          <div key={c.name} className="flex items-center gap-1.5">
            <span className="flex w-[52px] flex-col items-center gap-0.5">
              <Crest c={c.c} c2={c.c2} size={30} />
              <span className="w-full truncate text-center text-[8px] font-bold uppercase leading-tight text-white/70">{c.name}</span>
            </span>
            {i < stops.length - 1 && <ArrowRight className="-mt-3 size-3 shrink-0 text-brand-yellow" />}
          </div>
        ))}
      </div>
      <div className="mt-2 space-y-1.5">
        <div className={cn("flex h-[32px] items-center justify-center rounded-[14px] bg-brand-blue px-3 text-[12px] font-semibold uppercase tracking-[0.08em]", ok && "opacity-50")}
          style={{ boxShadow: "0 1px 4px 1px rgba(22,69,255,0.25)" }}>
          {answer ? <span>{answer}{!ok && <span className="ml-px inline-block h-3 w-px animate-pulse bg-white align-middle" />}</span> : <span className="text-white/55">Type player name</span>}
        </div>
        <div className={cn("flex h-[32px] items-center justify-center rounded-[14px] text-[12px] font-semibold uppercase tracking-[0.06em]", ok ? "bg-brand-blue" : "bg-brand-green", !ok && !answer && "opacity-40")}>
          {ok ? <>Next <ArrowRight className="ml-1 size-3" /></> : "Submit"}
        </div>
      </div>
      <div className="mt-1 flex items-center justify-between pl-9 text-[10px] font-semibold"><span className="text-white/55">Score</span><span>{ok ? 2 : 1}</span></div>
      <Presence>
        {s >= 6 && s <= 7 && (
          <motion.div key="ok" initial={{ opacity: 0, scale: 0.4, rotate: -12 }} animate={{ opacity: 1, scale: 1, rotate: -6.8 }} exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-[38px] font-black uppercase text-brand-green-light"
            style={{ WebkitTextStroke: "2px #000", paintOrder: "stroke fill" }}>
            Correct!
          </motion.div>
        )}
      </Presence>
    </div>
  );
}
