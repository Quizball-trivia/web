"use client";

/** Football Minesweeper on the show set: the sixteen faces as a wall of tiles. A fit lights its tile, a mine blows it up. */

/* eslint-disable @next/next/no-img-element -- the same portraits the board shows, already sized */
import { useState, type RefObject } from "react";
import { Bomb, Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { BuscaminasDuelView } from "@/features/duel/duel.views";
import { SetPin } from "@/features/stage/set/SetPin";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { cn } from "@/lib/utils";

export const WALL_W = 5.3;
export const WALL_H = 5.3;
const COLS = 4;

/** Where a tile hangs on the wall: shots are aimed at it. */
export function tilePoint(index: number, count: number): { x: number; y: number } {
  const rows = Math.max(1, Math.ceil(count / COLS));
  return { x: SHOW.x + ((index % COLS) + 0.5 - COLS / 2) * (WALL_W / COLS), y: SHOW.y + (rows / 2 - 0.5 - Math.floor(index / COLS)) * (WALL_H / rows) };
}

type Card = BuscaminasDuelView["cards"][number];

function Tile({ card, mine, reduced }: { card: Card; mine: boolean; reduced: boolean }) {
  const [failed, setFailed] = useState(false);
  const boom = card.pick !== null && card.fits === false;
  const good = card.pick !== null && card.fits !== false;
  const shown = card.pick === null && card.fits !== null;
  return (
    <motion.div data-mine-tile={boom ? "mine" : good ? "fit" : "closed"}
      initial={false} animate={reduced ? {} : good ? { rotateY: 360, scale: [1, 1.16, 1] } : boom ? { rotate: [0, -8, 7, -5, 3, 0], scale: [1, 1.3, 1] } : { rotateY: 0, scale: 1 }} transition={{ duration: 0.6 }}
      className={cn("relative size-full overflow-hidden rounded-2xl border-4 bg-slate-900 text-white",
        boom ? "border-brand-red" : good ? (mine ? "border-brand-green" : "border-brand-red-soft") : shown ? (card.fits ? "border-dashed border-brand-green/70" : "border-brand-red/70") : "border-slate-500/70", shown && "opacity-60")}>
      {failed
        ? <span className="flex size-full items-center justify-center font-poppins text-2xl font-black text-white/70">{card.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2)}</span>
        : <img src={card.img} alt="" draggable={false} onError={() => setFailed(true)} className={cn("size-full object-cover object-top", boom && "brightness-50 saturate-0")} />}
      {good && <span className={cn("absolute inset-x-0 bottom-0 flex justify-center py-0.5", mine ? "bg-brand-green text-play-ink" : "bg-tictactoe")}><Check className="size-6" strokeWidth={4} /></span>}
      {(boom || (shown && card.fits === false)) && <span className="absolute inset-0 flex items-center justify-center bg-brand-red/50"><Bomb className="size-14" strokeWidth={2.5} /></span>}
    </motion.div>
  );
}

export function MineSetPins({ view, order, state }: { view: BuscaminasDuelView; order: readonly number[]; state: RefObject<ShowState<BuscaminasDuelView>> }) {
  const reduced = useReducedMotion() === true;
  return (
    <SetPin width={WALL_W} at={(now, out) => { out.x = SHOW.x + (state.current.reduced ? 0 : jolt(now, state.current.hits)); out.y = SHOW.y; out.z = SHOW.z + 0.2; return true; }}>
      <motion.div key={view.round} initial={{ opacity: 0, rotateX: -80 }} animate={{ opacity: 1, rotateX: 0 }} transition={{ duration: 0.5 }} style={{ perspective: 900 }}
        className="grid h-[424px] w-[424px] grid-cols-4 gap-2 p-2" data-mine-wall>
        {view.cards.map((card) => <Tile key={card.id} card={card} mine={card.pick !== null && order.indexOf(card.pick.seat) === 0} reduced={reduced} />)}
      </motion.div>
    </SetPin>
  );
}
