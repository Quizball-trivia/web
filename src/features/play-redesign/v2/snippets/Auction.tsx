"use client";

import { motion } from "motion/react";
import { ArrowRight, CalendarDays, Cake, Coins, Handshake, Target, TrendingUp, Trophy } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: loop step 6 — clues out, the rival leads at €32M and it's your turn to raise or fold. */
export const SNAPSHOT_AT = 6;

/*
 * The real bidding screen (auction BiddingScreen) on the stage: the blue mystery-player card with its scouting rows and
 * starting price, then the highest-bid box, the rival chips, the bid ticker and the Fold / Bid buttons.
 */

const FACETS = [
  { label: "Goals", value: "7", Icon: Target },
  { label: "Assists", value: "4", Icon: Handshake },
  { label: "Market value · 19/20", value: "€38M", Icon: Coins, money: true },
  { label: "Age", value: "24", Icon: Cake },
  { label: "League", value: "Liga Aurora", Icon: Trophy },
];

/* Highest bid, who holds it, and whose turn it is, per step. */
const BIDS: { bid: number | null; by: "you" | "rival" | null; turn: "you" | "rival" | null }[] = [
  { bid: null, by: null, turn: null },
  { bid: null, by: null, turn: null },
  { bid: null, by: null, turn: null },
  { bid: null, by: null, turn: "rival" },
  { bid: 12, by: "rival", turn: "you" },
  { bid: 22, by: "you", turn: "rival" },
  { bid: 32, by: "rival", turn: "you" },
  { bid: 42, by: "you", turn: "rival" },
  { bid: 42, by: "you", turn: null },
  { bid: 42, by: "you", turn: null },
];

function Ring({ left }: { left: number }) {
  const r = 12;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid size-[30px] place-items-center">
      <svg viewBox="0 0 30 30" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="15" cy="15" r={r} fill="rgba(0,0,0,0.25)" stroke="rgba(255,255,255,0.15)" strokeWidth="3" />
        <motion.circle cx="15" cy="15" r={r} fill="none" stroke="#1CB0F6" strokeWidth="3" strokeLinecap="round" strokeDasharray={c} animate={{ strokeDashoffset: c * (1 - left / 30) }} transition={{ duration: 0.4 }} />
      </svg>
      <span className="relative text-[12px] font-black tabular-nums text-white">{left}</span>
    </span>
  );
}

