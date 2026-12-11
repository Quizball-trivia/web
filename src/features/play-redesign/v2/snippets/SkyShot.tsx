"use client";

import { motion } from "motion/react";

import { useLoop } from "./kit";

/** The Play-page snapshot: loop step 4 (the ball high in the sky, the altitude counting up). */
export const SNAPSHOT_AT = 4;

/** The altitude marks the ball climbs past (invented: the game's own heights come from its days). */
const MARKS = [
  { y: 150, label: "100 m" },
  { y: 104, label: "1 km" },
  { y: 58, label: "10 km" },
];
const KICKS = 7;

/** Sky Shot: one kick of the day, the ball climbing toward the Moon, kicks left as dots. */
export function SkyShot() {
  const s = useLoop(8, 700);
  const flying = s >= 1 && s <= 6;
  const height = [0, 22, 48, 80, 112, 128, 136, 0][s] ?? 0;
  const used = Math.min(KICKS, 2 + (s >= 6 ? 1 : 0));
  return (
    <div className="relative h-full overflow-hidden text-white">
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <linearGradient id="skyshot-sky" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#0B1530" />
            <stop offset="0.55" stopColor="#1B3C8C" />
            <stop offset="1" stopColor="#3FA0E8" />
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#skyshot-sky)" />
        {[[30, 20], [70, 44], [250, 26], [290, 60], [200, 14], [120, 30]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1" fill="#ffffff" opacity="0.7" />)}
        <circle cx="262" cy="26" r="14" fill="#F4F1DE" />
        <circle cx="257" cy="22" r="3" fill="#D9D4B8" />
        {MARKS.map((m) => (
          <g key={m.label}>
            <line x1="20" y1={m.y} x2="300" y2={m.y} stroke="#ffffff" strokeOpacity="0.18" strokeDasharray="4 5" />
            <text x="22" y={m.y - 3} fill="#ffffff" fillOpacity="0.55" style={{ font: "700 8px Poppins, sans-serif" }}>{m.label}</text>
          </g>
        ))}
        <rect x="0" y="182" width="320" height="18" fill="#1C7A45" />
        <rect x="0" y="182" width="320" height="3" fill="#2A9C5A" />
      </svg>
      <motion.div
        className="absolute left-1/2 size-5 -translate-x-1/2 rounded-full bg-white ring-2 ring-brand-yellow"
        initial={false}
        animate={{ bottom: `${(flying ? height : 0) / 2 + 9}%`, rotate: flying ? s * 120 : 0 }}
        transition={{ type: "spring", stiffness: 90, damping: 16 }}
        aria-hidden
      >
        <span className="absolute inset-[30%] rounded-full bg-brand-slate" />
      </motion.div>
      <div className="absolute right-2.5 top-2 rounded-full bg-black/35 px-2 py-0.5 font-poppins text-[11px] font-black tabular-nums">
        {(flying ? Math.round(height * 70) : 0).toLocaleString("en-US")} m
      </div>
      <div className="absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-1" aria-hidden>
        {Array.from({ length: KICKS }, (_, i) => (
          <span key={i} className={i < used ? "size-1.5 rounded-full bg-white/30" : "size-1.5 rounded-full bg-brand-yellow"} />
        ))}
      </div>
    </div>
  );
}
