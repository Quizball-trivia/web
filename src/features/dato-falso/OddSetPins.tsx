"use client";

/** Odd One Out on the show set: five claims on five podiums under the player they are about. The fake one topples. */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Check } from "lucide-react";
import { motion } from "motion/react";
import { StageLabel } from "@/features/stage/StageLabel";
import { SetPin } from "@/features/stage/set/SetPin";
import { clamp01, drop } from "@/features/stage/set/fx.ease";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { cn } from "@/lib/utils";
import { DfArtwork, DfPortrait } from "./DatoFalsoCard";
import { datoFalsoCopy } from "./datoFalso.copy";
import { toCard, type DatoFalsoServerView } from "./datoFalso.server";

export const POD_GAP = 1.34;
export const POD_Y = 3.05;
const DROP_S = 0.6;
const FALL_S = 0.8;

/** Where a claim stands: shots are aimed at it. */
export const podPoint = (index: number, count = 5) => ({ x: SHOW.x + (index - (count - 1) / 2) * POD_GAP, y: POD_Y });

/** When this card's claims dropped in and when the fake fell (performance.now()/1000), for the podiums below. */
export const oddClock = { drop: -100, fall: -100, fake: -1 };

export function OddSetPins({ view, order, locale, state }: { view: DatoFalsoServerView; order: readonly number[]; locale: string; state: RefObject<ShowState<DatoFalsoServerView>> }) {
  const { current: served } = view;
  const card = useMemo(() => (served ? toCard(served) : null), [served]);
  const reveal = view.reveal && view.reveal.card === view.card ? view.reveal : null;
  const fake = reveal ? reveal.fake : -1;
  const seen = useRef<string | null>(null);
  useEffect(() => {
    const now = performance.now() / 1000;
    const key = `${view.card}`;
    if (card && seen.current !== key) { oddClock.drop = seen.current === null ? -100 : now; seen.current = key; }
    if (fake !== oddClock.fake) { oddClock.fake = fake; oddClock.fall = fake >= 0 ? now : -100; }
    stageBurst(2);
  }, [view.card, card, fake]);
  useEffect(() => () => { Object.assign(oddClock, { drop: -100, fall: -100, fake: -1 }); }, []);
  if (!card || view.phase === "intro") return null;
  const wobble = (now: number) => (state.current.reduced ? 0 : jolt(now, state.current.hits));
  const stamp = datoFalsoCopy(locale).fakeStamp;
  return (
    <>
      <SetPin width={4.6} at={(now, out) => { out.x = SHOW.x + wobble(now); out.y = 5.75; out.z = SHOW.z; return true; }}>
        <motion.div key={card.id} data-odd-subject initial={{ rotateX: -90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="flex h-[150px] w-[368px] items-center gap-4 rounded-[26px] border-[6px] border-brand-yellow bg-gradient-to-b from-blue-900 to-slate-950 px-4 text-white shadow-2xl">
          <DfPortrait src={card.subject.portrait} className="size-[108px] shrink-0 rounded-2xl" />
          <StageLabel keepWords className={cn("h-full flex-1 font-poppins font-black uppercase leading-tight", card.subject.name.length > 16 ? "text-[26px]" : "text-[34px]")}>{card.subject.name}</StageLabel>
        </motion.div>
      </SetPin>
      {card.options.map((option, i) => {
        const at = podPoint(i, card.options.length);
        const isFake = i === fake;
        const gone = view.mine.removed.includes(i) && !reveal;
        const picked = reveal ? reveal.entries.filter((e) => e.pick === i).map((e) => order.indexOf(e.seat)) : view.mine.pick === i ? [0] : [];
        return (
          <SetPin key={`${card.id}-${option.id}`} width={1.26} at={(now, out) => {
            const reduced = state.current.reduced;
            const t = now - oddClock.drop - i * 0.09;
            if (t < 0 && !reduced) return false;
            const k = reduced ? 1 : drop(t / DROP_S);
            const f = isFake ? (reduced ? 1 : clamp01((now - oddClock.fall) / FALL_S)) : 0;
            out.x = at.x + wobble(now) + f * 0.12;
            out.y = at.y + (1 - k) * 6 - f * f * 1.5;
            out.z = SHOW.z + 0.5 + f * 0.9;
            out.roll = -f * 0.42;
            out.o = gone ? 0.25 : 1;
            return true;
          }}>
            <div data-odd-option={isFake ? "fake" : reveal ? "true" : "open"} className={cn("relative flex size-[132px] flex-col items-center justify-center gap-1 rounded-[26px] border-[6px] bg-white p-2 text-center shadow-2xl",
              isFake ? "border-brand-red" : reveal ? "border-brand-green" : picked.length ? "border-brand-yellow" : "border-slate-300")}>
              <DfArtwork art={option.art} className={option.art.kind === "text" ? "size-9" : option.label.length > 14 ? "h-[48px] w-[84px]" : "h-[66px] w-[84px]"} />
              <StageLabel className={cn("w-full flex-1 font-poppins font-black leading-tight text-slate-950", option.label.length > 14 ? "text-[12px]" : "text-[15px]")}>{option.label}</StageLabel>
              {reveal && !isFake && <span className="absolute -right-3 -top-3 flex size-9 items-center justify-center rounded-full bg-brand-green text-white"><Check className="size-6" strokeWidth={4} /></span>}
              {isFake && <motion.span initial={{ scale: 2.4, opacity: 0, rotate: -18 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ type: "spring", stiffness: 420, damping: 17, delay: 0.1 }} className="absolute inset-x-[-14px] top-1/2 -translate-y-1/2 rounded-lg border-4 border-white bg-brand-red px-1 py-1 font-poppins text-[22px] font-black uppercase leading-none text-white">{stamp}</motion.span>}
              {reveal && picked.length > 0 && <span className="absolute -bottom-4 flex gap-1">{picked.map((p) => <span key={p} className={cn("size-7 rounded-full border-4 border-white", p === 0 ? "bg-brand-green" : "bg-brand-blue")} />)}</span>}
            </div>
          </SetPin>
        );
      })}
    </>
  );
}
