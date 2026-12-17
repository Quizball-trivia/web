"use client";

/** Career Path on the show set: the club crests along the road, and the mystery player's card at the end of it. */

import { useEffect, useRef, type RefObject } from "react";
import { motion } from "motion/react";
import { SetPin } from "@/features/stage/set/SetPin";
import { drop } from "@/features/stage/set/fx.ease";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { CareerChip } from "@/features/weekend-league/gauntlet/RoundViews";
import { cn } from "@/lib/utils";

export interface CareerSetView {
  index: number; total: number; clubs: ReadonlyArray<{ label: string; matchName: string }>;
  /** The player, once the guess is judged. */
  answer: string | null; correct: boolean; score: number; deadline: string | null;
  /** Against someone: your rival named him first. */
  rival?: boolean;
}

export const CARD = { x: SHOW.x, y: 6.1, w: 3.7, h: 1.6 } as const;
const PER_ROW = 5;
const ROAD_W = 5.4;

/** The road: rows of at most five, read left to right and back again, so each club sits next to the one before it. */
export function roadPoints(count: number): Array<{ x: number; y: number; s: number }> {
  const rows = Math.max(1, Math.ceil(count / PER_ROW));
  const per = Math.ceil(count / rows);
  const pitch = rows === 1 ? 0 : rows === 2 ? 1.75 : 1.2;
  const s = rows > 2 ? 0.74 : per <= 3 ? (rows === 1 ? 1.65 : 1.3) : per === 4 ? 1.25 : 1;
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / per);
    const inRow = row === rows - 1 ? count - row * per : per;
    const col = i - row * per;
    const step = per > 1 ? ROAD_W / per : 0;
    const x = (col - (per - 1) / 2) * step;
    return { x: SHOW.x + (inRow < per && rows === 1 ? (col - (inRow - 1) / 2) * step : row % 2 ? -x : x), y: 3.2 + ((rows - 1) / 2 - row) * pitch, s };
  });
}

/** When this career's road was laid (performance.now()/1000), for the 3D line between the crests. */
export const roadClock = { at: -100 };
export const ROAD_STEP_S = 0.22;

export function CareerSetPins({ view, state }: { view: CareerSetView; order: readonly number[]; state: RefObject<ShowState<CareerSetView>> }) {
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (seen.current !== view.index) { roadClock.at = performance.now() / 1000; seen.current = view.index; }
    stageBurst(3);
  }, [view.index, view.answer]);
  const wobble = (now: number) => (state.current.reduced ? 0 : jolt(now, state.current.hits));
  const points = roadPoints(view.clubs.length);
  return (
    <>
      <SetPin width={CARD.w} at={(now, out) => { out.x = CARD.x + wobble(now); out.y = CARD.y; out.z = SHOW.z + 0.3; return true; }}>
        <motion.div key={`${view.index}-${view.answer !== null}`} data-career-card={view.answer === null ? "hidden" : view.correct ? "right" : view.rival ? "rival" : "wrong"} initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} transition={{ type: "spring", stiffness: 240, damping: 16 }}
          className={cn("flex h-[160px] w-[370px] items-center justify-center rounded-[28px] border-[7px] px-4 text-center font-poppins font-black uppercase leading-[1.05] shadow-2xl",
            view.answer === null ? "border-brand-yellow bg-gradient-to-b from-blue-800 to-slate-950 text-[110px] text-brand-yellow" : cn("text-white", view.correct ? "border-white bg-brand-green" : view.rival ? "border-white bg-brand-blue" : "border-brand-red bg-slate-950", view.answer.length > 16 ? "text-[34px]" : "text-[44px]"))}>
          <span className="max-w-full break-words">{view.answer ?? "?"}</span>
        </motion.div>
      </SetPin>
      {view.clubs.map((club, i) => (
        <SetPin key={`${view.index}-${i}`} width={1.02} at={(now, out) => {
          const t = now - roadClock.at - i * ROAD_STEP_S;
          if (t < 0 && !state.current.reduced) return false;
          const k = state.current.reduced ? 1 : drop(t / 0.5);
          out.x = points[i].x + wobble(now); out.y = points[i].y + (1 - k) * 3; out.z = SHOW.z + 0.45; out.s = points[i].s;
          return true;
        }}>
          <div data-career-club className="flex h-[128px] w-[102px] flex-col items-center justify-center rounded-[20px] border-4 border-white/80 bg-slate-950 px-1 text-white shadow-2xl [&>span>span:first-child]:!size-[66px] [&>span>span:last-child]:!text-[11px] [&>span>span:last-child]:!text-white [&>span]:!w-full">
            <CareerChip item={club} />
          </div>
        </SetPin>
      ))}
    </>
  );
}
