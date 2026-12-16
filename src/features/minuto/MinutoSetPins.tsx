"use client";

/** What Minute on the show set: the readout in the giant clock, and at the reveal each guess pinned at its minute. */

import { useEffect, type RefObject } from "react";
import { motion } from "motion/react";
import type { MinutoDuelView } from "@/features/duel/duel.views";
import { SetPin } from "@/features/stage/set/SetPin";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { cn } from "@/lib/utils";
import { formatMinute } from "./minuto.logic";

export const CLOCK_R = 2.55;
/** Once round is a 90-minute match; extra time goes round again, on the inside. */
export const minuteAngle = (minute: number) => Math.PI / 2 - (Math.min(minute, 130) / 90) * Math.PI * 2;
export function minutePoint(minute: number, r = CLOCK_R): { x: number; y: number } {
  const a = minuteAngle(minute);
  return { x: SHOW.x + Math.cos(a) * r, y: SHOW.y + Math.sin(a) * r };
}

/** When the hand set off for the answer (performance.now()/1000), for the 3D hand. */
export const handClock = { at: -100, to: null as number | null, round: -1 };

export function MinutoSetPins({ view, order, state }: { view: MinutoDuelView; order: readonly number[]; state: RefObject<ShowState<MinutoDuelView>> }) {
  const answer = view.phase === "guess" ? null : view.settled?.answer ?? null;
  const to = answer ? answer.base + answer.added : null;
  useEffect(() => {
    if (handClock.to !== to || handClock.round !== view.round) Object.assign(handClock, { at: performance.now() / 1000, to, round: view.round });
    stageBurst(2);
  }, [to, view.round]);
  useEffect(() => () => { Object.assign(handClock, { at: -100, to: null, round: -1 }); }, []);
  const wobble = (now: number) => (state.current.reduced ? 0 : jolt(now, state.current.hits));
  return (
    <>
      <SetPin width={1.9} at={(now, out) => { out.x = SHOW.x + wobble(now); out.y = SHOW.y - 1.05; out.z = SHOW.z + 0.5; return true; }}>
        <motion.div key={answer ? `a${view.round}` : `q${view.round}`} data-minute-readout initial={{ scale: 0.5, rotateX: -90 }} animate={{ scale: 1, rotateX: 0 }} transition={{ type: "spring", stiffness: 320, damping: 15, delay: answer ? 0.5 : 0 }}
          className={cn("flex h-[78px] w-[190px] items-center justify-center rounded-2xl border-4 font-poppins font-black tabular-nums shadow-2xl", answer ? "border-brand-yellow bg-brand-yellow text-black" : "border-white/30 bg-slate-950 text-brand-yellow", answer && answer.added > 0 ? "text-[42px]" : "text-[54px]")}>
          {answer ? formatMinute(answer) : "?'"}
        </motion.div>
      </SetPin>
      {answer && view.settled?.guesses.map((guess, seat) => {
        const index = order.indexOf(seat);
        if (guess === null || index < 0) return null;
        // Two guesses on the same minute stand one in front of the other, not on top.
        const other = view.settled!.guesses[seat === 0 ? 1 : 0];
        const at = minutePoint(guess, CLOCK_R + (other !== null && Math.abs(other - guess) < 5 && index === 1 ? 0.95 : 0.05));
        return (
          <SetPin key={`${view.round}-${seat}`} width={1.05} at={(now, out) => { out.x = at.x + wobble(now); out.y = at.y; out.z = SHOW.z + 0.6; return true; }}>
            <motion.div data-minute-guess={index} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 14, delay: 0.1 + index * 0.15 }}
              className={cn("flex size-[104px] items-center justify-center rounded-full border-[6px] border-white font-poppins text-[40px] font-black tabular-nums text-white shadow-2xl", index === 0 ? "bg-brand-green" : "bg-brand-blue")}>{guess}</motion.div>
          </SetPin>
        );
      })}
    </>
  );
}
