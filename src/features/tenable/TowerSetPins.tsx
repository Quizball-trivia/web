"use client";

/** Tenable on the show set: what each floor of the tower says. Its light is the 3D floor behind it. */

import { useEffect, useRef, type RefObject } from "react";
import { motion } from "motion/react";
import { StageLabel } from "@/features/stage/StageLabel";
import { SetPin } from "@/features/stage/set/SetPin";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { cn } from "@/lib/utils";
import type { TenableView } from "./tenable.view";

export const FLOOR_W = 4.7;
export const FLOOR_PITCH = 0.565;
const FLOORS = 10;
const BOTTOM_Y = 1.55;

/** Where a rank sits: #1 at the top. Shots are aimed at it. */
export const floorPoint = (rank: number) => ({ x: SHOW.x, y: BOTTOM_Y + (FLOORS - rank) * FLOOR_PITCH });

/** When each floor was last lit (performance.now()/1000), for the lift running up the tower. */
export const towerClock = { lit: -100, rank: 0 };

export function TowerSetPins({ view, order, state }: { view: TenableView; order: readonly number[]; state: RefObject<ShowState<TenableView>> }) {
  const found = view.slots.filter((s) => s.name !== null && !s.missed).map((s) => s.rank).join(",");
  const before = useRef<string | null>(null);
  useEffect(() => {
    const had = new Set((before.current ?? "").split(","));
    const fresh = before.current === null ? undefined : found.split(",").find((r) => r && !had.has(r));
    if (fresh) Object.assign(towerClock, { lit: performance.now() / 1000, rank: Number(fresh) });
    before.current = found;
    stageBurst(2);
  }, [found]);
  if (view.phase === "intro") return null;
  return (
    <SetPin width={FLOOR_W} at={(now, out) => { out.x = SHOW.x + (state.current.reduced ? 0 : jolt(now, state.current.hits)); out.y = BOTTOM_Y + ((FLOORS - 1) / 2) * FLOOR_PITCH; out.z = SHOW.z + 0.62; return true; }}>
      <ol key={view.list} className="flex w-[470px] flex-col" data-tower>
        {view.slots.map((slot) => {
          const shown = slot.name !== null;
          const seat = shown && !slot.missed && slot.by !== null ? order.indexOf(slot.by) : -1;
          return (
            <li key={slot.rank} data-floor={slot.missed ? "missed" : shown ? "found" : "hidden"} className="flex h-[56.5px] items-center gap-3 px-4 font-poppins font-black text-white">
              <span className={cn("w-12 shrink-0 text-center text-[32px] tabular-nums leading-none", seat >= 0 ? "text-white" : "text-brand-yellow")}>{slot.rank}</span>
              {shown ? (
                <motion.span initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 320, damping: 20 }} className={cn("h-full min-w-0 flex-1 uppercase leading-tight", slot.missed ? "text-[23px] text-white/60" : slot.name!.length > 18 ? "text-[23px]" : "text-[28px]")}><StageLabel className="h-full w-full">{slot.name!}</StageLabel></motion.span>
              ) : <span aria-hidden className="flex-1 text-[26px] tracking-[0.5em] text-white/25">•••••</span>}
            </li>
          );
        })}
      </ol>
    </SetPin>
  );
}
