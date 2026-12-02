"use client";

import { motion } from "motion/react";
import { Check, Flag as FlagIcon, Trophy, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { useLoop, Flag } from "./kit";

/** The Play-page snapshot: loop step 1 (the lanes, a stat picked and about to be locked in). */
export const SNAPSHOT_AT = 1;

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

const STRIPES = { backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 22px, transparent 22px 44px)" } as const;
const NET = { backgroundImage: "linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)", backgroundSize: "4px 4px" } as const;

const TARGET = 6;
const RIVAL_TARGET = 5;
const COLS = TARGET + 1;
/** Invented nations: you race to 6, every rival (head start) to 5. Moves made, per loop step. */
const RACERS = [
  { code: "NOR", flag: 1, moved: [2, 2, 3, 3, 3, 4, 4, 2] },
  { code: "ARV", flag: 0, moved: [1, 1, 1, 1, 2, 2, 2, 1] },
  { code: "KEL", flag: 2, moved: [2, 2, 2, 2, 2, 2, 3, 2] },
  { code: "DRU", flag: 3, moved: [1, 1, 1, 2, 2, 2, 2, 1] },
];
const TILES = ["Most wins", "Most capped player", "Most goals scored", "Most clean sheets"];
const SELECTED = [-1, 0, -1, -1, 2, -1, -1, -1];

export function Horserace() {
  const s = useLoop(8, 700);
  const reveal = s === 2 || s === 5;
  return (
    <div className="relative h-full overflow-hidden text-white">
      <Backdrop />
      <div className="relative flex h-full flex-col px-3 pt-1.5">
        <div className="flex h-[22px] items-center gap-1.5 pr-[34px]">
          <span className="flex size-[20px] shrink-0 items-center justify-center rounded-full bg-white/10"><X className="size-3" /></span>
          <span className="flex flex-1 items-center gap-1 text-[10px] font-black uppercase text-brand-yellow"><Trophy className="size-3" strokeWidth={2.5} />Lantern Cup</span>
          <span className="rounded-full bg-surface-page px-2 py-0.5 text-[8px] font-black uppercase tabular-nums">Pick {s < 3 ? 3 : 4}</span>
        </div>
        {/* LanesTrack: one lane per nation, start on the left, each racer's goal net on the right. */}
        <section className="mt-1 rounded-[14px] bg-fut-pitch p-1 shadow-[inset_0_0_24px_rgba(0,0,0,0.35)]">
          <p className="pb-0.5 text-center text-[7px] font-black uppercase leading-[10px] tracking-wide text-white/85">You need {TARGET} · each rival needs {RIVAL_TARGET}</p>
          <ol className="overflow-hidden rounded-[10px] border-[1.5px] border-white/70" style={STRIPES}>
            {RACERS.map((r, seat) => {
              const me = seat === 0;
              const goal = me ? TARGET : RIVAL_TARGET;
              const moved = r.moved[s];
              return (
                <li key={r.code} className={cn("flex h-[21px] items-stretch border-b border-white/30 last:border-b-0", me && "bg-brand-green/30")}>
                  <div className="flex w-[52px] shrink-0 flex-col justify-center border-r-[1.5px] border-white/70 px-1.5 leading-none">
                    <span className="text-[8.5px] font-black uppercase">{r.code}</span>
                    <span className={cn("text-[6.5px] font-bold", me ? "text-brand-yellow" : "text-white/75")}>{goal - moved} to go</span>
                  </div>
                  <div className="relative flex-1">
                    <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}>
                      {Array.from({ length: COLS }, (_, i) => (
                        <span key={i} className={cn("border-r border-white/20 last:border-r-0", i === goal && "border-l-[1.5px] border-l-white/70", i > goal && "border-r-0 bg-black/45")} style={i === goal ? NET : undefined} />
                      ))}
                    </div>
                    <motion.span className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2" animate={{ left: `${((moved + 0.5) / COLS) * 100}%` }} transition={{ type: "spring", stiffness: 240, damping: 22 }}>
                      <span className={cn("flex size-[15px] overflow-hidden rounded-full ring-[1.5px]", me ? "ring-brand-yellow" : "ring-white")}><Flag i={r.flag} className="h-full w-full rounded-none ring-0" /></span>
                    </motion.span>
                    <FlagIcon className="absolute top-0.5 size-[7px] -translate-x-1/2 text-white/85" style={{ left: `${((goal + 0.5) / COLS) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
        {/* StatPicker tiles, or the pick's reveal */}
        {reveal ? (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-1.5 rounded-[12px] bg-white px-2.5 py-1.5 text-surface-page">
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] font-black leading-tight">{TILES[s === 2 ? 0 : 2]}</span>
              <span className="rounded-full bg-brand-blue/10 px-1.5 text-[7px] font-black uppercase leading-[12px] tracking-wide text-brand-blue">All time</span>
              <span className="ml-auto rounded-[6px] bg-brand-green/20 px-1.5 text-[8px] font-black leading-[13px] text-brand-green-deep">Good call!</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 rounded-[8px] bg-brand-yellow px-2 py-[3px]">
              <Flag i={1} className="h-[10px] w-[14px] ring-black/15" />
              <span className="flex-1 text-[10px] font-black leading-none">NOR</span>
              <span className="rounded-full bg-brand-green px-1.5 text-[7px] font-black leading-[11px] text-white">+1</span>
              <span className="w-7 text-right text-[11px] font-black tabular-nums leading-none">{s === 2 ? 41 : 87}</span>
            </div>
          </motion.div>
        ) : (
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {TILES.map((t, i) => {
              const on = SELECTED[s] === i;
              return (
                <span key={t} className={cn("relative flex h-[24px] items-center rounded-[10px] border-[1.5px] px-2 text-[10px] font-black leading-none", on ? "border-brand-yellow bg-brand-yellow/15" : "border-white/10 bg-white/[0.06]")}>
                  {t}
                  {on && <span className="absolute right-1.5 flex size-[13px] items-center justify-center rounded-full bg-brand-yellow text-black"><Check className="size-2.5" strokeWidth={3} /></span>}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
