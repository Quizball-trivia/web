"use client";

import { motion } from "motion/react";

import { cn } from "@/lib/utils";
import { P, useLoop, typed } from "./kit";

/** The Play-page snapshot: loop step 6 (three shirts named, the selected one pulsing yellow, a name being typed). */
export const SNAPSHOT_AT = 6;

const SLOTS = [
  { x: 50, y: 89, pos: "GK", n: 1 },
  { x: 15, y: 69, pos: "LB", n: 3 }, { x: 38, y: 72, pos: "CB", n: 5 }, { x: 62, y: 72, pos: "CB", n: 4 }, { x: 85, y: 69, pos: "RB", n: 2 },
  { x: 24, y: 48, pos: "CM", n: 8 }, { x: 50, y: 52, pos: "DM", n: 6 }, { x: 76, y: 48, pos: "CM", n: 10 },
  { x: 20, y: 24, pos: "LW", n: 11 }, { x: 50, y: 20, pos: "ST", n: 9 }, { x: 80, y: 24, pos: "RW", n: 7 },
];
/** Shirt index → invented surname, in the order they get named. */
const NAMED: [number, string][] = [[2, P[3]], [6, P[6]], [9, P[9]], [7, P[13]]];

const line = "pointer-events-none absolute border-white/70";

export function MissingXI() {
  const s = useLoop(10, 520);
  const [aIdx, bIdx] = [2, 3];
  const named = NAMED.slice(0, s >= 7 ? 4 : s >= 3 ? 3 : 2);
  const target = s < 3 ? NAMED[aIdx] : s < 7 ? NAMED[bIdx] : null;
  const draft = target ? typed(target[1], s < 3 ? s : s - 4, 0, 3).toUpperCase() : "";
  return (
    <div className="flex h-full gap-3 bg-surface-page-alt p-3 font-poppins text-white">
      <div className="relative h-full w-[132px] shrink-0 overflow-hidden rounded-[10px] border border-white/10"
        style={{ background: "repeating-linear-gradient(180deg, #3f8f2f 0px, #3f8f2f 12.5%, #46992f 12.5%, #46992f 25%)" }}>
        <div className={cn(line, "inset-[5px] rounded-sm border-[1.5px]")} />
        <div className="pointer-events-none absolute inset-x-[5px] top-1/2 h-[1.5px] -translate-y-1/2 bg-white/70" />
        <div className={cn(line, "left-1/2 top-1/2 size-[26%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px]")} />
        <div className={cn(line, "left-1/2 top-[5px] h-[18%] w-[58%] -translate-x-1/2 border-[1.5px] border-t-0")} />
        <div className={cn(line, "bottom-[5px] left-1/2 h-[18%] w-[58%] -translate-x-1/2 border-[1.5px] border-b-0")} />
        {SLOTS.map((slot, i) => {
          const hit = named.find(([at]) => at === i);
          const selected = target?.[0] === i;
          return (
            <div key={i} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${slot.x}%`, top: `${slot.y}%` }}>
              <motion.span animate={{ scale: selected ? [1, 1.12, 1] : 1 }} transition={selected ? { repeat: Infinity, duration: 1.1 } : undefined}
                className={cn("flex size-[23px] flex-col items-center justify-center rounded-full border-[1.5px] leading-none shadow-lg",
                  hit ? "border-brand-blue bg-brand-blue" : selected ? "border-brand-yellow bg-black/70" : "border-white/60 bg-black/60")}>
                {hit ? <span className="text-[8px] font-black">{hit[1].slice(0, 2).toUpperCase()}</span> : <><span className="text-[5.5px] font-bold opacity-80">{slot.pos}</span><span className="text-[8px] font-extrabold">{slot.n}</span></>}
              </motion.span>
              {hit && <span className="mt-px whitespace-nowrap rounded-[2px] bg-black/60 px-0.5 text-[6.5px] font-bold leading-[9px]">{hit[1]}</span>}
            </div>
          );
        })}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-[26px] items-stretch gap-1.5">
          <span className="flex flex-1 items-center justify-center rounded-[10px] bg-brand-blue text-[11px] font-semibold">Question 1/3</span>
          <span className="flex w-[34px] items-center justify-center rounded-[10px] bg-brand-blue text-[11px] font-semibold tabular-nums">{58 - s}</span>
        </div>
        <p className="mt-2.5 text-center text-[14px] font-bold leading-tight">Valdora</p>
        <p className="text-center text-[9px] text-white/55">vs Kestrel · Cup final · 4-3-3</p>
        <div className="mt-2 flex items-center justify-center gap-2.5">
          <span className="rounded-full bg-brand-yellow px-2.5 py-0.5 text-[11px] font-black tabular-nums text-black">{named.length}/11</span>
          <span className="flex items-center gap-1">{[0, 1, 2].map((i) => <span key={i} className={cn("size-2 rounded-full", i < 1 ? "bg-brand-red-soft" : "bg-white/20")} />)}</span>
        </div>
        <div className="mt-auto space-y-1.5">
          <div className="flex h-[32px] items-center justify-center rounded-[13px] bg-brand-blue px-2 text-center text-[10px] font-semibold uppercase tracking-[0.06em]" style={{ boxShadow: "0 1px 4px 1px rgba(22,69,255,0.25)" }}>
            {draft ? <span>{draft}<span className="ml-px inline-block h-3 w-px animate-pulse bg-white align-middle" /></span> : <span className="truncate text-white/55">{target ? `Who started at ${SLOTS[target[0]].pos}?` : "Tap a shirt"}</span>}
          </div>
          <div className={cn("flex h-[32px] items-center justify-center rounded-[13px] bg-brand-green text-[11px] font-semibold uppercase tracking-[0.06em]", !draft && "opacity-40")}>Submit</div>
        </div>
      </div>
    </div>
  );
}
