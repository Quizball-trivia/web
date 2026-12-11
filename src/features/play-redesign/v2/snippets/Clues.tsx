"use client";

import { motion } from "motion/react";
import { CalendarDays, ChevronRight, Footprints, Globe2, Lightbulb, Lock, Shirt, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: loop step 4 (three clues on the ladder, 8 points in play, the dashed "Reveal clue" row next). */
export const SNAPSHOT_AT = 4;

type Kind = "foot" | "confed" | "position" | "fact" | "decade";
/** Invented clues; the icon chips copy the game's ClueIcon colours. */
const CLUES: { kind: Kind; text: string; chip?: string }[] = [
  { kind: "confed", text: "I'm from the north.", chip: "North" },
  { kind: "fact", text: "I scored on my debut in a cup final." },
  { kind: "foot", text: "I'm left-footed.", chip: "Left" },
  { kind: "position", text: "I'm a defender.", chip: "Def" },
  { kind: "decade", text: "I debuted in the 2010s.", chip: "10s" },
];
const ICON = { foot: Footprints, confed: Globe2, position: Shirt, decade: CalendarDays, fact: Lightbulb };
const TONE = { foot: "bg-brand-purple text-white", confed: "bg-brand-blue text-white", position: "bg-brand-green text-white", decade: "bg-brand-orange text-white", fact: "bg-white/10 text-brand-yellow" };

function ClueIcon({ kind, label }: { kind: Kind; label?: string }) {
  const Icon = ICON[kind];
  return (
    <span className={cn("flex h-[17px] shrink-0 items-center justify-center gap-0.5 rounded-[5px] text-[7px] font-black uppercase", label ? "px-1" : "w-[17px]", TONE[kind])}>
      <Icon className={cn("size-2.5", kind === "foot" && "-scale-x-100")} />{label}
    </span>
  );
}

const box = "flex size-[16px] shrink-0 items-center justify-center rounded-[4px] text-[8px] font-black tabular-nums";

export function Clues() {
  const s = useLoop(10, 560);
  const revealed = Math.min(4, 1 + Math.floor(s / 2));
  const solved = s >= 8;
  const inPlay = 11 - revealed;
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-surface-page-alt px-3 pt-2 font-poppins text-white">
      <header className="flex h-[22px] items-center gap-2">
        <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-white/10"><X className="size-3" /></span>
        <p className="flex-1 text-[10px] font-black uppercase tracking-tight">Football <span className="text-brand-green-light">Clues</span></p>
        <span className="pr-7 text-[9px] font-black uppercase tabular-nums text-white/80">Player 3 / 10</span>
      </header>
      <ol className="mt-1.5 flex gap-[3px]">
        {Array.from({ length: 10 }, (_, i) => <li key={i} className={cn("h-[3px] flex-1 rounded-full", i === 0 ? "bg-brand-green-light/80" : i === 1 ? "bg-brand-yellow-soft/80" : i === 2 ? "bg-white/60" : "bg-white/15")} />)}
      </ol>
      <div className="mt-1.5 flex items-center gap-2 rounded-[10px] border border-white/10 bg-white/[0.07] px-2 py-1.5">
        <motion.span key={solved ? "s" : inPlay} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="flex size-[34px] shrink-0 items-center justify-center rounded-[8px] bg-brand-yellow text-[17px] font-black tabular-nums text-black">{inPlay}</motion.span>
        <div className="min-w-0 flex-1">
          <p className="text-[7.5px] font-black uppercase tracking-wide text-white/60">{solved ? "Score" : "Points in play"}</p>
          <div className="mt-0.5 flex gap-[3px]">{CLUES.slice(0, revealed).filter((c) => c.chip).map((c) => <ClueIcon key={c.kind} kind={c.kind} label={c.chip} />)}</div>
        </div>
        <div className="shrink-0 text-right leading-none">
          <p className="text-[6.5px] font-bold uppercase text-white/50">Your points</p>
          <p className="mt-0.5 text-[13px] font-black tabular-nums">{solved ? 25 : 18}</p>
        </div>
      </div>
      <ol className="mt-1.5 flex flex-col gap-[3px]">
        {CLUES.slice(0, revealed).map((c, i) => (
          <motion.li key={c.kind} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="flex h-[22px] items-center gap-1.5 rounded-[7px] border border-brand-green-light/35 bg-brand-green-light/[0.08] pl-[3px] pr-1">
            <ClueIcon kind={c.kind} />
            <p className="min-w-0 flex-1 truncate text-[9.5px] font-semibold text-white/95">{c.text}</p>
            <span className={cn(box, "bg-white/10 text-white/70")}>{10 - i}</span>
          </motion.li>
        ))}
        {!solved && (
          <li className="flex h-[22px] items-center gap-1 rounded-[7px] border border-dashed border-white/35 bg-white/[0.06] pl-1.5 pr-1 text-[9px] font-black uppercase tracking-wide">
            <ChevronRight className="size-3 text-brand-green-light" /><span className="flex-1">Reveal clue</span><span className={cn(box, "bg-brand-yellow text-black")}>{10 - revealed}</span>
          </li>
        )}
        {Array.from({ length: 3 }, (_, i) => (
          <li key={i} className="flex h-[20px] items-center gap-1.5 rounded-[7px] border border-white/[0.06] bg-black/20 pl-2 pr-1">
            <Lock className="size-2 text-white/30" /><span className="flex-1" /><span className={cn(box, "text-white/35")}>{9 - revealed - i}</span>
          </li>
        ))}
      </ol>
      <Presence>
        {solved && (
          <motion.div key="ok" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="absolute inset-x-3 bottom-2.5 rounded-[10px] bg-[#183d16] px-3 py-1.5 text-center">
            <p className="text-[12px] font-black text-brand-green-light">Correct! +{inPlay}</p>
            <p className="text-[11px] font-black uppercase">It was Petrescu</p>
          </motion.div>
        )}
      </Presence>
    </div>
  );
}
