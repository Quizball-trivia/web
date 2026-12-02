"use client";

import { motion } from "motion/react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: loop step 2 (three zones open, picking the angle). */
export const SNAPSHOT_AT = 2;

/** The coin games' bg-pattern.webp, drawn as a few dark shapes (the image itself is too heavy for ~30 cards). */
function Backdrop() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <rect width="320" height="200" fill="#0F1420" />
      <g fill="#111111">
        <path d="M-10 26 L64 -8 L148 18 L122 52 L60 38 L6 72Z" />
        <path d="M184 -10 L262 8 L332 58 L302 92 L232 52 L192 42Z" />
        <path d="M24 124 L108 92 L170 132 L140 172 L80 152 L14 188Z" />
        <path d="M214 128 L300 110 L332 172 L284 212 L240 172Z" />
      </g>
    </svg>
  );
}

/** The 3D stadium's crowd: red/white supporters packed in rows. */
const CROWD = {
  backgroundImage: "radial-gradient(circle, #e04848 0 0.85px, transparent 1.15px), radial-gradient(circle, #f3ecec 0 0.8px, transparent 1.1px), linear-gradient(#6a2c37, #4f2029)",
  backgroundSize: "3.4px 3.6px, 4.6px 4.2px, 100% 100%",
  backgroundPosition: "0 0, 1.7px 1.8px, 0 0",
} as const;

function Figure({ x, y, h, shirt, shorts, socks, skin = "#c98d63", hair = "#2a1c14", n }: { x: number; y: number; h: number; shirt: string; shorts: string; socks: string; skin?: string; hair?: string; n?: string }) {
  const r = h * 0.085;
  const top = y - h;
  const w = h * 0.34;
  const body = top + r * 2;
  const shirtH = h * 0.33;
  const shortsH = h * 0.13;
  const leg = w * 0.3;
  const legTop = body + shirtH + shortsH;
  return (
    <g>
      <rect x={x - w / 2 - h * 0.075} y={body + 0.5} width={h * 0.075} height={shirtH * 0.95} rx={h * 0.03} fill={skin} />
      <rect x={x + w / 2} y={body + 0.5} width={h * 0.075} height={shirtH * 0.95} rx={h * 0.03} fill={skin} />
      <rect x={x - w * 0.36} y={legTop - 1} width={leg} height={y - legTop} fill={socks} />
      <rect x={x + w * 0.36 - leg} y={legTop - 1} width={leg} height={y - legTop} fill={socks} />
      <rect x={x - w / 2} y={body} width={w} height={shirtH} rx={w * 0.22} fill={shirt} />
      <rect x={x - w / 2} y={body + shirtH - 1} width={w} height={shortsH} rx={1} fill={shorts} />
      <circle cx={x} cy={top + r} r={r} fill={hair} />
      {n && <text x={x} y={body + shirtH * 0.62} textAnchor="middle" fill="#d91f2b" style={{ font: `900 ${h * 0.17}px Poppins, sans-serif` }}>{n}</text>}
    </g>
  );
}

function Target({ x, y, hot }: { x: number; y: number; hot?: boolean }) {
  return (
    <g stroke={hot ? "#FFE500" : "#ffffff"} strokeWidth="1.3" fill={hot ? "rgba(255,229,0,0.3)" : "rgba(255,255,255,0.1)"}>
      <circle cx={x} cy={y} r="7.5" />
      <line x1={x - 4} y1={y} x2={x + 4} y2={y} />
      <line x1={x} y1={y - 4} x2={x} y2={y + 4} />
    </g>
  );
}

const LADDER = [2, 3, 4, 5, 6];
const ZONES: [number, number][] = [[116, 49], [180, 49], [148, 37]];

