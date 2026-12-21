"use client";

import { motion } from "motion/react";
import { Target } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: four darts in, on 63 with the checkout window open. */
export const SNAPSHOT_AT = 4;

/** Invented darts: [player, his number], thrown in order from 501. */
const DARTS: [string, number][] = [["Okafor", 160], ["Lindqvist", 127], ["Haddad", 106], ["Ibarra", 45], ["Vidal", 63]];
const LEFT = DARTS.reduce<number[]>((acc, [, n]) => [...acc, acc[acc.length - 1] - n], [501]);
const SEGMENTS = 20;

function wedge(i: number, r0: number, r1: number) {
  const a0 = ((i - 0.5) / SEGMENTS) * 2 * Math.PI - Math.PI / 2;
  const a1 = ((i + 0.5) / SEGMENTS) * 2 * Math.PI - Math.PI / 2;
  const p = (r: number, a: number) => `${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)}`;
  return `M ${p(r0, a0)} L ${p(r1, a0)} A ${r1} ${r1} 0 0 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`;
}
const WEDGES = Array.from({ length: SEGMENTS }, (_, i) => [wedge(i, 7, 44), wedge(i, 27, 31), wedge(i, 40, 44)]);
const SPOTS: [number, number][] = [[63, 33], [36, 58], [55, 66], [47, 42], [50, 50]];

/** The game's brand-colour dartboard (same geometry as Football Darts 501's), darts stuck where they landed. */
function Board({ thrown }: { thrown: number }) {
  return (
    <svg viewBox="-4 -4 108 108" className="size-[78px] shrink-0 overflow-visible" aria-hidden>
      <circle cx="50" cy="50" r="49" className="fill-black/40" />
      {WEDGES.map(([face, treble, double], i) => (
        <g key={i}>
          <path d={face} className={i % 2 ? "fill-surface-card" : "fill-white/[0.08]"} />
          <path d={treble} className={i % 2 ? "fill-brand-blue" : "fill-brand-green"} />
          <path d={double} className={i % 2 ? "fill-brand-blue" : "fill-brand-green"} />
        </g>
      ))}
      <circle cx="50" cy="50" r="7" className="fill-brand-green" />
      <circle cx="50" cy="50" r="3" className="fill-brand-yellow" />
      <Presence>
        {SPOTS.slice(0, thrown).map(([x, y]) => (
          <motion.g key={`${x}-${y}`} initial={{ opacity: 0, scale: 2.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 22 }} style={{ originX: `${x}px`, originY: `${y}px` }}>
            <line x1={x} y1={y} x2={x + 6} y2={y - 7} strokeWidth="1.8" strokeLinecap="round" className="stroke-white" />
            <circle cx={x} cy={y} r="2.2" className="fill-brand-yellow" />
          </motion.g>
        ))}
      </Presence>
    </svg>
  );
}

/** Football Darts 501's daily: the category card, the score panel (board, big number, darts bar, checkout window), the dart log. */
export function Darts() {
  const s = useLoop(8, 700);
  const thrown = Math.min(DARTS.length, s);
  const left = LEFT[thrown];
  const last = thrown > 0 ? DARTS[thrown - 1] : null;
  const out = left <= 0;
  return (
    <div className="flex h-full flex-col gap-[5px] px-3 pt-2.5">
      <div className="mr-9 rounded-[11px] border border-white/10 bg-white/[0.04] px-2.5 py-1">
        <p className="text-[9.5px] font-black leading-tight text-white">League apps for Port Arlen</p>
        <p className="text-[6.5px] font-semibold text-white/50">Max 180 a dart</p>
      </div>
      <div className={cn("rounded-[16px] px-2.5 pb-2 pt-2 transition-colors", out ? "bg-brand-green text-black" : "text-white ring-1 ring-white/10")}>
        <div className="flex items-center gap-3">
          <Board thrown={thrown} />
          <div className="min-w-0 flex-1 text-right">
            <p className={cn("text-[7px] font-black uppercase tracking-[0.18em]", out ? "text-black/70" : "text-white/55")}>Left</p>
            <motion.p key={left} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="origin-right text-[44px] font-black leading-none tabular-nums">{left}</motion.p>
            <p className={cn("mt-0.5 text-[7.5px] font-bold", out ? "text-black/70" : "text-white/60")}>{10 - thrown} darts left</p>
          </div>
        </div>
        <div className="mt-1.5 flex gap-[3px]">{Array.from({ length: 10 }, (_, i) => <span key={i} className={cn("h-[3px] flex-1 rounded-full", i < thrown ? (out ? "bg-black/50" : "bg-brand-yellow") : out ? "bg-black/15" : "bg-white/15")} />)}</div>
        {out ? (
          <p className="mt-1.5 text-[8px] font-black text-black">Checkout! Bullseye: exactly 0!</p>
        ) : (
          <p className="mt-1.5 flex items-center gap-1 text-[7.5px] font-bold text-white/80">
            <Target className="size-2.5 shrink-0 text-brand-green-light" />
            {left <= 180 ? `Check out with ${left}–${left + 10}` : "Max 180 a dart"}
            {left <= 180 && <span className="ml-auto rounded-full bg-white/10 px-1.5 text-[7px] text-white/75">3 players check out from here</span>}
          </p>
        )}
      </div>
      <Presence mode="popLayout" initial={false}>
        {last && (
          <motion.div key={last[0]} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex h-[22px] items-center gap-2 rounded-[9px] bg-white/[0.05] pl-9 pr-2.5 text-[9px]">
            <span className="min-w-0 flex-1 truncate font-bold text-white">{last[0]}</span>
            <span className="text-[8px] font-black tabular-nums text-white">−{last[1]}</span>
            {out && <span className="rounded-full bg-brand-green px-1.5 text-[7px] font-black uppercase text-black">Out</span>}
            <span className="w-7 text-right text-[11px] font-black tabular-nums text-white">{left}</span>
          </motion.div>
        )}
      </Presence>
    </div>
  );
}
