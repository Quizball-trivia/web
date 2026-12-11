"use client";

import { motion } from "motion/react";
import { Bomb, Check, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { useLoop } from "./kit";

/** The Play-page snapshot: four picks that fit (green), then a mine (red). */
export const SNAPSHOT_AT = 6;

const CARDS = [
  { name: "Okafor", skin: "#7a4a2c", hair: "#1b1410", shirt: "#E04242", bg: "#e9edf2" },
  { name: "Lindqvist", skin: "#e9c3a0", hair: "#c9a25a", shirt: "#1645FF", bg: "#dfe6ee" },
  { name: "Marín", skin: "#c99572", hair: "#2a1d16", shirt: "#111111", bg: "#f1f1f1" },
  { name: "Petrescu", skin: "#ddb08c", hair: "#4a3326", shirt: "#ffffff", bg: "#cfd8e2" },
  { name: "Haddad", skin: "#b9805a", hair: "#16110e", shirt: "#38B60E", bg: "#e6e9ee" },
  { name: "Kowal", skin: "#f0c9a8", hair: "#6b4a2f", shirt: "#6B2FB3", bg: "#eef0f3" },
  { name: "Ibarra", skin: "#a86d47", hair: "#1d1612", shirt: "#FF9600", bg: "#dde3ea" },
  { name: "Nkemelu", skin: "#5e3a24", hair: "#0f0c0a", shirt: "#1CB0F6", bg: "#e8ebef" },
];
/** Card picked at each step (index into CARDS); the last one is a mine. */
const PICKS = [1, 4, 6, 7, 2];
const MINE = 2;

function Portrait({ skin, hair, shirt, bg, dim }: { skin: string; hair: string; shirt: string; bg: string; dim?: boolean }) {
  return (
    <svg viewBox="0 0 70 46" preserveAspectRatio="xMidYMid slice" className={cn("size-full", dim && "saturate-50")} aria-hidden>
      <rect width="70" height="46" fill={bg} />
      <path d="M13 46 C15 36 24 32 35 32 C46 32 55 36 57 46 Z" fill={shirt} />
      <rect x="31" y="25" width="8" height="9" rx="3" fill={skin} />
      <ellipse cx="35" cy="18" rx="9" ry="11" fill={skin} />
      <path d="M26 16 C26 7 44 7 44 16 C42 11 29 11 26 16 Z" fill={hair} />
    </svg>
  );
}

/** Football Minesweeper's daily round: the prompt, the found bar and the grid of player cards (green fits, red mines). */
export function Minesweeper() {
  const s = useLoop(10, 560);
  const picked = PICKS.slice(0, Math.max(0, Math.min(PICKS.length, s - 1)));
  const boom = picked.includes(MINE);
  const found = picked.filter((i) => i !== MINE).length;
  return (
    <div className="flex h-full flex-col px-3 pt-2.5">
      <header className="flex h-4 items-center gap-2">
        <span className="flex size-4 items-center justify-center rounded-full bg-white/10"><X className="size-2.5 text-white" /></span>
        <span className="flex-1 text-[9.5px] font-black uppercase tracking-tight text-white">Football <span className="text-brand-yellow">Minesweeper</span></span>
        <span className="mr-9 rounded-full border border-brand-green-light px-1.5 text-[6.5px] font-black uppercase leading-[11px] text-brand-green-light">Easy</span>
      </header>
      <div className="mt-1 flex h-[24px] items-center justify-center rounded-[11px] border border-white/10 bg-white/[0.07] text-[11px] font-black text-white">Played for Port Arlen</div>
      <div className="mt-1 flex items-center gap-2">
        <p className="shrink-0 text-[7px] font-black uppercase tracking-wide text-white/70">Found: <span className="text-brand-green-light">{found}</span> / 12</p>
        <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full rounded-full bg-brand-green-light" animate={{ width: `${(found / 12) * 100}%` }} transition={{ duration: 0.3 }} /></div>
      </div>
      <div className="mt-[5px] grid grid-cols-4 gap-[5px]">
        {CARDS.map((card, i) => {
          const mine = boom && i === MINE;
          const hit = picked.includes(i) && !mine;
          return (
            <motion.div key={card.name} animate={mine ? { x: [0, -4, 4, -3, 3, 0] } : { x: 0 }} transition={{ duration: 0.4 }}
              className={cn("relative flex h-[60px] flex-col overflow-hidden rounded-[9px] border-[1.5px] bg-surface-page-deep",
                hit ? "border-brand-green-light shadow-[0_0_8px_rgba(88,204,2,0.35)]" : mine ? "border-brand-red-soft shadow-[0_0_8px_rgba(255,75,75,0.45)]" : "border-white/10")}>
              <div className="relative min-h-0 flex-1">
                <Portrait {...card} dim={mine} />
                {mine && <div className="absolute inset-0 bg-brand-red-soft/35" />}
                {(hit || mine) && (
                  <span className={cn("absolute right-0.5 top-0.5 flex size-3 items-center justify-center rounded-full", hit ? "bg-brand-green-light text-black" : "bg-brand-red-soft text-white")}>
                    {hit ? <Check className="size-2" strokeWidth={4} /> : <Bomb className="size-2" strokeWidth={2.5} />}
                  </span>
                )}
              </div>
              <span className={cn("flex h-[14px] items-center justify-center text-[7.5px] font-black uppercase", hit ? "text-brand-green-light" : mine ? "text-brand-red-soft" : "text-white")}>{card.name}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