export function Auction() {
  const s = useLoop(10, 650);
  const shown = Math.min(FACETS.length, s + 2);
  const bidding = s >= 3;
  const { bid, by, turn } = BIDS[s];
  const sold = s >= 8;
  const next = (bid ?? 2) + 10;
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0F1420]">
      <svg viewBox="0 0 320 200" className="absolute inset-0 size-full" aria-hidden>
        <g fill="#121212"><path d="M150 -10 L260 30 L230 90 L170 60 Z" /><path d="M250 120 L330 90 L330 210 L280 200 Z" /><path d="M-10 150 L40 120 L70 210 L0 210 Z" /></g>
      </svg>

      <div className="absolute flex flex-col rounded-[13px] border-2 border-white/15 bg-brand-blue px-[7px] pb-[7px] pt-[8px]" style={{ left: 8, top: 12, width: 160, height: 182 }}>
        <span className="absolute -top-[7px] left-[60px] z-10 -rotate-6 rounded-[5px] bg-brand-orange px-1.5 py-[2px] text-[6.5px] font-black uppercase tracking-wide text-white shadow-[0_2px_6px_rgba(0,0,0,0.45)]">2 rivals want this</span>
        <div className="flex items-center gap-1">
          <span className="flex h-[14px] items-center rounded-[5px] bg-black px-1.5 text-[7px] font-black uppercase text-brand-yellow">Forward</span>
          <span className="flex h-[14px] items-center rounded-[5px] bg-black/25 px-1.5 text-[7px] font-semibold uppercase text-white">Round 3</span>
        </div>
        <div className="mt-[5px] flex items-center gap-1">
          <span className="text-[10px] leading-none">❓</span>
          <span className="text-[8.5px] font-black uppercase text-white">Mystery player</span>
        </div>
        <div className="mt-[3px] flex items-center justify-center gap-1 text-[6.5px] font-bold uppercase text-white/90">
          <CalendarDays className="size-[8px] text-brand-green" />
          <span className="text-[7.5px] font-black text-brand-green">2019/20</span>clues
          <ArrowRight className="size-[7px] text-white/60" />
          <TrendingUp className="size-[8px] text-white/70" />
          <span className="text-[7.5px] font-black text-white">2025/26</span>value
        </div>
        <div className="mt-[3px] flex flex-col gap-[3px]">
          {FACETS.map((f, i) => (
            <div key={f.label} className="flex h-[16px] items-center gap-1.5 rounded-[6px] bg-black/25 px-1.5">
              <f.Icon className="size-[8px] shrink-0 text-white/75" />
              <span className="min-w-0 flex-1 truncate text-[7px] font-bold text-white/90">{f.label}</span>
              {i < shown
                ? <motion.span initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} className={cn("text-[8.5px] font-black tabular-nums", f.money ? "text-brand-yellow" : "text-white")}>{f.value}</motion.span>
                : <span className="h-[5px] w-5 rounded-full bg-white/25" />}
            </div>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-white/15 pt-[5px]">
          <span className="text-[6.5px] font-black uppercase tracking-wide text-white/80">Starting price</span>
          <span className="rounded-[6px] bg-black px-2 py-[2px] text-[10px] font-black tabular-nums text-brand-yellow">€12M</span>
        </div>
      </div>

      <div className="absolute flex items-center gap-2" style={{ left: 176, top: 8 }}>
        <Ring left={sold ? 0 : turn === "you" ? 14 : bidding ? 22 : 30} />
        <span className="text-[7px] font-black uppercase leading-tight text-white/60">{bidding ? <>Turn<br />clock</> : <>Clues<br />revealing…</>}</span>
      </div>

      <div className="absolute flex flex-col gap-[5px]" style={{ left: 176, top: 44, width: 136 }}>
        <div className="rounded-[10px] bg-black/25 px-2 py-[6px]">
          {bid !== null ? (
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[6px] font-black uppercase text-white/70">Highest bid</div>
                <motion.div key={bid} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="origin-left text-[17px] font-black leading-none tabular-nums text-brand-yellow" style={{ textShadow: "0 2px 10px rgba(255,229,0,0.3)" }}>€{bid}M</motion.div>
                <div className="mt-[3px] text-[6.5px] font-semibold text-white/70">{by === "you" ? "Your bid" : "by Rival"}</div>
              </div>
              <div className="text-right">
                <div className="text-[6px] font-black uppercase text-white/70">Budget</div>
                <div className="text-[17px] font-black leading-none tabular-nums text-white">€{sold ? 254 : 296}M</div>
                <div className="mt-[3px] text-[6.5px] font-semibold text-white/50">{Math.max(1, s - 3)} bids</div>
              </div>
            </div>
          ) : (
            <div className="py-[2px] text-center">
              <div className="text-[8px] font-black uppercase text-brand-green">{bidding ? "Bidding open" : "Study the clues"}</div>
              <div className="text-[15px] font-black tabular-nums text-white/60">€12M</div>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-[5px]">
          {[{ name: "Rival", status: by === "rival" ? "Leading" : "In", c: by === "rival" ? "border-brand-yellow/70 bg-brand-yellow/10" : "border-white/15", l: by === "rival" ? "text-brand-yellow" : "text-brand-green", m: "€310M" },
            { name: "Kowal 88", status: "Folded", c: "border-white/10 opacity-50", l: "text-white/50", m: "€340M" }].map((r) => (
            <div key={r.name} className={cn("flex flex-col rounded-[7px] border-[1.5px] px-1.5 py-[3px]", r.c, turn === "rival" && r.name === "Rival" && "ring-1 ring-brand-yellow/40")}>
              <span className="truncate text-[7px] font-black uppercase text-white/90">{r.name}</span>
              <span className="flex items-baseline justify-between"><span className={cn("text-[6px] font-black uppercase", r.l)}>{r.status}</span><span className="text-[6.5px] font-bold tabular-nums text-white/70">{r.m}</span></span>
            </div>
          ))}
        </div>
        <div className="flex h-[17px] items-center justify-between rounded-[7px] border-[1.5px] border-brand-red-soft/80 bg-black/20 px-2 text-[8px] font-semibold text-white">
          <span>{by === "you" ? "You" : "Rival"}</span><span className="font-black tabular-nums">{bid !== null ? `€${bid}M` : "—"}</span>
        </div>
        <span className="text-center text-[7px] font-black uppercase tracking-wide text-brand-yellow">{turn === "you" ? "Your turn" : sold ? "Sold to you!" : turn === "rival" ? "Rival is thinking…" : "Get ready"}</span>
        <div className="flex gap-[5px]">
          <span className={cn("flex h-[28px] items-center justify-center rounded-[9px] px-2.5 text-[9px] font-black uppercase", turn === "you" ? "bg-brand-red text-white" : "bg-white/10 text-white/30")}>Fold</span>
          <span className={cn("flex h-[28px] flex-1 flex-col items-center justify-center rounded-[9px] leading-none", turn === "you" ? "bg-brand-green text-white" : "bg-white/10 text-white/30")}>
            <span className="text-[11px] font-black uppercase">Bid €{next}M</span>
            <span className="mt-px text-[6px] font-semibold opacity-85">{bid !== null ? `€${bid}M + €10M raise` : "Opening bid"}</span>
          </span>
        </div>
      </div>

      <Presence>
        {sold && (
          <motion.div key="sold" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 22 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0F1420]/90">
            <span className="text-[34px] font-black uppercase italic leading-none text-brand-green">Sold!</span>
            <span className="mt-1 text-[11px] font-black uppercase text-white">Sold for <span className="text-brand-yellow">€42M</span></span>
          </motion.div>
        )}
      </Presence>
    </div>
  );
}
