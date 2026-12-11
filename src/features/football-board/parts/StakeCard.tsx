"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";
import { ART } from "../board.art";
import type { Challenge } from "../board.rules";
import { poppins, ranked } from "../board.style";

/** Double up, before the question shows: you only see what kind of card it is. Same look as the question. */
export function StakeCard({ copy, kind, win, loss, points, canDouble = true, onStake }: { copy: BoardCopy; kind: Challenge["kind"]; win: number; loss: number; points: number; canDouble?: boolean; onStake: (double: boolean) => void }) {
  return (
    <motion.section aria-label={copy.stakeTitle} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: "easeOut" }} className="grid gap-2.5">
      <div className={cn(ranked.pill, "min-h-[44px] px-4 py-2 text-xs font-black uppercase sm:text-sm")} style={poppins}>{copy.stakeTitle}</div>
      <div className={cn(ranked.prompt, "gap-3 py-4")}>
        <img src={`${ART}/card-back.webp`} alt="" aria-hidden className="w-14 shrink-0 -rotate-6" />
        <span className="min-w-0">
          <span className="block text-xl font-black text-brand-yellow" style={poppins}>{copy.cardKinds[kind]}</span>
          <span className="mt-0.5 block text-xs font-semibold text-white/75">{copy.stakeHelp}</span>
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => onStake(false)} className={cn(ranked.answer, "text-sm font-bold")} style={poppins}>{copy.stakeNormal(win, loss, points)}</button>
        <button type="button" disabled={!canDouble} onClick={() => onStake(true)} className={cn(ranked.answer, "border-brand-yellow bg-brand-yellow text-sm font-black text-black disabled:opacity-40")} style={poppins}>
          {copy.stakeDouble(win * 2, loss * 2, points * 2)}{!canDouble && <span className="block text-[10px] normal-case">{copy.cantAfford}</span>}
        </button>
      </div>
    </motion.section>
  );
}
