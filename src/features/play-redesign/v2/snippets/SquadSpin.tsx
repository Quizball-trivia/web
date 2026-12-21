"use client";

import { motion } from "motion/react";
import { Check, Radio, RotateCw, Send } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { CLUBS, P, useLoop, Crest, Flag } from "./kit";

/** The Play-page snapshot: loop step 6 (all three reels landed, a name typed in). */
export const SNAPSHOT_AT = 6;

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

const POSITION_COLOR: Record<string, string> = { GK: "#FFE500", DEF: "#1CB0F6", MID: "#38B60E", FWD: "#FB3101" };
const DECOY_POS = ["GK", "DEF", "MID"];

function Position({ id }: { id: string }) {
  return <span className="flex size-[30px] items-center justify-center rounded-[9px] text-[10px] font-black text-black" style={{ backgroundColor: POSITION_COLOR[id] }}>{id}</span>;
}

/** SquadSpinLive's ReelCard: family caption, the artwork, its label; yellow once it lands. */
function Reel({ family, landed, art, label }: { family: string; landed: boolean; art: React.ReactNode; label: string }) {
  return (
    <div className={cn("flex h-[66px] flex-col items-center rounded-[13px] border-2 pt-1.5 transition-colors duration-300", landed ? "border-brand-yellow/60 bg-brand-yellow/[0.06]" : "border-white/10 bg-white/[0.04]")}>
      <span className="text-[7.5px] font-black uppercase tracking-wider text-white/40">{family}</span>
      <motion.div key={landed ? "landed" : label} initial={landed ? { y: -14, scale: 0.9, opacity: 0.6 } : false} animate={{ y: 0, scale: 1, opacity: landed ? 1 : 0.85 }}
        transition={{ type: "spring", stiffness: 420, damping: 18 }} className="flex flex-1 flex-col items-center justify-center gap-0.5" style={landed ? undefined : { filter: "blur(0.8px)" }}>
        <span className="flex h-[32px] items-center justify-center">{art}</span>
        <span className="text-[8px] font-black uppercase leading-none">{label}</span>
      </motion.div>
    </div>
  );
}

export function SquadSpin() {
  const s = useLoop(10, 520);
  const typed = ["", "", "", "", "NKE", "NKEMEL", "NKEMELU"][s] ?? "";
  const decision = s >= 7;
  const club = CLUBS[1];
  const decoyClub = CLUBS[s % CLUBS.length];
  return (
    <div className="relative h-full overflow-hidden text-white">
      <Backdrop />
      <div className="relative flex h-full flex-col px-3 pt-2">
        {/* LiveActivityStrip + wallet */}
        <div className="flex h-[14px] items-center gap-2 pr-[34px] text-[9px] font-black uppercase tracking-wide">
          <span className="flex flex-1 items-center gap-1 text-brand-red-soft"><Radio className="size-3" />14 playing now</span>
          <span className="flex items-center gap-1 text-[11px] tabular-nums text-white"><CoinIcon size={11} />2,480</span>
        </div>
        {/* Stake · Pot · Multiplier */}
        <div className="mt-1.5 grid grid-cols-3 text-center">
          {[
            { k: "Stake", v: <><CoinIcon size={11} />100</> },
            { k: "Pot", v: <span className="flex items-center gap-1 text-brand-green-light"><CoinIcon size={11} />{decision ? 125 : 100}</span> },
            { k: "Multiplier", v: decision ? <span>1.25×</span> : <><span className="text-white/60">1.00×</span><span className="text-[9px] text-white/40">→</span><span className="text-brand-yellow">1.25×</span></> },
          ].map((c) => (
            <div key={c.k}>
              <div className="text-[7.5px] font-black uppercase tracking-wide text-white/45">{c.k}</div>
              <div className="flex items-center justify-center gap-1 text-[14px] font-black tabular-nums leading-tight">{c.v}</div>
            </div>
          ))}
        </div>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          <Reel family="Club" landed={s >= 1} art={s >= 1 ? <Crest {...club} size={26} /> : <Crest {...decoyClub} size={26} />} label={s >= 1 ? club.name : decoyClub.name} />
          <Reel family="Position" landed={s >= 2} art={<Position id={s >= 2 ? "FWD" : DECOY_POS[s % 3]} />} label={s >= 2 ? "Forward" : "…"} />
          <Reel family="Nation" landed={s >= 3} art={<Flag i={s >= 3 ? 1 : s} className="h-[22px] w-[32px] rounded-[3px]" />} label={s >= 3 ? "Norvalia" : "…"} />
        </div>
        {decision ? (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-2">
            <div className="flex h-[30px] items-center justify-center gap-2 rounded-[12px] bg-brand-green/15">
              <span className="size-[20px] rounded-full bg-white/15" />
              <span className="leading-none">
                <span className="block text-[7.5px] font-black uppercase tracking-wide text-brand-green-light">Correct!</span>
                <span className="block text-[11px] font-black">{P[9]}</span>
              </span>
              <Check className="size-3.5 text-brand-green-light" />
            </div>
            <div className="mt-1.5 flex gap-1.5 text-[10px] font-black uppercase tracking-wide">
              <span className="flex h-[34px] flex-1 items-center justify-center gap-1 rounded-[14px] bg-brand-green"><CoinIcon size={12} />Cash out 125</span>
              <span className="flex h-[34px] flex-1 items-center justify-center gap-1 rounded-[14px] bg-brand-blue"><RotateCw className="size-3" />Spin again</span>
            </div>
          </motion.div>
        ) : (
          <div className="mt-2">
            <div className="h-[5px] overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div className="h-full rounded-full bg-brand-yellow" animate={{ width: `${s < 3 ? 100 : 100 - (s - 3) * 16}%` }} transition={{ duration: 0.5, ease: "linear" }} />
            </div>
            <div className="mt-1 flex justify-between text-[8px] font-black uppercase tracking-wide text-white/60">
              <span>Spin 1 · ×1.25</span><span className="tabular-nums">{s < 3 ? 15 : 15 - (s - 3) * 2}s</span>
            </div>
            <div className="relative mt-1.5 flex h-[38px] items-center justify-center rounded-[12px] bg-brand-blue px-9 text-[13px] font-semibold uppercase tracking-[0.04em]">
              {typed ? <span>{typed}<span className="ml-px inline-block h-3.5 w-px animate-pulse bg-white align-middle" /></span> : <span className="text-[11px] tracking-[0.08em] text-white/55">Name a player…</span>}
              <Send className="absolute right-3 size-3.5 text-white/85" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
