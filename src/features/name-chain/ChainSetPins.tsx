"use client";

/** Name Chain on the show set: the name the chain hangs on, under the giant letter it passes on. */

import { useEffect, useRef, type RefObject } from "react";
import { motion } from "motion/react";
import { SetPin } from "@/features/stage/set/SetPin";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { cn } from "@/lib/utils";
import { Lettered } from "./Lettered";
import type { NameChainView } from "./nameChain.view";

/** Where the letter cube hangs: shots are aimed at it. */
export const CUBE = { x: SHOW.x, y: 4.15, z: SHOW.z, size: 2.3 } as const;

/** When the cube last took a new letter and when the chain last broke (performance.now()/1000), for the 3D chain. */
export const chainClock = { spin: -100, snap: -100, broken: false };

export function ChainSetPins({ view, order, state }: { view: NameChainView; order: readonly number[]; state: RefObject<ShowState<NameChainView>> }) {
  const broken = view.ended !== null && (view.phase === "roundEnd" || view.phase === "over");
  const key = `${view.round}:${view.chain.length}:${view.letter}`;
  const seen = useRef<string | null>(null);
  useEffect(() => {
    const now = performance.now() / 1000;
    if (seen.current !== null && seen.current !== key) chainClock.spin = now;
    if (broken !== chainClock.broken) { chainClock.broken = broken; chainClock.snap = seen.current === null ? -100 : now; }
    seen.current = key;
    stageBurst(1.8);
  }, [key, broken]);
  useEffect(() => () => { Object.assign(chainClock, { spin: -100, snap: -100, broken: false }); }, []);
  const current = view.chain.at(-1);
  if (!current || view.phase === "intro") return null;
  const seat = current.by === null ? -1 : order.indexOf(current.by);
  return (
    <SetPin width={5.4} at={(now, out) => { out.x = SHOW.x + (state.current.reduced ? 0 : jolt(now, state.current.hits)); out.y = broken ? 4.3 : 2.05; out.z = SHOW.z + 1.2; return true; }}>
      <motion.div key={`${view.chain.length}-${current.name}`} initial={{ scale: 0.4, y: -60, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 19 }} className="flex w-[440px] justify-center">
        <span data-chain-name={seat} className={cn("max-w-full rounded-2xl border-4 px-5 py-1.5 text-center font-black uppercase leading-tight text-white shadow-2xl", current.game.length > 13 ? "text-[30px]" : "text-[42px]",
          broken ? "border-brand-red bg-slate-900" : seat === 0 ? "border-brand-green bg-slate-950" : seat === 1 ? "border-brand-blue bg-slate-950" : "border-white/40 bg-slate-950")}>
          <Lettered name={current.game} />
        </span>
      </motion.div>
    </SetPin>
  );
}