export function FreeKicks() {
  const s = useLoop(10, 650);
  const open = s >= 1 && s <= 8 ? 3 : 2;
  const shot = s >= 4 && s <= 8;
  const goal = s >= 5 && s <= 8;
  const [tx, ty] = ZONES[1];
  return (
    <div className="relative h-full overflow-hidden text-white">
      <Backdrop />
      <div className="relative flex h-full flex-col px-2.5 pt-1.5">
        {/* HUD stat card */}
        <div className="mr-[38px] grid h-[36px] grid-cols-3 divide-x divide-white/15 rounded-[13px] bg-brand-blue py-1">
          <div className="flex flex-col items-center justify-center gap-0.5">
            <span className="text-[7px] font-black uppercase tracking-wider text-white/60">Stake</span>
            <span className="flex items-center gap-0.5 text-[13px] font-black tabular-nums leading-none">20 <CoinIcon size={10} /></span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5">
            <span className="text-[7px] font-black uppercase tracking-wider text-white/60">Your pot</span>
            <motion.span key={goal ? "g" : "n"} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="flex items-center gap-0.5 text-[13px] font-black tabular-nums leading-none text-brand-yellow">{goal ? 37 : 20} <CoinIcon size={10} /></motion.span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5">
            <span className="text-[7px] font-black uppercase tracking-wider text-white/60">Run</span>
            <span className="text-[13px] font-black tabular-nums leading-none text-brand-green">{goal ? "×1.86" : <>×1 <span className="text-white/50">→</span> ×1.86</>}</span>
          </div>
        </div>
        {/* Zone ladder */}
        <div className="mt-1 flex overflow-hidden rounded-full border border-white/10">
          {LADDER.map((k) => (
            <span key={k} className={cn("flex-1 py-[2px] text-center text-[7px] font-black tabular-nums leading-tight transition-colors",
              k === open ? "bg-brand-yellow text-black" : k < open ? "bg-brand-green/25 text-brand-green" : "bg-white/[0.03] text-white/35")}>
              {k} · {Math.round(((k - 1) / k) * 100)}%
            </span>
          ))}
        </div>
        {/* The stadium: crowd, ad boards, the goal with its open zones, the wall, the keeper and the taker. */}
        <div className="relative mt-1 h-[122px] overflow-hidden rounded-[14px] border border-white/10">
          <div className="absolute inset-x-0 top-0 h-[60px]" style={CROWD} />
          {[18, 50, 82].map((l) => <span key={l} className="absolute top-[6px] h-[50px] w-[7px] -skew-x-12 bg-[#101a3a]/85" style={{ left: `${l}%` }} />)}
          <div className="absolute inset-x-0 top-0 h-[60px] bg-gradient-to-b from-black/30 via-transparent to-black/20" />
          <div className="absolute inset-x-0 top-0 h-[6px] bg-[#0c1838]">
            {[22, 92, 168, 244].map((l) => <span key={l} className="absolute top-[1.5px] h-[2.5px] w-[16px] rounded-full bg-white/90 shadow-[0_0_6px_2px_rgba(190,215,255,0.65)]" style={{ left: l }} />)}
          </div>
          <div className="absolute inset-x-0 top-[24px] h-[3px] bg-[#1b3478]" />
          <div className="absolute inset-x-0 top-[56px] flex h-[8px] items-center justify-around bg-[#1f3fd2] text-[4.5px] font-black text-white/70">
            {["QUIZ BALL", "›", "QUIZ BALL", "›", "QUIZ BALL", "›", "QUIZ BALL"].map((t, i) => <span key={i}>{t}</span>)}
          </div>
          <div className="absolute inset-x-0 bottom-0 top-[64px] bg-gradient-to-b from-[#2b8d4f] to-[#1f7a43]" />
          <svg viewBox="0 0 300 122" className="absolute inset-0 size-full" aria-hidden>
            <g stroke="rgba(255,255,255,0.75)" strokeWidth="1" fill="none">
              <path d="M34 70 H266 M34 70 L-4 92 M266 70 L304 92" />
              <path d="M96 66 H204" opacity="0.6" />
            </g>
            <g stroke="rgba(255,255,255,0.22)" strokeWidth="0.5">
              {[110, 118, 126, 134, 142, 150, 158, 166, 174, 182, 190].map((x) => <line key={x} x1={x} y1={30} x2={x} y2={62} />)}
              {[36, 42, 48, 54, 60].map((y) => <line key={y} x1={104} y1={y} x2={196} y2={y} />)}
            </g>
            <path d="M104 63 V30 H196 V63" stroke="#ffffff" strokeWidth="2.2" fill="none" />
            <motion.g animate={{ x: goal ? -18 : 0 }} transition={{ type: "spring", stiffness: 200, damping: 18 }}>
              <Figure x={170} y={63} h={23} shirt="#f39a2b" shorts="#222" socks="#f39a2b" />
            </motion.g>
            <Figure x={122} y={74} h={27} shirt="#2346c8" shorts="#f4f4f4" socks="#2346c8" />
            <Figure x={132} y={75} h={28} shirt="#2346c8" shorts="#f4f4f4" socks="#2346c8" />
            <Figure x={142} y={74} h={27} shirt="#2346c8" shorts="#f4f4f4" socks="#2346c8" />
            {Array.from({ length: open }, (_, i) => <Target key={i} x={ZONES[i][0]} y={ZONES[i][1]} hot={shot && i === 1} />)}
            <Figure x={104} y={116} h={50} shirt="#f2f2f2" shorts="#f2f2f2" socks="#d91f2b" n="7" />
            <motion.circle r="4" fill="#ffffff" stroke="#9aa3ad" strokeWidth="0.6"
              animate={shot ? { cx: tx, cy: ty, r: 2.4 } : { cx: 116, cy: 114, r: 4 }} transition={{ duration: 0.45, ease: "easeOut" }} />
          </svg>
          <Presence>
            {goal && (
              <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1, rotate: -6 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 16 }}
                className="absolute inset-x-0 top-[66px] text-center text-[34px] font-black uppercase italic leading-none text-brand-yellow"
                style={{ WebkitTextStroke: "2px #000", paintOrder: "stroke fill" }}>Goal!</motion.div>
            )}
          </Presence>
        </div>
        <p className="mt-1 text-center text-[9px] font-black uppercase leading-tight tracking-wide text-brand-yellow">
          {goal ? <span className="text-brand-green-light">Goal! Pot 37 · keep shooting or take it</span> : open === 3 ? "Pick your angle and shoot · 20 → 37" : "Answer right to open another zone"}
        </p>
      </div>
    </div>
  );
}
