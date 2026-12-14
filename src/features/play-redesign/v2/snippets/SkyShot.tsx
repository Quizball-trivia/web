"use client";

import { motion } from "motion/react";
import { ArrowUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { typed, useLoop } from "./kit";

/** The Play-page snapshot: loop step 5 (the answer is in, the ball is climbing past the clouds, the altitude on show). */
export const SNAPSHOT_AT = 5;

/*
 * Sky Shot on the stage: the day's kick. A prompt, a typed answer, and the ball kicked straight up: the rarer the
 * answer, the higher it flies. Seven kicks a day, each starting where the last one left the ball, up to the Moon.
 * The prompt and the answer are invented.
 */

/* Stage-only colours (the sky scene and the little kicker), not brand palette. */
const SKIN = "#F2C29A";
const HAIR = "#3A2A1E";
const GRASS = "#2A9C5A";
const NIGHT = "#0B1530";

const KICKS = 7;
/** The game's altitude marks (one every 100 points), bottom to top on the gauge. */
const MARKS = [
  { emoji: "🏟️", label: "100 m" },
  { emoji: "☁️", label: "3 km" },
  { emoji: "🎈", label: "30 km" },
  { emoji: "🌌", label: "100 km" },
  { emoji: "🛰️", label: "400 km" },
  { emoji: "🌕", label: "Moon" },
];
const ANSWER = "Achterberg";
/* Per step: how far up the gauge the ball is (0..1), the altitude shown and the points so far. */
const FLIGHT = [
  { up: 0.3, alt: "2.1 km", score: 248 },
  { up: 0.3, alt: "2.1 km", score: 248 },
  { up: 0.3, alt: "2.1 km", score: 248 },
  { up: 0.3, alt: "2.1 km", score: 248 },
  { up: 0.38, alt: "9 km", score: 271 },
  { up: 0.5, alt: "24 km", score: 318 },
  { up: 0.56, alt: "31 km", score: 334 },
  { up: 0.56, alt: "31 km", score: 334 },
];
const DONE = ["🏟️", "☁️", "☁️"];

export function SkyShot() {
  const s = useLoop(8, 700);
  const { up, alt, score } = FLIGHT[s];
  const flying = s >= 4;
  const landed = s >= 6;
  const text = typed(ANSWER, s, 1, 4);
  return (
    <div className="absolute inset-0 overflow-hidden text-white">
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <linearGradient id="skyshot-sky" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#070C22" />
            <stop offset="0.5" stopColor="#1B3C8C" />
            <stop offset="1" stopColor="#4FB0F0" />
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#skyshot-sky)" />
        {[[26, 34], [66, 58], [118, 40], [176, 52], [214, 30], [248, 66], [96, 76]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" fill="#ffffff" opacity="0.65" />)}
        <g fill="#ffffff" opacity="0.2">
          <ellipse cx="62" cy="128" rx="30" ry="7" /><ellipse cx="86" cy="123" rx="18" ry="6" />
          <ellipse cx="214" cy="140" rx="26" ry="6" /><ellipse cx="196" cy="136" rx="15" ry="5" />
        </g>
      </svg>

      {/* Header: the day's seven kicks and the score. */}
      <div className="absolute inset-x-2 top-[5px] flex items-center justify-between">
        <span className="flex gap-[3px]">
          {Array.from({ length: KICKS }, (_, i) => (
            <span key={i} className={cn("grid size-[13px] place-items-center rounded-full text-[7px] leading-none", i < DONE.length ? "bg-white/20" : i === DONE.length ? "bg-brand-yellow/25 ring-[1.5px] ring-brand-yellow" : "bg-black/30 ring-1 ring-white/15")}>
              {i < DONE.length ? DONE[i] : i === DONE.length && landed ? "🎈" : null}
            </span>
          ))}
        </span>
        <motion.span key={score} initial={{ scale: 1.2 }} animate={{ scale: 1 }} className="rounded-full bg-brand-yellow px-1.5 text-[8px] font-black leading-[14px] tabular-nums text-black">{score}/700</motion.span>
      </div>

      {/* The prompt, then the altitude once the ball is away. */}
      <Presence mode="wait">
        {flying ? (
          <motion.div key="alt" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="absolute left-0 flex flex-col items-center" style={{ top: 28, width: 270 }}>
            <span className="text-[6.5px] font-black uppercase tracking-[0.2em] text-white/70">Altitude</span>
            <span className="text-[30px] font-black italic leading-none tabular-nums" style={{ textShadow: "0 3px 12px rgba(0,0,0,0.45)" }}>{alt}</span>
            {landed && (
              <motion.span initial={{ y: 5, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-[4px] rounded-full bg-black/45 px-2 text-[8px] font-black leading-[14px] text-brand-yellow">🎈 Edge of space · +86</motion.span>
            )}
          </motion.div>
        ) : (
          <motion.div key="prompt" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute left-[16px] flex items-center gap-2 rounded-[11px] bg-white/[0.12] px-2 py-[6px] ring-1 ring-white/20 backdrop-blur-sm" style={{ top: 26, width: 238 }}>
            <span className="grid size-[24px] shrink-0 place-items-center rounded-full text-[9px] font-black tabular-nums ring-[2.5px] ring-brand-yellow">{18 - s * 2}</span>
            <span className="flex min-w-0 flex-col leading-none">
              <span className="text-[6px] font-black uppercase tracking-[0.14em] text-brand-yellow">Kick 4 of 7</span>
              <span className="mt-[3px] text-[9.5px] font-bold leading-[1.15]">A striker who scored in a Lantern Cup final</span>
            </span>
          </motion.div>
        )}
      </Presence>

      {/* The altitude gauge on the right edge. */}
      <div className="absolute bottom-[34px] right-[8px] top-[26px] w-[42px]">
        <span className="absolute bottom-0 right-[7px] top-0 w-[2px] rounded-full bg-white/20" />
        {MARKS.map((m, i) => (
          <span key={m.label} className="absolute right-0 flex translate-y-1/2 items-center gap-[2px]" style={{ bottom: `${((i + 1) / MARKS.length) * 100}%` }}>
            <span className="text-[5.5px] font-bold tabular-nums text-white/60">{m.label}</span>
            <span className="grid size-[14px] place-items-center rounded-full bg-black/35 text-[8px] leading-none">{m.emoji}</span>
          </span>
        ))}
        <motion.span className="absolute right-[3px] h-[4px] w-[10px] translate-y-1/2 rounded-full bg-brand-yellow shadow-[0_0_6px_rgba(255,229,0,0.8)]" initial={false} animate={{ bottom: `${up * 100}%` }} transition={{ type: "spring", stiffness: 90, damping: 16 }} />
      </div>

      {/* The ball, kicked straight up. */}
      <motion.div className="absolute left-[128px] size-[15px] rounded-full bg-white ring-2 ring-brand-yellow" initial={false}
        animate={{ bottom: flying ? 58 + (up - 0.3) * 150 : 44, rotate: flying ? s * 140 : 0 }} transition={{ type: "spring", stiffness: 90, damping: 15 }} aria-hidden>
        <span className="absolute inset-[30%] rounded-full bg-brand-slate" />
      </motion.div>
      {flying && <span className="absolute left-[134px] w-[3px] rounded-full bg-gradient-to-t from-transparent to-white/45" style={{ bottom: 38, height: 26 + (up - 0.3) * 120 }} aria-hidden />}

      {/* The kicker, looking up from the ground. */}
      <div className="absolute bottom-[30px] left-[84px] h-[34px] w-[26px]" aria-hidden>
        <span className="absolute left-[7px] top-0 size-[12px] rounded-full" style={{ backgroundColor: SKIN }} />
        <span className="absolute left-[7px] top-[-1px] h-[5px] w-[12px] rounded-t-full" style={{ backgroundColor: HAIR }} />
        <span className="absolute left-[4px] top-[12px] h-[14px] w-[18px] rounded-t-[6px] bg-brand-green" />
        <span className="absolute left-[5px] top-[25px] h-[9px] w-[6px] rounded-b-[2px] bg-white" />
        <motion.span className="absolute left-[14px] top-[25px] h-[9px] w-[6px] origin-top rounded-b-[2px] bg-white" initial={false} animate={{ rotate: s === 4 ? -70 : 0 }} transition={{ duration: 0.18 }} />
      </div>
      <div className="absolute inset-x-0 bottom-[26px] h-[6px]" style={{ backgroundColor: GRASS }} aria-hidden />

      {/* The answer box. */}
      <div className="absolute inset-x-0 bottom-0 flex h-[26px] items-center gap-1.5 px-2" style={{ backgroundColor: NIGHT }}>
        <span className="flex h-[18px] min-w-0 flex-1 items-center rounded-full bg-white/10 px-2.5 text-[9px] font-bold ring-1 ring-white/20">
          {text ? <>{text}{s < 4 && <span className="ml-px inline-block h-[10px] w-px bg-white" />}</> : <span className="text-white/45">Type your answer</span>}
        </span>
        <span className={cn("grid size-[18px] shrink-0 place-items-center rounded-full", text ? "bg-brand-yellow text-black" : "bg-white/15 text-white/40")}><ArrowUp className="size-[11px]" strokeWidth={3} /></span>
      </div>
    </div>
  );
}
