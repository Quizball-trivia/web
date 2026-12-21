"use client";

import { useMemo } from "react";
import { motion } from "motion/react";

import { PackCard, useBeats, type PlayProps, type Size, type Slot } from "./shared";

const T = { walk: 700, every: 520 };
const WALK_S = 0.95;
const STEPS = 8;
const arrive = (i: number) => T.walk + i * T.every + WALK_S * 1000;

function tunnelOf(size: Size, slots: Slot[]) {
  const ground = Math.round(Math.min(slots[0]!.y - 14, size.h * 0.42));
  const top = Math.round(ground * 0.3);
  const w = Math.min(110, size.w * 0.28);
  const h = (ground - top) * 0.74;
  return { ground, top, w, h, x: size.w / 2 };
}

/**
 * C. Tunnel walk-out: the floodlights come on bank by bank, then the stickers walk out of the players' tunnel one by
 * one, small in the dark mouth, growing as they come forward, and line up on the pitch; each turns over on its spot.
 */
export function TunnelWalkout({ pack, size, slots, onDone }: PlayProps) {
  const n = pack.length;
  const marks = useMemo(() => pack.flatMap((_, i) => [T.walk + i * T.every, arrive(i)]), [pack]);
  const now = useBeats(marks, arrive(n - 1) + 1100, onDone);
  const tunnel = tunnelOf(size, slots);

  return (
    <>
      <TunnelScene size={size} slots={slots} live />
      {pack.map((s, i) => {
        if (now < T.walk + i * T.every) return null;
        const slot = slots[i]!;
        const x0 = tunnel.x - slot.w / 2;
        const y0 = tunnel.ground - slot.h * 0.65;
        const frames = Array.from({ length: STEPS + 1 }, (_, k) => {
          const p = k / STEPS;
          const e = 1 - (1 - p) ** 1.6;
          const step = k > 0 && k < STEPS && k % 2 === 1;
          return {
            x: x0 + (slot.x - x0) * e,
            y: y0 + (slot.y - y0) * e - (step ? 6 : 0),
            rotate: k === STEPS ? 0 : k % 4 === 1 ? 3 : k % 4 === 3 ? -3 : 0,
            scale: 0.3 + 0.7 * e,
          };
        });
        return (
          <PackCard
            key={s.code + s.finish}
            s={s}
            slot={slot}
            initial={{ x: x0, y: y0, scale: 0.3, rotate: 0, opacity: 0 }}
            animate={{ x: frames.map((f) => f.x), y: frames.map((f) => f.y), rotate: frames.map((f) => f.rotate), scale: frames.map((f) => f.scale), opacity: 1 }}
            transition={{ duration: WALK_S, ease: "linear", opacity: { duration: 0.2 } }}
            faceUp={now >= arrive(i)}
            z={10 + i}
          />
        );
      })}
    </>
  );
}

const LAMP_OFF = "#2A3442";
const LAMP_ON = "#F5F7FA";

/** The stadium behind the line-up. `live` plays the lights coming on; otherwise it is drawn lit. */
export function TunnelScene({ size, slots, live }: { size: Size; slots: Slot[]; live: boolean }) {
  const { ground, top, w, h, x } = tunnelOf(size, slots);
  const arch = (half: number, height: number) => `M${x - half} ${ground} V${ground - height + half} A${half} ${half} 0 0 1 ${x + half} ${ground - height + half} V${ground} Z`;
  const pitchH = size.h - ground;
  const bands = [0.06, 0.15, 0.27, 0.42, 0.6, 0.8].map((f) => ground + pitchH * f);
  const pylons = [size.w * 0.08, size.w * 0.92];

  return (
    <svg className="pointer-events-none absolute left-0 top-0" width={size.w} height={size.h} style={{ zIndex: 1 }} aria-hidden>
      <rect x="0" y={top} width={size.w} height={ground - top} fill="#16233A" />
      <rect x="0" y={top - 6} width={size.w} height="6" fill="#26385A" />
      {Array.from({ length: Math.floor((ground - top) / 10) }, (_, i) => (
        <rect key={i} x="0" y={top + 8 + i * 10} width={size.w} height="1.5" fill="#22324F" />
      ))}
      <rect x="0" y={ground} width={size.w} height={pitchH} fill="#1D5A2C" />
      {bands.map((y, i) => i % 2 === 0 && <rect key={y} x="0" y={y} width={size.w} height={(bands[i + 1] ?? size.h) - y} fill="#226631" />)}
      <rect x="0" y={ground + 6} width={size.w} height="2" fill="#FFFFFF" opacity="0.5" />
      <rect x={x - 1} y={ground + 8} width="2" height={pitchH} fill="#FFFFFF" opacity="0.3" />
      <ellipse cx={x} cy={ground + pitchH * 0.55} rx={size.w * 0.2} ry={pitchH * 0.2} fill="none" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2" />

      <path d={arch(w / 2 + 10, h + 10)} fill="#1B3080" />
      <path d={arch(w / 2, h)} fill="#020509" />
      {[0.35, 0.7].map((f) => (
        <path key={f} d={`M${x - w / 2 - 10} ${ground - (h - w / 2) * f} H${x + w / 2 + 10}`} stroke="#14245F" strokeWidth="2" />
      ))}

      <motion.rect x="0" y="0" width={size.w} height={size.h} fill="#070D1F" initial={live ? { opacity: 0.55 } : false} animate={{ opacity: 0 }} transition={{ duration: 0.35, delay: 0.5 }} />
      <motion.g initial={live ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 0.5 }}>
        {pylons.map((px) => (
          <path key={px} d={`M${px - 22} 26 L${px + 22} 26 L${x + (px < x ? -60 : 60)} ${size.h} L${x + (px < x ? -220 : 220)} ${size.h} Z`} fill="#FFFFFF" opacity="0.035" />
        ))}
      </motion.g>
      {pylons.map((px, side) => (
        <g key={px}>
          <rect x={px - 2} y="30" width="4" height={ground - 30} fill="#2E3D55" />
          <rect x={px - 24} y="10" width="48" height="24" rx="3" fill="#2E3D55" />
          {Array.from({ length: 6 }, (_, j) => (
            <motion.rect key={j} x={px - 20 + (j % 3) * 14} y={13 + Math.floor(j / 3) * 10} width="12" height="8" rx="1.5"
              initial={live ? { fill: LAMP_OFF } : false} animate={{ fill: LAMP_ON }} transition={{ duration: 0.12, delay: 0.12 + side * 0.2 + j * 0.03 }} />
          ))}
        </g>
      ))}
    </svg>
  );
}
