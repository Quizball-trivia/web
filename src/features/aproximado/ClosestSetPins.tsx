"use client";

/** Closest Wins on the show set: the big number over the scale, and each guess hanging where it landed. */

import { useEffect, useRef, useState, type RefObject } from "react";
import { motion } from "motion/react";
import { SetPin } from "@/features/stage/set/SetPin";
import { clamp01, easeInOut } from "@/features/stage/set/fx.ease";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { cn } from "@/lib/utils";
import { displayUnit, formatValue } from "./aproximado.copy";
import { onScale, type ClosestSetView } from "./closest.view";

export const SCALE_Y = 3.25;
export const SCALE_HALF = 2.75;
export const SWEEP_S = 1.3;
/** Where a value stands on the scale: shots are aimed at the answer's needle. */
export const scalePoint = (value: number, scale: { lo: number; hi: number }) => ({ x: SHOW.x - SCALE_HALF + onScale(value, scale) * SCALE_HALF * 2, y: SCALE_Y });

/** The needle's run to the answer (performance.now()/1000), for the 3D scale. */
export const needleClock = { at: -100, to: null as number | null };

/** The answer counted up from the scale's start while the needle runs. */
function CountUp({ view, locale, reduced }: { view: ClosestSetView; locale: string; reduced: boolean }) {
  const { answer, scale, precision } = view;
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    if (answer === null || !scale || reduced) return;
    const from = performance.now();
    // A scale may reach below zero around a small number; nobody scored minus three goals.
    const start = answer >= 0 ? Math.max(0, scale.lo) : scale.lo;
    let frame = 0;
    const tick = () => {
      const k = clamp01((performance.now() - from) / (SWEEP_S * 1000));
      setShown(k >= 1 ? answer : start + (answer - start) * easeInOut(k));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [answer, scale, reduced]);
  const value = reduced ? answer : shown;
  return <>{value === null ? "…" : formatValue(value, "", precision, locale, view.unit !== "")}</>;
}

export function ClosestSetPins({ view, order, locale, state }: { view: ClosestSetView; order: readonly number[]; locale: string; state: RefObject<ShowState<ClosestSetView>> }) {
  const scale = view.scale;
  const { answer } = view;
  const to = answer !== null && scale ? onScale(answer, scale) : null;
  const seen = useRef<string | null>(null);
  const key = `${view.round}:${to}`;
  useEffect(() => {
    if (seen.current !== key) { Object.assign(needleClock, { at: seen.current === null && to !== null ? -100 : performance.now() / 1000, to }); seen.current = key; }
    stageBurst(2);
  }, [key, to]);
  useEffect(() => () => { Object.assign(needleClock, { at: -100, to: null }); }, []);
  if (view.phase === "wait") return null;
  const wobble = (now: number) => (state.current.reduced ? 0 : jolt(now, state.current.hits));
  const alone = view.scores.length === 1;
  const mine = view.marks.find((m) => m.seat === view.mySeat);
  const text = answer === null && alone && mine ? formatValue(mine.value, "", view.precision, locale, view.unit !== "") : "?";
  const long = (answer !== null ? formatValue(answer, "", view.precision, locale, view.unit !== "") : text).length;
  const unit = displayUnit(view.unit, locale);
  return (
    <>
      <SetPin width={5} at={(now, out) => { out.x = SHOW.x + wobble(now); out.y = 5.86; out.z = SHOW.z + 0.45; return true; }}>
        <motion.div key={`${view.round}-${answer !== null}`} data-closest-readout initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 340, damping: 16 }} className="flex h-[168px] w-[420px] flex-col items-center justify-center text-center font-poppins font-black">
          <span className={cn("leading-none tabular-nums", answer !== null ? "text-brand-yellow" : "text-white", long > 9 ? "text-[58px]" : long > 5 ? "text-[78px]" : "text-[104px]")}>
            {answer !== null ? <CountUp key={key} view={view} locale={locale} reduced={state.current.reduced} /> : text}
          </span>
          {unit && <span className="mt-1.5 text-[22px] uppercase leading-none text-white/75">{unit}</span>}
        </motion.div>
      </SetPin>
      {scale && view.marks.map((m) => {
        // Group results list every guess below. Pin the viewer and the best rival on the narrow rail.
        if (order.length > 2 && m.seat !== view.mySeat && m.seat !== view.winners.find(s => s !== view.mySeat)) return null;
        const index = order.indexOf(m.seat);
        if (index < 0) return null;
        // Guesses close together hang at two heights.
        const at = scalePoint(m.value, scale);
        const crowded = view.marks.some((o) => o.seat !== m.seat && Math.abs(scalePoint(o.value, scale).x - at.x) < 1.7);
        const low = crowded && index !== 0;
        return (
          <SetPin key={`${view.round}-${m.seat}`} width={1.5} at={(now, out) => { out.x = at.x + wobble(now); out.y = SCALE_Y - (low ? 1.55 : 0.85); out.z = SHOW.z + 0.7 + (low ? 0 : 0.1); return true; }}>
            <motion.div data-closest-guess={index} initial={alone ? false : { scale: 0, y: -40 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 15, delay: alone ? 0 : 0.1 + index * 0.15 }} className="flex w-[150px] flex-col items-center font-poppins">
              <span aria-hidden className={cn("h-0 w-0 border-x-[16px] border-b-[18px] border-x-transparent", index === 0 ? "border-b-brand-green" : "border-b-brand-blue")} />
              <span className={cn("max-w-[150px] truncate rounded-2xl border-4 border-white px-3 py-1.5 font-black leading-none tabular-nums text-white shadow-2xl", index === 0 ? "bg-brand-green" : "bg-brand-blue", formatValue(m.value, "", view.precision, locale, view.unit !== "").length > 6 ? "text-[24px]" : "text-[36px]")}>{formatValue(m.value, "", view.precision, locale, view.unit !== "")}</span>
            </motion.div>
          </SetPin>
        );
      })}
    </>
  );
}
