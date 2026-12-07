"use client";

import { useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, type TargetAndTransition, type Transition } from "motion/react";

import type { PackKind } from "../PackFront";
import type { PackSticker } from "./fixtures";
import { StickerBack, StickerFace } from "./StickerFace";
import { PackLabelsContext } from "./labels";

export { PackLabelsContext };

export type Size = { w: number; h: number };
export type Slot = { x: number; y: number; w: number; h: number };
export type Place = "top" | "center" | "bottom";

export interface PlayProps {
  pack: PackSticker[];
  /** The wrapper the pack came in. */
  kind?: PackKind;
  size: Size;
  slots: Slot[];
  onDone: () => void;
}

export const FLIP_S = 0.42;
export const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;

export const isWide = (size: Size) => size.w >= 640;

/**
 * Where the stickers end: one row on wide screens, rows of three on phones (5 → 3 + 2, 6 → 3 + 3). Every opening ends on
 * these slots, so skipping to the spread never moves a sticker.
 */
export function spreadSlots(n: number, size: Size, place: Place): Slot[] {
  const wide = isWide(size);
  const perRow = wide ? n : 3;
  const gap = wide ? 18 : 12;
  const rowGap = 18;
  const w = Math.floor(Math.min(wide ? 150 : 112, (size.w - (wide ? 48 : 16) - gap * (perRow - 1)) / perRow));
  const h = Math.round((w * 4) / 3);
  const rows = Math.ceil(n / perRow);
  const block = rows * h + (rows - 1) * rowGap;
  const top = place === "top" ? (wide ? 56 : 16) : place === "bottom" ? size.h - block - (wide ? 40 : 22) : (size.h - block) / 2;
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, n - row * perRow);
    const col = i - row * perRow;
    const rowW = inRow * w + (inRow - 1) * gap;
    return { x: Math.round((size.w - rowW) / 2 + col * (w + gap)), y: Math.round(top + row * (h + rowGap)), w, h };
  });
}

export const atSlot = (s: Slot) => ({ x: s.x, y: s.y, rotate: 0, scale: 1, opacity: 1 });

/** Elapsed time in ms, advanced only at the given marks (one re-render per beat, not per frame). Calls onDone at `end`. */
export function useBeats(marks: readonly number[], end: number, onDone: () => void): number {
  const [now, setNow] = useState(0);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const timers = marks.map((ms) => setTimeout(() => setNow((t) => Math.max(t, ms)), ms));
    timers.push(setTimeout(() => done.current(), end));
    return () => timers.forEach(clearTimeout);
  }, [marks, end]);
  return now;
}

const face: CSSProperties = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" };

/**
 * One sticker in flight: the outer box moves (stage pixels, from the top-left corner), the inner box turns it over.
 * Face-down until `faceUp`; the NEW / spare tag and the sheen follow the flip.
 */
export function PackCard({ s, slot, initial, animate, transition, faceUp, z, flipDelay = 0, still = false, sweep = !still }: {
  s: PackSticker;
  slot: Slot;
  initial?: TargetAndTransition | false;
  animate: TargetAndTransition;
  transition?: Transition;
  faceUp: boolean;
  z?: number;
  flipDelay?: number;
  still?: boolean;
  sweep?: boolean;
}) {
  const landed = flipDelay + FLIP_S;
  return (
    <motion.div
      className="absolute left-0 top-0"
      style={{ width: slot.w, height: slot.h, zIndex: z, perspective: 900 }}
      initial={initial}
      animate={animate}
      transition={still ? { duration: 0 } : transition}
      data-pack-card={s.code}
      data-face-up={faceUp}
    >
      <motion.div
        className="relative size-full"
        style={{ transformStyle: "preserve-3d" }}
        initial={still ? false : { rotateY: 180 }}
        animate={{ rotateY: faceUp ? 0 : 180 }}
        transition={still ? { duration: 0 } : { duration: FLIP_S, delay: flipDelay, ease: [0.3, 0.7, 0.2, 1] }}
      >
        <div className="absolute inset-0" style={face}>
          <StickerFace s={s} sweepDelay={faceUp && sweep ? (still ? 0.1 : landed - 0.1) : undefined} />
        </div>
        <div className="absolute inset-0" style={{ ...face, transform: "rotateY(180deg)" }}>
          <StickerBack />
        </div>
      </motion.div>
      {faceUp && <Tag s={s} delay={still ? 0 : landed - 0.12} still={still} />}
    </motion.div>
  );
}

function Tag({ s, delay, still }: { s: PackSticker; delay: number; still: boolean }) {
  const labels = useContext(PackLabelsContext);
  return (
    <motion.span
      className={
        s.isNew
          ? "absolute -right-2 -top-2.5 rounded-full bg-brand-yellow px-2 py-[3px] font-poppins text-[10px] font-extrabold uppercase leading-none tracking-[0.08em] text-[#0B1220]"
          : "absolute -right-2 -top-2.5 rounded-full border border-white/20 bg-[#0F1420] px-2 py-[3px] font-poppins text-[10px] font-bold uppercase leading-none tracking-[0.08em] text-white/75"
      }
      initial={still ? false : { scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.22, delay, ease: EASE_OUT }}
      data-tag={s.isNew ? "new" : "spare"}
    >
      {s.isNew ? labels.fresh : labels.spare}
    </motion.span>
  );
}

/** The final spread: every sticker face-up on its slot. `sweep` replays the sheen once (after Skip). */
export function Spread({ pack, slots, sweep }: { pack: PackSticker[]; slots: Slot[]; sweep: boolean }) {
  return (
    <>
      {pack.map((s, i) => (
        <PackCard key={s.code + s.finish} s={s} slot={slots[i]!} animate={atSlot(slots[i]!)} faceUp still sweep={sweep} z={30 + i} />
      ))}
    </>
  );
}
