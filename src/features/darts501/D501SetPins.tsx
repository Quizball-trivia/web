"use client";

/** Darts on the show set: the leg's footballs stuck in the giant board, the newest with what it scored. Yours ringed green, the rival's red. */

import type { RefObject } from "react";
import { motion } from "motion/react";
import { SetPin } from "@/features/stage/set/SetPin";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { cn } from "@/lib/utils";
import { dartLanding } from "./d501.stage";
import type { Dart, D501View } from "./d501.view";

/** The giant board's radius. */
export const DISC_R = 2.5;
const BALLS_SHOWN = 14;

export function dartPoint(dart: Pick<Dart, "id" | "verdict" | "stat">): { x: number; y: number } | null {
  const at = dartLanding(dart);
  return at && { x: SHOW.x + at.x * DISC_R, y: SHOW.y + at.y * DISC_R };
}

export function D501SetPins({ view, order, state, balls }: { view: D501View; order: readonly number[]; state: RefObject<ShowState<D501View>>; balls: readonly string[] }) {
  const stuck = view.darts.filter((d) => dartLanding(d)?.fate === "stick").slice(-BALLS_SHOWN);
  return (
    <>
      {stuck.map((d, i) => {
        const at = dartPoint(d)!;
        const mine = order.indexOf(d.by) === 0;
        const newest = i === stuck.length - 1;
        return (
          <SetPin key={`${view.leg}-${d.id}`} width={newest ? 0.92 : 0.7} at={(now, out) => { out.x = at.x + (state.current.reduced ? 0 : jolt(now, state.current.hits)); out.y = at.y; out.z = SHOW.z + 0.35; out.o = newest ? 1 : 0.8; return true; }}>
            <motion.div data-set-ball={d.id} initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 14 }} className={cn("relative size-16 rounded-full ring-[5px]", mine ? "ring-brand-green" : "ring-brand-red-soft")}>
              {/* eslint-disable-next-line @next/next/no-img-element -- the ball skins are static art */}
              <img src={balls[Math.max(0, order.indexOf(d.by))]} alt="" className="size-full rounded-full object-cover" />
              {newest && (
                <motion.span initial={{ opacity: 0, y: 16, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn("absolute -top-9 left-1/2 -translate-x-1/2 rounded-full px-2.5 font-poppins text-2xl font-black tabular-nums text-white shadow-lg", mine ? "bg-brand-green text-play-ink" : "bg-tictactoe")}>{d.stat ?? 0}</motion.span>
              )}
            </motion.div>
          </SetPin>
        );
      })}
    </>
  );
}
