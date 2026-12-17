"use client";

/** Countdown on the show set: the seconds in the giant clock, and every answer found on its own tile under it. */

import { useEffect, useRef, type RefObject } from "react";
import { motion } from "motion/react";
import { StageLabel } from "@/features/stage/StageLabel";
import { SetPin } from "@/features/stage/set/SetPin";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { cn } from "@/lib/utils";

export interface CountdownSetView {
  round: number; rounds: number; found: readonly string[];
  /** Against someone: who took each answer, in `found`'s order (0 you, 1 your rival). Absent: all yours. */
  by?: readonly number[];
  score: number; deadline: string | null; seconds: number; total: number;
}

export const CLOCK = { x: SHOW.x, y: 5.75, r: 1.35 } as const;
export const TILES = 8;
const COLS = 2;
/** Which tile an answer takes: past the eighth they start over, so the newest is always up there. */
export const tileOf = (index: number) => index % TILES;
export const tilePoint = (tile: number) => ({ x: SHOW.x + (tile % COLS === 0 ? -1.42 : 1.42), y: 3.75 - Math.floor(tile / COLS) * 0.74 });

/** When each tile was last filled (performance.now()/1000), for the 3D tiles. */
export const tileClock = { lit: Array.from({ length: TILES }, () => -100) };

export function CountdownSetPins({ view, state }: { view: CountdownSetView; order: readonly number[]; state: RefObject<ShowState<CountdownSetView>> }) {
  const count = view.found.length;
  const seen = useRef<{ round: number; count: number } | null>(null);
  useEffect(() => {
    if (seen.current && seen.current.round === view.round && count > seen.current.count) tileClock.lit[tileOf(count - 1)] = performance.now() / 1000;
    seen.current = { round: view.round, count };
    stageBurst(1.2);
  }, [count, view.round]);
  const wobble = (now: number) => (state.current.reduced ? 0 : jolt(now, state.current.hits));
  const hurry = view.seconds <= 10;
  return (
    <>
      <SetPin width={2} at={(now, out) => { out.x = CLOCK.x + wobble(now); out.y = CLOCK.y; out.z = SHOW.z + 0.4; return true; }}>
        <motion.div key={hurry ? view.seconds : "calm"} data-countdown-clock initial={hurry ? { scale: 1.35 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 16 }}
          className={cn("flex size-[190px] items-center justify-center font-poppins text-[104px] font-black leading-none tabular-nums", hurry ? "text-brand-red-light" : "text-white")}>{view.seconds}</motion.div>
      </SetPin>
      {Array.from({ length: Math.min(TILES, count) }, (_, i) => count - 1 - i).map((index) => {
        const tile = tileOf(index);
        const at = tilePoint(tile);
        const name = view.found[index];
        const rival = view.by?.[index] === 1;
        return (
          <SetPin key={`${view.round}-${index}`} width={2.62} at={(now, out) => { out.x = at.x + wobble(now); out.y = at.y; out.z = SHOW.z + 0.45; return true; }}>
            <motion.div data-countdown-tile initial={{ rotateX: -90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 320, damping: 16 }} data-countdown-by={rival ? "rival" : "you"} className="flex h-[62px] w-[262px] items-center justify-center px-3">
              <StageLabel className={cn("h-full w-full font-poppins font-black uppercase leading-tight text-white", name.length > 16 ? "text-[19px]" : name.length > 11 ? "text-[24px]" : "text-[30px]")}>{name}</StageLabel>
            </motion.div>
          </SetPin>
        );
      })}
    </>
  );
}
