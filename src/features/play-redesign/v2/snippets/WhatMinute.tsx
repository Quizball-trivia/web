"use client";

import { motion } from "motion/react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: the minute typed into the blue box, the goal's minute still hidden. */
export const SNAPSHOT_AT = 3;

const HOME = { name: "Arvenia", flag: ["#6B2FB3", "#ffffff", "#FF9600"] };
const AWAY = { name: "Solmark", flag: ["#FFE500", "#38B60E", "#FFE500"] };

function Flag({ colors, small }: { colors: string[]; small?: boolean }) {
  return (
    <span className={cn("flex shrink-0 overflow-hidden rounded-[4px] shadow-md ring-1 ring-black/10", small ? "h-[13px] w-[19px]" : "h-[21px] w-[32px]")}>
      {colors.map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}
    </span>
  );
}

/** What Minute?'s daily: the white goal card with the minute hidden ("??'"), then the blue minute box and Confirm. */
export function WhatMinute() {
  const s = useLoop(9, 600);
  const reveal = s >= 5;
  const typed = s >= 3 ? "74" : s === 2 ? "7" : "";
  return (
    <div className="flex h-full flex-col px-3 pt-2.5">
      <header className="flex h-[18px] items-center gap-2">
        <span className="flex size-[18px] items-center justify-center rounded-full bg-white/10"><X className="size-2.5 text-white" /></span>
        <span className="flex-1 text-[10px] font-black uppercase tracking-tight text-white">What <span className="text-brand-orange">minute?</span></span>
        <span className="mr-9 rounded-full bg-surface-page px-1.5 py-px text-[7.5px] font-black uppercase tabular-nums text-white">Goal 4/10</span>
      </header>
      <ol className="mt-1 flex gap-[3px]">
        {Array.from({ length: 10 }, (_, i) => <li key={i} className={cn("h-[3px] flex-1 rounded-full", i < 3 ? ["bg-brand-green-light", "bg-brand-yellow", "bg-brand-red-soft"][i] : i === 3 ? (reveal ? "bg-brand-yellow" : "bg-white/60") : "bg-white/15")} />)}
      </ol>
      <div className="mt-[5px] rounded-[16px] bg-white px-2.5 pb-1.5 pt-2 text-surface-page shadow-lg">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
          <div className="flex flex-col items-center gap-0.5"><Flag colors={HOME.flag} /><span className="text-[9px] font-black leading-tight">{HOME.name}</span></div>
          <span className="rounded-[10px] bg-surface-page px-2 py-0.5 text-[15px] font-black tabular-nums text-white">2-1</span>
          <div className="flex flex-col items-center gap-0.5"><Flag colors={AWAY.flag} /><span className="text-[9px] font-black leading-tight">{AWAY.name}</span></div>
        </div>
        <p className="mt-1 text-center text-[6.5px] font-bold uppercase tracking-wide text-surface-page/55">Final · Continental Cup 2014</p>
        <div className="mt-1 flex items-center justify-center gap-1.5">
          <Flag colors={HOME.flag} small />
          <motion.span key={reveal ? "shown" : "hidden"} initial={reveal ? { scale: 1.4 } : false} animate={{ scale: 1 }}
            className={cn("rounded-[6px] border-[1.5px] px-1 text-[11px] font-black tabular-nums", reveal ? "border-brand-orange bg-brand-orange text-white" : "border-dashed border-brand-orange bg-brand-orange/10 text-brand-orange")}>
            {reveal ? "79'" : "??'"}
          </motion.span>
          <span className="text-[11px] font-black leading-tight">Tomás Okafor</span>
        </div>
        <p className="text-center text-[6.5px] font-semibold text-surface-page/50">Made it 2-1</p>
      </div>
      <Presence mode="wait" initial={false}>
        {reveal ? (
          <motion.div key="result" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-[6px] flex h-[50px] flex-col items-center justify-center rounded-[12px] bg-brand-yellow/15 text-center">
            <p className="text-[10px] font-black text-brand-yellow">5 minutes off · +1 point</p>
            <p className="text-[12px] font-black uppercase leading-tight text-white">It was 79&apos;</p>
            <p className="text-[7px] text-white/65">You said 74&apos;</p>
          </motion.div>
        ) : (
          <motion.div key="input" exit={{ opacity: 0 }} className="mt-[5px] flex flex-col gap-1">
            <p className="text-center text-[6.5px] font-black uppercase tracking-[0.2em] text-white/70">What minute was it?</p>
            <div className="grid grid-cols-2 gap-1.5">
              <div className={cn("relative flex h-[34px] items-center justify-center rounded-[11px] border-2 bg-brand-blue", typed ? "border-white/60" : "border-brand-blue")}>
                <span className={cn("text-[22px] font-black tabular-nums", typed ? "text-white" : "text-white/35")}>{typed || "?"}</span>
                <span className="absolute right-2 top-0.5 text-[13px] font-black text-white/60">&apos;</span>
              </div>
              <span className={cn("flex h-[34px] items-center justify-center rounded-[11px] bg-brand-green text-[10px] font-black uppercase tracking-wide text-white", !typed && "opacity-45", s === 4 && "bg-brand-green-deep")}>Confirm</span>
            </div>
          </motion.div>
        )}
      </Presence>
    </div>
  );
}
