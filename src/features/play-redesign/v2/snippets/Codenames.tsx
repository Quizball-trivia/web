"use client";

import { motion } from "motion/react";
import { Shirt } from "lucide-react";

import { cn } from "@/lib/utils";
import { useLoop } from "./kit";

/** The Play-page snapshot: loop step 5 — two of yours found, a third card picked with its Flip button showing. */
export const SNAPSHOT_AT = 5;

/*
 * The real word board (codenames CodenamesBoard + the solo clue card): white word cards, the blue clue card with its
 * number, found count and the green / blue covers of flipped cards. The words are the playground's invented deck.
 */

const WORDS = [
  "Kettle", "River", "Moon", "Book", "Drum",
  "Coin", "Kite", "Fork", "Bell", "Lake",
  "Piano", "Rain", "Purse", "Star", "Desk",
  "Boat", "Spoon", "Cloud", "Chalk", "Horn",
  "Ruler", "Song", "Class", "Till", "Wave",
];

type Kind = "mine" | "theirs";
const COVER: Record<Kind, string> = { mine: "bg-brand-green", theirs: "bg-brand-blue" };
/* Card, the step it is picked on, the step it flips on, what it turns out to be. */
const FLIPS: { card: number; pick: number; flip: number; kind: Kind }[] = [
  { card: 2, pick: 1, flip: 2, kind: "mine" },
  { card: 13, pick: 3, flip: 4, kind: "mine" },
  { card: 17, pick: 5, flip: 6, kind: "theirs" },
];
const CLUES = [{ word: "Bedtime", n: 2 }, { word: "Kitchen", n: 3 }];

export function Codenames() {
  const s = useLoop(9, 650);
  const clue = s >= 7 ? 1 : 0;
  const flipped = FLIPS.filter((f) => s >= f.flip);
  const picked = FLIPS.find((f) => s === f.pick)?.card ?? (s === 8 ? 16 : null);
  const found = flipped.filter((f) => f.kind === "mine").length;
  const last = flipped.at(-1);
  const guessesLeft = clue ? 4 : CLUES[0].n + 1 - flipped.length;
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0F1420]">
      <svg viewBox="0 0 320 200" className="absolute inset-0 size-full" aria-hidden>
        <g fill="#121212"><path d="M-10 60 L60 40 L90 110 L20 130 Z" /><path d="M200 -10 L300 10 L280 40 L210 30 Z" /><path d="M40 170 L110 150 L120 210 L30 210 Z" /></g>
      </svg>

      <div className="absolute flex flex-col gap-[6px]" style={{ left: 8, top: 26, width: 84 }}>
        <motion.div key={clue} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="rounded-[11px] bg-brand-blue px-[7px] pb-[7px] pt-[6px] text-white shadow-lg shadow-black/20">
          <div className="text-[6px] font-black uppercase text-white/60">Clue {clue + 1} of 4</div>
          <div className="mt-[2px] text-[13px] font-black uppercase leading-none">{CLUES[clue].word}</div>
          <div className="mt-[4px] flex items-center gap-1">
            <span className="rounded-[4px] bg-white px-[5px] py-[1px] text-[11px] font-black leading-[14px] text-black">{CLUES[clue].n}</span>
            <span className="text-[7px] font-semibold leading-tight text-white/70">{guessesLeft} {guessesLeft === 1 ? "guess" : "guesses"} left</span>
          </div>
        </motion.div>
        <span className="self-start rounded-full bg-white/10 px-2 py-[3px] text-[8px] font-black uppercase text-white">{found}/9 found</span>
        <span className={cn("h-[12px] text-[9px] font-bold", last?.kind === "mine" ? "text-brand-green" : "text-brand-red-soft")}>{last ? (last.kind === "mine" ? "Ours" : "Rival") : ""}</span>
        <span className="mt-[18px] flex h-[22px] items-center justify-center rounded-full bg-white/[0.06] text-[8px] font-black uppercase text-white/30">I&apos;m done</span>
      </div>

      <div className="absolute grid grid-cols-5 gap-[3px]" style={{ left: 100, top: 14, width: 212 }}>
        {WORDS.map((word, i) => {
          const f = flipped.find((k) => k.card === i);
          const sel = picked === i;
          return (
            <div key={word} className={cn("relative flex aspect-[5/4] items-center justify-center overflow-hidden rounded-[6px] bg-white/95 shadow-md shadow-black/30", sel && "ring-[2.5px] ring-white")}>
              {!f && <span className="text-[8.5px] font-black uppercase leading-none tracking-tight text-black">{word}</span>}
              {f && (
                <motion.span initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: 0.35 }} className={cn("absolute inset-0 flex flex-col items-center justify-center gap-[2px]", COVER[f.kind], f.kind === "mine" ? "text-black" : "text-white")}>
                  <Shirt className="size-[11px]" strokeWidth={2.5} />
                  <span className="text-[7.5px] font-black uppercase leading-none tracking-tight">{word}</span>
                </motion.span>
              )}
              {sel && <span className="absolute inset-x-[2px] bottom-[2px] rounded-full bg-brand-green py-[1px] text-center text-[6px] font-black uppercase leading-[7px] tracking-wide text-black">Flip</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
