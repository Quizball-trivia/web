"use client";

import { useMemo } from "react";
import { motion } from "motion/react";

import { EASE_OUT, PackCard, atSlot, isWide, useBeats, type PlayProps } from "./shared";

const T = { tear: 550, slide: 1050, deal: 1650, every: 520 };
const FLIP_DELAY = 0.12;

/**
 * A. Packet tear: a foil packet, the strip rips off across the top, the packet is pulled down and the stickers stand
 * out of it as a fanned stack. The top sticker comes out, turns over on its way to its place, then the next one.
 */
export function PacketTear({ pack, size, slots, onDone }: PlayProps) {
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
        <Packet torn={torn} />
      </motion.div>
    </>
  );
}

const BLUE = "#1645FF";
const BLUE_DEEP = "#0F33C4";
const FOIL = "#C9D0D7";

/** A crimped edge from x=0 to x=200: teeth between y and y + depth. */
const teeth = (y: number, depth: number, rightToLeft = false) =>
  Array.from({ length: 21 }, (_, i) => (rightToLeft ? 20 - i : i)).map((i) => `L${i * 10} ${i % 2 ? y + depth : y}`).join(" ");
/** The torn edge: irregular, so it reads as ripped rather than cut. */
const TORN = "M0 40 L12 37 L22 41 L35 36 L47 40 L58 35 L71 39 L84 36 L96 41 L109 37 L121 40 L133 35 L146 39 L158 36 L170 41 L183 37 L200 40";
const STRIP = `M0 6 ${teeth(6, -5)} L200 40 L0 40 Z`;
const BOTTOM = `M0 266 L200 266 ${teeth(274, 6, true)} Z`;

function Packet({ torn }: { torn: boolean }) {
  return (
    <svg viewBox="0 0 200 280" className="size-full overflow-visible">
      {/* Strip above the perforation: rips off to the right, pivoting on its far end */}
      <motion.g initial={false} animate={torn ? { x: 70, y: -70, rotate: 24, opacity: 0 } : { x: 0, y: 0, rotate: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.5, 0, 0.75, 0.3] }} style={{ originX: "200px", originY: "40px" }}>
        <path d={STRIP} fill={FOIL} />
        <rect x="0" y="16" width="200" height="6" fill="#B4BDC6" />
        <path d="M0 40 H200" stroke="#7D8893" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d="M10 28 L22 28 M18 24 L22 28 L18 32" stroke="#4E5A66" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <text x="28" y="31.5" fontFamily="Poppins, sans-serif" fontSize="9" fontWeight="800" letterSpacing="1.5" fill="#4E5A66">TEAR</text>
      </motion.g>

      {/* Body below the perforation */}
      <path d={`${torn ? TORN : "M0 40 L200 40"} L200 268 L0 268 Z`} fill={BLUE} />
      <path d="M0 236 H200 V268 H0 Z" fill={BLUE_DEEP} />
      <g opacity="0.16">
        <path d="M-10 150 L90 50 L120 50 L20 150 Z M30 200 L170 60 L200 60 L60 200 Z" fill="#FFFFFF" />
      </g>
      <circle cx="100" cy="128" r="34" fill="#0B1430" stroke="#FFE500" strokeWidth="5" />
      <text x="100" y="138" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="28" fill="#FFE500">S3</text>
      <text x="100" y="190" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="20" letterSpacing="3" fill="#FFFFFF">STICKERS</text>
      <text x="100" y="208" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="600" fontSize="9.5" letterSpacing="2" fill="#FFFFFF" fillOpacity="0.7">SEASON 3 ALBUM</text>
      <path d={BOTTOM} fill={FOIL} />
      {torn && <path d={TORN} fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="2" />}
    </svg>
  );
}
