"use client";

import { motion } from "motion/react";
import {
  Anchor, Bell, Bird, Castle, Cat, Crown, Fish, Flag, Footprints, Hourglass, Key, Landmark, Moon, Mountain, Rabbit, Rocket, Ship, Shirt, Snail, Tent,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useLoop } from "./kit";

/** The Play-page snapshot: loop step 5 — two of yours found, a third card picked with its Flip button showing. */
export const SNAPSHOT_AT = 5;

/*
 * The real Pictures board (codenames CodenamesBoard + the solo clue card): cream pencil-sketch cards, the blue clue card
 * with its number, found count and the green / blue covers of flipped cards. Sketches are generic icons, not deck art.
 */

const ART: LucideIcon[] = [Castle, Bird, Crown, Anchor, Hourglass, Flag, Ship, Cat, Rabbit, Moon, Footprints, Landmark, Tent, Bell, Key, Fish, Snail, Mountain, Rocket, Crown];
const BALL = new Set([1, 4, 7, 10, 13, 17]);

type Kind = "mine" | "theirs";
const COVER: Record<Kind, string> = { mine: "bg-brand-green/85", theirs: "bg-brand-blue/85" };
/* Card, the step it is picked on, the step it flips on, what it turns out to be. */
const FLIPS: { card: number; pick: number; flip: number; kind: Kind }[] = [
  { card: 0, pick: 1, flip: 2, kind: "mine" },
  { card: 19, pick: 3, flip: 4, kind: "mine" },
  { card: 12, pick: 5, flip: 6, kind: "theirs" },
];
const CLUES = [{ word: "Kestrel", n: 2 }, { word: "Harbour", n: 3 }];

function Sketch({ i }: { i: number }) {
  const Icon = ART[i];
  return (
    <span className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_45%,#FDF8EA_0%,#F3E8CC_100%)]">
      <span className="absolute bottom-[5px] left-1/2 h-[6px] w-[26px] -translate-x-1/2 rounded-[50%] bg-[repeating-linear-gradient(135deg,rgba(62,54,43,0.35)_0_0.6px,transparent_0.6px_1.8px)]" />
      <Icon className="relative -mt-1 size-[25px] text-[#3E362B] [filter:drop-shadow(0.6px_0.6px_0_rgba(62,54,43,0.35))]" strokeWidth={1.3} />
      {BALL.has(i) && (
        <svg viewBox="0 0 10 10" className="absolute bottom-[5px] right-[6px] size-[8px]" aria-hidden>
          <circle cx="5" cy="5" r="4.4" fill="#fff" stroke="#2A251E" strokeWidth="0.8" />
          <path d="M5 3 L6.6 4.2 L6 6 H4 L3.4 4.2 Z" fill="#2A251E" />
        </svg>
      )}
    </span>
  );
}

export function Codenames() {
  const s = useLoop(9, 650);
  const clue = s >= 7 ? 1 : 0;
  const flipped = FLIPS.filter((f) => s >= f.flip);
  const picked = FLIPS.find((f) => s === f.pick)?.card ?? (s === 8 ? 6 : null);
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
          <div className="text-[6px] font-black uppercase text-white/60">Clue {clue + 1} of 3</div>
          <div className="mt-[2px] text-[14px] font-black uppercase leading-none">{CLUES[clue].word}</div>
          <div className="mt-[4px] flex items-center gap-1">
            <span className="rounded-[4px] bg-white px-[5px] py-[1px] text-[11px] font-black leading-[14px] text-black">{CLUES[clue].n}</span>
            <span className="text-[7px] font-semibold leading-tight text-white/70">{guessesLeft} {guessesLeft === 1 ? "guess" : "guesses"} left</span>
          </div>
        </motion.div>
        <span className="self-start rounded-full bg-white/10 px-2 py-[3px] text-[8px] font-black uppercase text-white">{found}/8 found</span>
        <span className={cn("h-[12px] text-[9px] font-bold", last?.kind === "mine" ? "text-brand-green" : "text-brand-red-soft")}>{last ? (last.kind === "mine" ? "Ours" : "Rival") : ""}</span>
        <span className="mt-[18px] flex h-[22px] items-center justify-center rounded-full bg-white/[0.06] text-[8px] font-black uppercase text-white/30">I&apos;m done</span>
      </div>

      <div className="absolute grid grid-cols-5 gap-[3px]" style={{ left: 100, top: 14, width: 212 }}>
        {ART.map((_, i) => {
          const f = flipped.find((k) => k.card === i);
          const sel = picked === i;
          return (
            <div key={i} className={cn("relative aspect-square overflow-hidden rounded-[7px] shadow-md shadow-black/30", sel && "ring-[2.5px] ring-white")}>
              <span className={cn("absolute inset-0", f && "scale-90 opacity-60 saturate-50")}><Sketch i={i} /></span>
              {f && (
                <motion.span initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: 0.35 }} className={cn("absolute inset-0 flex items-center justify-center", COVER[f.kind])}>
                  <Shirt className={cn("size-[17px]", f.kind === "mine" ? "text-black/75" : "text-white")} strokeWidth={2.5} />
                </motion.span>
              )}
              {sel && <span className="absolute inset-x-[2px] bottom-[2px] rounded-full bg-brand-green py-[1px] text-center text-[6.5px] font-black uppercase tracking-wide text-black">Flip</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
