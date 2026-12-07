"use client";

import { useMemo } from "react";
import { motion } from "motion/react";

import { PackFront, type PackKind } from "../PackFront";
import { EASE_OUT, PackCard, atSlot, isWide, useBeats, type PlayProps } from "./shared";

const T = { tear: 550, slide: 1050, deal: 1650, every: 520 };
const FLIP_DELAY = 0.12;

/**
 * A. Packet tear: a foil packet, the strip rips off across the top, the packet is pulled down and the stickers stand
 * out of it as a fanned stack. The top sticker comes out, turns over on its way to its place, then the next one.
 */
export function PacketTear({ pack, kind = "matchday", size, slots, onDone }: PlayProps) {
  const n = pack.length;
  const lastDeal = T.deal + (n - 1) * T.every;
  const marks = useMemo(() => [T.tear, T.slide, ...pack.map((_, i) => T.deal + i * T.every), lastDeal + 350], [pack, lastDeal]);
  const now = useBeats(marks, lastDeal + 1150, onDone);

  const slot = slots[0]!;
  const pw = Math.round(Math.min(isWide(size) ? 220 : 205, size.w * 0.56));
  const ph = Math.round(pw * 1.4);
  const px = (size.w - pw) / 2;
  const centred = (size.h - ph) / 2;
  const low = size.h - ph * 0.42;
  const torn = now >= T.tear;
  const out = now >= T.slide;
  const gone = now >= lastDeal + 350;

  return (
    <>
      {pack.map((s, i) => {
        const dealt = now >= T.deal + i * T.every;
        const mid = i - (n - 1) / 2;
        const fan = { x: size.w / 2 - slot.w / 2 + mid * 16, y: low - slot.h * 0.56 + Math.abs(mid) * 4, rotate: mid * 6, scale: 1, opacity: 1 };
        const inside = { x: size.w / 2 - slot.w / 2, y: centred + ph * 0.3, rotate: 0, scale: 1, opacity: 1 };
        return (
          <PackCard
            key={s.code + s.finish}
            s={s}
            slot={slot}
            initial={inside}
            animate={dealt ? atSlot(slots[i]!) : out ? fan : inside}
            transition={dealt ? { duration: 0.5, ease: EASE_OUT } : { duration: 0.55, ease: [0.4, 0, 0.2, 1], delay: out ? (n - i) * 0.03 : 0 }}
            faceUp={dealt}
            flipDelay={FLIP_DELAY}
            z={dealt ? 30 + i : 10 + n - i}
          />
        );
      })}
      <motion.div
        className="absolute left-0 top-0"
        style={{ width: pw, height: ph, zIndex: 20 }}
        initial={{ x: px, y: centred + 60, opacity: 0, rotate: 0 }}
        animate={gone ? { x: px, y: size.h + 40, opacity: 0, rotate: 0 } : out ? { x: px, y: low, opacity: 1, rotate: 0 } : torn ? { x: px, y: centred, opacity: 1, rotate: [0, -2.5, 1.5, 0] } : { x: px, y: centred, opacity: 1, rotate: 0 }}
        transition={gone ? { duration: 0.45, ease: [0.4, 0, 1, 1] } : out ? { duration: 0.55, ease: [0.4, 0, 0.2, 1] } : torn ? { duration: 0.4 } : { duration: 0.45, ease: EASE_OUT }}
        aria-hidden
      >
        <Packet torn={torn} kind={kind} />
      </motion.div>
    </>
  );
}

/** The tear line sits just under the top seal, as on a real pack (percent of the height). */
const TEAR = 9;
/** The ripped edge: irregular, so it reads as torn rather than cut. */
const TORN_EDGE = [0, 8.6, 6, 7.4, 11, 9.1, 17.5, 7.2, 23.5, 8.8, 29, 6.9, 35.5, 8.4, 42, 7.3, 48, 9.2, 54.5, 7.6, 60.5, 8.9, 66.5, 6.8, 73, 8.5, 79, 7.3, 85, 9.1, 91.5, 7.5, 100, 8.6];
const edge = (pts: number[]) => Array.from({ length: pts.length / 2 }, (_, i) => `${pts[i * 2]}% ${pts[i * 2 + 1]}%`).join(",");
const BODY_WHOLE = `polygon(0 ${TEAR}%,100% ${TEAR}%,100% 100%,0 100%)`;
const BODY_TORN = `polygon(${edge(TORN_EDGE)},100% 100%,0 100%)`;
const STRIP = `polygon(0 0,100% 0,100% ${TEAR}%,0 ${TEAR}%)`;

function Packet({ torn, kind }: { torn: boolean; kind: PackKind }) {
  return (
    <div className="relative size-full">
      <PackFront kind={kind} className="absolute inset-0" style={{ clipPath: torn ? BODY_TORN : BODY_WHOLE }} />
      <motion.div className="absolute inset-0" initial={false}
        animate={torn ? { x: 70, y: -70, rotate: 24, opacity: 0 } : { x: 0, y: 0, rotate: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.5, 0, 0.75, 0.3] }} style={{ transformOrigin: "100% 0%" }}>
        <PackFront kind={kind} className="absolute inset-0" style={{ clipPath: STRIP }} />
        <div className="absolute inset-x-0 border-t-[1.5px] border-dashed border-black/45" style={{ top: `${TEAR}%` }} />
      </motion.div>
    </div>
  );
}
