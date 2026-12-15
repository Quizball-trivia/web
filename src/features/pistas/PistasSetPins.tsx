"use client";

/** Football Clues on the show set: the mystery player's card. It hides who it is until someone gets it, then turns over. */

import { useEffect, useRef, type RefObject } from "react";
import { CalendarDays, Footprints, Globe2, Lightbulb, Shirt } from "lucide-react";
import { motion } from "motion/react";
import type { PistasDuelClue, PistasDuelView } from "@/features/duel/duel.views";
import { SetPin } from "@/features/stage/set/SetPin";
import { easeInOut } from "@/features/stage/set/fx.ease";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { cn } from "@/lib/utils";

export const CARD_W = 3.1;
export const CARD_H = 4.5;
const FLIP_S = 0.75;
const NOD_S = 0.6;

/** When the card last turned over and last got a new clue (performance.now()/1000), for the pins and the 3D frame alike. */
export const cardClock = { flip: -100, nod: -100, open: false };

/** The card's turn about its upright axis: face down until the answer, with a shiver on each new clue. */
export function cardYaw(now: number, reduced: boolean): number {
  if (reduced) return cardClock.open ? Math.PI : 0;
  const nod = now - cardClock.nod;
  const shiver = nod > 0 && nod < NOD_S ? Math.sin((nod / NOD_S) * Math.PI * 3) * 0.28 * (1 - nod / NOD_S) : 0;
  const turn = cardClock.open ? easeInOut((now - cardClock.flip) / FLIP_S) * Math.PI : 0;
  return turn + shiver;
}

const ICONS = { confed: Globe2, position: Shirt, foot: Footprints, decade: CalendarDays, fact: Lightbulb } as const;

export function PistasSetPins({ view, order, state }: { view: PistasDuelView; order: readonly number[]; state: RefObject<ShowState<PistasDuelView>> }) {
  const open = view.settled !== null;
  const seen = useRef<string | null>(null);
  useEffect(() => {
    const now = performance.now() / 1000;
    if (open !== cardClock.open) { cardClock.open = open; cardClock.flip = seen.current === null ? -100 : now; }
    const key = `${view.round}:${view.clues.length}`;
    if (seen.current !== null && key !== seen.current && !open) cardClock.nod = now;
    seen.current = key;
    stageBurst(1.2);
  }, [open, view.round, view.clues.length]);
  useEffect(() => () => { cardClock.open = false; cardClock.flip = -100; cardClock.nod = -100; }, []);

  const place = (side: "front" | "back") => (now: number, out: { x: number; y: number; z: number; yaw: number }) => {
    const s = state.current;
    const yaw = cardYaw(now, s.reduced);
    out.x = SHOW.x + (s.reduced ? 0 : jolt(now, s.hits));
    out.y = SHOW.y;
    out.z = SHOW.z + 0.1;
    out.yaw = side === "front" ? yaw : yaw - Math.PI;
    return side === "front" ? Math.cos(yaw) > 0 : Math.cos(yaw) <= 0;
  };
  const winner = view.settled?.winner ?? null;
  const tone = winner === null ? "from-slate-600 to-slate-900" : order.indexOf(winner) === 0 ? "from-brand-green-light to-brand-green-deep" : "from-blue-500 to-brand-blue";
  return (
    <>
      <SetPin at={place("front")} width={CARD_W}>
        <div data-mystery-card="front" className="relative flex h-[378px] w-[260px] flex-col items-center overflow-hidden rounded-[26px] border-[6px] border-brand-yellow bg-gradient-to-b from-blue-900 to-slate-950 text-white">
          <motion.span key={view.pointsInPlay} initial={{ scale: 1.8, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 420, damping: 15 }} className="absolute left-3 top-3 z-10 flex size-[76px] items-center justify-center rounded-full bg-brand-yellow font-poppins text-[40px] font-black tabular-nums text-black shadow-lg">{view.pointsInPlay}</motion.span>
          <svg viewBox="0 0 200 220" className="mt-6 h-[252px]" aria-hidden>
            <path d="M100 18c-25 0-40 19-40 44 0 17 7 33 19 41v13c0 5-4 8-9 10l-33 13c-14 6-22 19-22 35v46h170v-46c0-16-8-29-22-35l-33-13c-5-2-9-5-9-10v-13c12-8 19-24 19-41 0-25-15-44-40-44z" fill="#060c1e" />
            <text x="100" y="98" textAnchor="middle" fontSize="72" fontWeight="900" fill="#FFE500" fontFamily="Poppins, sans-serif">?</text>
          </svg>
          <span className="absolute inset-x-3 bottom-3 flex flex-wrap justify-center gap-1.5">
            {view.clues.map((clue: PistasDuelClue, i) => {
              const Icon = ICONS[clue.kind] ?? Lightbulb;
              return <motion.span key={`${view.round}-${i}`} initial={{ scale: 0, y: -30 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 17 }} className={cn("flex size-9 items-center justify-center rounded-xl", i === view.clues.length - 1 ? "bg-brand-yellow text-black" : "bg-white/20")}><Icon className="size-5" /></motion.span>;
            })}
          </span>
        </div>
      </SetPin>
      <SetPin at={place("back")} width={CARD_W}>
        <div data-mystery-card="back" className={cn("flex h-[378px] w-[260px] flex-col items-center justify-center gap-4 overflow-hidden rounded-[26px] border-[6px] border-brand-yellow bg-gradient-to-b px-3 text-center text-white", tone)}>
          {view.settled && (
            <>
              <svg viewBox="0 0 200 220" className="h-[170px]" aria-hidden><path d="M100 18c-25 0-40 19-40 44 0 17 7 33 19 41v13c0 5-4 8-9 10l-33 13c-14 6-22 19-22 35v46h170v-46c0-16-8-29-22-35l-33-13c-5-2-9-5-9-10v-13c12-8 19-24 19-41 0-25-15-44-40-44z" fill="rgba(255,255,255,0.92)" /></svg>
              <span className={cn("w-full break-words font-poppins font-black uppercase leading-[1.05]", view.settled.answer.length > 16 ? "text-[25px]" : "text-[33px]")}>{view.settled.answer}</span>
            </>
          )}
        </div>
      </SetPin>
    </>
  );
}
