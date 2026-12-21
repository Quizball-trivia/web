"use client";

import { useId, useMemo, useState } from "react";
import { motion } from "motion/react";

import { BALL_R, BOWL, BOWL_BALLS, REACHABLE } from "@/features/chests/drawBowl";
import { BALL_WHITE, DrawBall } from "@/features/chests/DrawBowlArt";
import { EASE_OUT, PackCard, atSlot, useBeats, type PlayProps } from "./shared";

/** The pack's ball colour: brand yellow, the Final draw's shell. */
const SHELL = "#FFE500";
const T = { stir: 400, reach: 1100, grab: 1450, lift: 1600, present: 2100, open: 2450, out: 2650, every: 450 };
const HELD = { x: 180, y: 78 };
const STIR = { x: 180, y: 236, rx: 58, ry: 14 };
const FLIGHT_S = 0.5;

/**
 * B. Glass bowl, the Cup Draw's sibling: a hand stirs the bowl once, draws one ball, brings it to the middle, the ball
 * twists open and the stickers come out of it one by one, turning over as they land.
 */
export function BowlDraw({ pack, size, slots, onDone }: PlayProps) {
  const clip = useId();
  const n = pack.length;
  const lastOut = T.out + (n - 1) * T.every;
  const marks = useMemo(() => [T.stir, T.reach, T.grab, T.lift, T.present, T.open, ...pack.map((_, i) => T.out + i * T.every)], [pack]);
  const now = useBeats(marks, lastOut + (FLIGHT_S + 0.05) * 1000 + 1100, onDone);
  const [pick] = useState(() => Math.floor(Math.random() * REACHABLE));

  const bw = Math.min(size.w * 0.9, (size.h - 20) * 0.9, 360);
  const k = bw / 360;
  const bx = (size.w - bw) / 2;
  const by = (size.h - bw * (400 / 360)) / 2 + 8;
  // The middle of the stage in the bowl's own units: where the drawn ball is shown and opened.
  const centre = { x: (size.w / 2 - bx) / k, y: (size.h / 2 - by) / k };

  const stir = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      xs.push(STIR.x + STIR.rx * Math.cos(a));
      ys.push(STIR.y + STIR.ry * Math.sin(a));
    }
    return { x: xs, y: ys };
  }, []);

  const [px, py] = BOWL_BALLS[pick]!;
  const phase = now >= T.present ? "present" : now >= T.lift ? "lift" : now >= T.reach ? "reach" : now >= T.stir ? "stir" : "enter";
  const opened = now >= T.open;
  const hand = phase === "enter" ? { x: STIR.x + STIR.rx, y: STIR.y, opacity: 1 }
    : phase === "stir" ? { x: stir.x, y: stir.y, opacity: 1 }
    : phase === "reach" ? { x: px, y: py, opacity: 1 }
    : phase === "lift" ? { ...HELD, opacity: 1 }
    : { x: 400, y: -220, opacity: 0 };
  const handMove = phase === "stir" ? { duration: (T.reach - T.stir) / 1000, ease: "linear" as const }
    : phase === "present" ? { duration: 0.45, ease: [0.4, 0, 1, 1] as const }
    : { duration: 0.4, ease: [0.3, 0.7, 0.2, 1] as const };
  const ball = phase === "present" ? { x: centre.x, y: centre.y, scale: 2.4 } : phase === "lift" ? { ...HELD, scale: 1 } : { x: px, y: py, scale: 1 };

  return (
    <>
      <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={size.w} height={size.h} style={{ zIndex: 5 }} aria-hidden>
        <g transform={`translate(${bx} ${by}) scale(${k})`}>
          <defs>
            <clipPath id={clip}>
              <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim - 40} H${BOWL.cx + BOWL.r} V${BOWL.rim} A${BOWL.r} ${BOWL.r} 0 0 1 ${BOWL.cx - BOWL.r} ${BOWL.rim} Z`} />
            </clipPath>
          </defs>
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: opened ? 0 : 1 }} transition={{ duration: opened ? 0.4 : 0.3 }}>
            <path d="M168 322 L192 322 L198 350 L162 350 Z" fill={SHELL} opacity="0.9" />
            <rect x="112" y="348" width="136" height="12" rx="6" fill={SHELL} opacity="0.55" />
            <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim} A${BOWL.r} ${BOWL.r} 0 0 0 ${BOWL.cx + BOWL.r} ${BOWL.rim} Z`} fill="#FFFFFF" fillOpacity="0.05" />
            <ellipse cx={BOWL.cx} cy={BOWL.rim} rx={BOWL.r} ry="15" fill="none" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="2" />
            <g clipPath={`url(#${clip})`}>
              {BOWL_BALLS.map(([x, y], i) => (
                <motion.g key={i} initial={false} animate={phase === "stir" ? { y: [0, -9, 0, -6, 0], x: [0, (i % 2 ? 4 : -4), 0, (i % 2 ? -3 : 3), 0] } : { x: 0, y: 0 }}
                  transition={{ duration: (T.reach - T.stir) / 1000, delay: (i % 5) * 0.02 }}>
                  {(i !== pick || phase === "enter" || phase === "stir") && <DrawBall x={x} y={y} shell={SHELL} />}
                </motion.g>
              ))}
            </g>
            <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim} A${BOWL.r} ${BOWL.r} 0 0 0 ${BOWL.cx + BOWL.r} ${BOWL.rim}`} fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2.5" />
            <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim} A${BOWL.r} 15 0 0 0 ${BOWL.cx + BOWL.r} ${BOWL.rim}`} fill="none" stroke={SHELL} strokeWidth="7" strokeLinecap="round" />
          </motion.g>

          {now >= T.reach && (
            <motion.g initial={false} animate={ball} transition={phase === "lift" ? { duration: 0.5, ease: [0.4, 0, 0.2, 1] } : { duration: 0.4, ease: EASE_OUT }}>
              <motion.path d={`M${-BALL_R} 0 A${BALL_R} ${BALL_R} 0 0 1 ${BALL_R} 0 Z`} fill={SHELL} initial={false}
                animate={opened ? { rotate: -40, y: -16, x: -10, opacity: 0 } : { rotate: 0, y: 0, x: 0, opacity: 1 }} transition={{ duration: 0.45, ease: EASE_OUT }} />
              <motion.path d={`M${-BALL_R} 0 A${BALL_R} ${BALL_R} 0 0 0 ${BALL_R} 0 Z`} fill={BALL_WHITE} initial={false}
                animate={opened ? { rotate: 30, y: 16, x: 10, opacity: 0 } : { rotate: 0, y: 0, x: 0, opacity: 1 }} transition={{ duration: 0.45, ease: EASE_OUT }} />
              {!opened && <DrawBall x={0} y={0} shell={SHELL} />}
            </motion.g>
          )}

          <motion.g initial={{ x: 400, y: -220, opacity: 1 }} animate={hand} transition={handMove}>
            <Hand grip={phase === "lift" || (phase === "reach" && now >= T.grab)} />
          </motion.g>
          {(phase === "stir" || phase === "reach") && (
            <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim} A${BOWL.r} 15 0 0 0 ${BOWL.cx + BOWL.r} ${BOWL.rim}`} fill="none" stroke={SHELL} strokeWidth="7" strokeLinecap="round" />
          )}
        </g>
      </svg>

      {pack.map((s, i) => {
        const outAt = T.out + i * T.every;
        if (now < outAt) return null;
        const slot = slots[i]!;
        const spin = (i % 2 ? 1 : -1) * (14 + i * 4);
        return (
          <PackCard
            key={s.code + s.finish}
            s={s}
            slot={slot}
            initial={{ x: size.w / 2 - slot.w / 2, y: size.h / 2 - slot.h / 2, scale: 0.12, rotate: spin, opacity: 0 }}
            animate={atSlot(slot)}
            transition={{ duration: FLIGHT_S, ease: EASE_OUT, opacity: { duration: 0.12 } }}
            faceUp
            flipDelay={FLIGHT_S - 0.05}
            z={30 + i}
          />
        );
      })}
    </>
  );
}

const SKIN = "#E9B48E";
const SKIN_SHADE = "#D29A74";
const SLEEVE = "#22305A";
const SLEEVE_SHADE = "#1A2648";
const CUFF = "#F2F4F8";

// Same hand as the Cup Draw's (CrateReel keeps its copy private).
function Finger({ x, length, spread, grip }: { x: number; length: number; spread: number; grip: boolean }) {
  const bend = grip ? -x * 1.1 : spread;
  const reach = grip ? length - 6 : length;
  return (
    <g transform={`rotate(${bend} ${x} -24)`}>
      <rect x={x - 4.5} y={-26} width="9" height={reach} rx="4.5" fill={SKIN} />
      <rect x={x - 4.5} y={-26 + reach - 7} width="9" height="7" rx="3.5" fill={SKIN_SHADE} />
    </g>
  );
}

function Hand({ grip }: { grip: boolean }) {
  return (
    <g transform="rotate(32)">
      <path d="M-27 -330 L33 -330 L25 -64 L-23 -64 Z" fill={SLEEVE} />
      <path d="M13 -330 L33 -330 L25 -64 L11 -64 Z" fill={SLEEVE_SHADE} />
      <rect x="-22" y="-70" width="44" height="18" rx="3" fill={CUFF} />
      <rect x="10" y="-64" width="6" height="6" rx="1.5" fill="#C9A44C" />
      <g transform={`rotate(${grip ? 32 : 8} -18 -38)`}>
        <rect x="-24" y="-40" width="11" height="28" rx="5.5" fill={SKIN_SHADE} />
      </g>
      <path d="M-18 -54 C-24 -46 -25 -34 -23 -24 L23 -24 C25 -34 24 -46 18 -54 Z" fill={SKIN} />
      <path d="M8 -54 L18 -54 C24 -46 25 -34 23 -24 L12 -24 Z" fill={SKIN_SHADE} opacity="0.55" />
      <Finger x={-16} length={26} spread={-10} grip={grip} />
      <Finger x={-5.5} length={31} spread={-3} grip={grip} />
      <Finger x={5.5} length={31} spread={3} grip={grip} />
      <Finger x={16} length={25} spread={10} grip={grip} />
    </g>
  );
}
