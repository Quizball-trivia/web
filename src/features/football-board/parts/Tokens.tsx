"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { DuelAvatar } from "@/features/duel/DuelAvatar";
import type { AvatarCustomization } from "@/types/game";
import { cellOf, type BoardState } from "../board.rules";
import { seatTone } from "../board.style";
import type { FxWalk } from "../fx/useBoardFx";

/** Hop height (px) between two squares of a walk. */
const HOP_PX = -10;

/** Seat tokens ride above the grid; the rolling seat walks its path square by square, hopping on each one. */
export function Tokens({ state, mySeat, avatars, walk }: { state: BoardState; mySeat: number; avatars: AvatarCustomization[]; walk: FxWalk | null }) {
  const at = (square: number, seat: number) => {
    const { row, col } = cellOf(square);
    const sameCell = state.seats.map((s, i) => (s.pos === square && !s.left ? i : -1)).filter((i) => i >= 0);
    // One row along the square's token lane (its bottom 30%), overlapping a little when the square is crowded.
    const n = Math.max(1, sameCell.length);
    const k = Math.max(0, sameCell.indexOf(seat));
    const gap = Math.min(0.26, 0.78 / n);
    const dx = (k - (n - 1) / 2) * gap;
    return { x: ((col + 0.5 + dx) / 6) * 100, y: ((row + 0.83) / 6) * 100 };
  };
  const positions = state.seats.map((s) => s.pos).join(",");
  const frames = useMemo(() => state.seats.map((seat, i) => {
    const path = walk && walk.seat === i ? walk.squares : [seat.pos];
    const times = walk && walk.seat === i ? walk.times : [0];
    const out = { left: [] as string[], top: [] as string[], hop: [] as number[], times: [] as number[] };
    const push = (p: { x: number; y: number }, hop: number, t: number) => { out.left.push(`${p.x}%`); out.top.push(`${p.y}%`); out.hop.push(hop); out.times.push(t); };
    path.forEach((sq, k) => {
      const p = at(sq, k === path.length - 1 ? i : -1);
      push(p, 0, times[k]);
      const next = path[k + 1];
      if (next === undefined || next === sq) return;
      const q = at(next, k + 1 === path.length - 1 ? i : -1);
      push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, HOP_PX, (times[k] + times[k + 1]) / 2);
    });
    return out;
    // The frames change with a new walk or a new seating, not with every clock tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [walk?.key, positions]);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {state.seats.map((seat, i) => {
        if (seat.left) return null;
        const me = i === mySeat;
        const walking = walk && walk.seat === i;
        const f = frames[i];
        return (
          <motion.span
            key={i}
            className={cn("absolute flex size-[18px] items-center justify-center sm:size-6 lg:size-8", me || walking ? "z-20" : "z-10")}
            style={{ x: "-50%", y: "-50%" }}
            initial={false}
            animate={{ left: f.left, top: f.top }}
            transition={walking ? { delay: walk.at / 1000, duration: walk.dur / 1000, times: f.times, ease: "linear" } : { duration: 0.35 }}
          >
            <motion.span
              className={cn("flex size-full items-center justify-center overflow-hidden rounded-full ring-2", seatTone(i), me ? "ring-brand-yellow" : "ring-white", state.turn === i && "outline outline-2 outline-offset-2 outline-brand-yellow")}
              initial={false}
              animate={{ y: f.hop }}
              transition={walking ? { delay: walk.at / 1000, duration: walk.dur / 1000, times: f.times, ease: "linear" } : { duration: 0.2 }}
            >
              {avatars[i] ? <span className="scale-[0.5] sm:scale-[0.66] lg:scale-[0.85]"><DuelAvatar size="xs" customization={avatars[i]} /></span> : <span className="text-[10px] font-black">{seat.name.slice(0, 1)}</span>}
            </motion.span>
          </motion.span>
        );
      })}
    </div>
  );
}
