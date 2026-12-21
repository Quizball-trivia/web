"use client";

import { motion } from "motion/react";
import { Crown, Gavel } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: loop step 6 — you hold the highest bid at €20M, paddle up, the clock running. */
export const SNAPSHOT_AT = 6;

/*
 * Auction 2.0 on the stage: the auction room. The lot hangs in a gold frame on the back wall (a named footballer, his
 * rating hidden until the hammer falls), four managers stand below with numbered paddles and bid in the open against
 * a clock that every bid resets, and the dock holds the price and Fold / +1 / +5 / All in.
 * Invented players and managers only.
 */

const GOLD = "#D7A53A";
const MANAGERS = [
  { name: "You", color: "#1645FF", x: 46, budget: 214, line: "MID 2/3" },
  { name: "Kowal", color: "#E04242", x: 122, budget: 188, line: "MID 1/3" },
  { name: "Ibarra", color: "#38B60E", x: 198, budget: 241, line: "MID 3/3" },
  { name: "Drago", color: "#FF9600", x: 274, budget: 96, line: "MID 2/3" },
] as const;

/* Per step: the highest bid (€M), who holds it (index into MANAGERS) and the seconds left on the clock. */
const BIDS: { bid: number | null; by: number | null; clock: number }[] = [
  { bid: null, by: null, clock: 10 },
  { bid: 3, by: 1, clock: 10 },
  { bid: 8, by: 0, clock: 10 },
  { bid: 9, by: 3, clock: 10 },
  { bid: 14, by: 0, clock: 10 },
  { bid: 15, by: 1, clock: 10 },
  { bid: 20, by: 0, clock: 8 },
  { bid: 20, by: 0, clock: 3 },
  { bid: 20, by: 0, clock: 0 },
  { bid: 20, by: 0, clock: 0 },
];
const RATING = 91;

/** A manager at the table: a simple figure in the team colour, the numbered paddle up while they hold the bid. */
function Manager({ index, raised, leading, bid, out, sold }: { index: number; raised: boolean; leading: boolean; bid: number | null; out: boolean; sold: boolean }) {
  const m = MANAGERS[index];
  return (
    <div className="absolute flex w-[68px] -translate-x-1/2 flex-col items-center" style={{ left: m.x, top: 92 }}>
      <Presence>
        {raised && bid !== null && !sold && (
          <motion.span key={bid} initial={{ y: 6, opacity: 0, scale: 0.6 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 520, damping: 24 }}
            className="absolute -top-[13px] z-10 rounded-full bg-brand-yellow px-1.5 text-[8px] font-black leading-[12px] tabular-nums text-black shadow-[0_2px_6px_rgba(0,0,0,0.5)]">€{bid}M</motion.span>
        )}
      </Presence>
      <div className={cn("relative h-[46px] w-[44px] transition-opacity", out && "opacity-45")}>
        {/* The paddle: down by the side, up on a bid. */}
        <motion.span className="absolute left-[30px] top-[14px] flex origin-bottom flex-col items-center" initial={false} animate={{ rotate: raised ? 8 : 78, y: raised ? -16 : 4 }} transition={{ type: "spring", stiffness: 360, damping: 20 }}>
          <span className="grid size-[13px] place-items-center rounded-full text-[7px] font-black leading-none text-white ring-1 ring-white/70" style={{ backgroundColor: m.color }}>{index + 1}</span>
          <span className="h-[9px] w-[2px] rounded-b-full bg-[#C9A36A]" />
        </motion.span>
        <span className="absolute left-[13px] top-0 size-[16px] rounded-full bg-[#F2C29A] ring-1 ring-black/25" />
        <span className="absolute left-[14px] top-[-1px] h-[7px] w-[14px] rounded-t-full bg-[#3A2A1E]" />
        <span className="absolute left-[6px] top-[17px] h-[29px] w-[30px] rounded-t-[11px]" style={{ backgroundColor: m.color, boxShadow: "inset 0 -8px 0 rgba(0,0,0,0.22)" }} />
        {leading && <Crown className="absolute left-[14px] top-[-11px] size-[14px] fill-brand-yellow text-brand-yellow" />}
      </div>
      <div className={cn("-mt-[3px] flex w-full flex-col items-center rounded-[6px] bg-black/70 px-1 py-[2px] leading-none ring-1", leading ? "ring-brand-yellow/80" : "ring-white/10")}>
        <span className="max-w-full truncate text-[7px] font-black uppercase text-white">{m.name}</span>
        <span className="mt-[2px] flex w-full items-baseline justify-between gap-1">
          <span className="text-[7px] font-black tabular-nums text-brand-yellow">€{sold && index === 0 ? m.budget - 20 : m.budget}M</span>
          <span className="text-[5.5px] font-bold uppercase text-white/60">{out ? "Out" : m.line}</span>
        </span>
      </div>
    </div>
  );
}

function BidButton({ children, tone, live }: { children: React.ReactNode; tone: string; live: boolean }) {
  return <span className={cn("flex h-[19px] items-center justify-center rounded-[7px] px-2 text-[8px] font-black uppercase leading-none", live ? tone : "bg-white/10 text-white/30")}>{children}</span>;
}

export function Auction() {
  const s = useLoop(10, 650);
  const { bid, by, clock } = BIDS[s];
  const sold = s >= 8;
  const live = !sold;
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#141019]">
      {/* The room: a panelled back wall, the floor, a warm light on the lot. */}
      <div className="absolute inset-x-0 top-0 h-[138px]" style={{ background: "linear-gradient(180deg, #2A1B2E 0%, #3A2434 100%)" }} aria-hidden />
      <div className="absolute inset-x-0 top-0 h-[138px] opacity-25" style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0 38px, rgba(0,0,0,0.55) 38px 40px)" }} aria-hidden />
      <div className="absolute left-1/2 top-[-30px] size-[190px] -translate-x-1/2 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(255,214,130,0.32), transparent)" }} aria-hidden />
      <div className="absolute inset-x-0 bottom-0 top-[138px]" style={{ background: "linear-gradient(180deg, #4A2B22 0%, #23140F 100%)" }} aria-hidden />

      <div className="absolute inset-x-2 top-[5px] flex items-center justify-between text-[6.5px] font-black uppercase tracking-wide">
        <span className="text-white/80">Lot 7 <span className="text-white/45">· 4 to sign</span></span>
        <span className="rounded-full bg-black/45 px-1.5 py-[2px] text-white/85">My squad 7/11</span>
      </div>

      {/* The lot, framed in gold on the wall. */}
      <div className="absolute left-1/2 flex -translate-x-1/2 gap-[7px] rounded-[7px] bg-[#101626] p-[6px] shadow-[0_8px_18px_rgba(0,0,0,0.55)]" style={{ top: 17, width: 156, height: 68, border: `2.5px solid ${GOLD}` }}>
        <div className="relative h-full w-[42px] shrink-0 overflow-hidden rounded-[4px] bg-gradient-to-b from-[#2B3A5E] to-[#18233F]">
          <span className="absolute left-1/2 top-[8px] size-[17px] -translate-x-1/2 rounded-full bg-[#F2C29A]" />
          <span className="absolute left-1/2 top-[6px] h-[8px] w-[17px] -translate-x-1/2 rounded-t-full bg-[#5A3A22]" />
          <span className="absolute bottom-0 left-1/2 h-[24px] w-[36px] -translate-x-1/2 rounded-t-[14px] bg-brand-red-soft" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-[20px] items-start gap-1">
            <span className="rounded-[4px] bg-brand-yellow px-1 text-[7px] font-black leading-[11px] text-black">CM</span>
            <span className="rounded-[4px] bg-white/10 px-1 text-[6px] font-bold uppercase leading-[11px] text-white/75">Prime form</span>
          </div>
          <span className="truncate text-[12px] font-black uppercase leading-[1.25] text-white">Lindqvist</span>
          <span className="truncate text-[6.5px] font-semibold leading-[1.3] text-white/60">Valdora · Liga Aurora</span>
          <span className="mt-auto text-[5.5px] font-semibold leading-[1.15] text-white/50">{sold ? "Rating revealed" : "Rating revealed when sold"}</span>
          <motion.span key={sold ? "r" : "q"} initial={sold ? { rotateY: 90, scale: 1.3 } : false} animate={{ rotateY: 0, scale: 1 }} transition={{ type: "spring", stiffness: 320, damping: 18 }}
            className={cn("absolute right-[5px] top-[5px] grid h-[20px] w-[24px] place-items-center rounded-[6px] text-[13px] font-black leading-none tabular-nums", sold ? "bg-brand-yellow text-black" : "bg-white/10 text-white/70 ring-1 ring-white/20")}>
            {sold ? RATING : "?"}
          </motion.span>
        </div>
      </div>

      {MANAGERS.map((m, i) => (
        <Manager key={m.name} index={i} raised={by === i} leading={by === i} bid={bid} out={i === 2} sold={sold} />
      ))}

      {/* The dock: the clock every bid resets, the price, the bid controls. */}
      <div className="absolute inset-x-0 bottom-0 flex h-[34px] flex-col bg-black/75">
        <div className="h-[3px] bg-white/10">
          <motion.div className={cn("h-full origin-left", clock <= 3 ? "bg-brand-red-soft" : "bg-brand-yellow")} initial={false} animate={{ scaleX: clock / 10 }} transition={{ duration: clock === 10 ? 0.15 : 0.6, ease: "linear" }} />
        </div>
        <div className="flex flex-1 items-center gap-[4px] px-2">
          <span className="flex min-w-0 flex-1 flex-col leading-none">
            <span className="text-[13px] font-black tabular-nums text-brand-yellow">{bid !== null ? `€${bid}M` : "€3M"}</span>
            <span className="mt-[2px] truncate text-[5.5px] font-black uppercase tracking-wide text-white/60">
              {sold ? "Sold to you" : by === 0 ? "You have the highest bid" : by !== null ? `${MANAGERS[by].name} leads` : "Minimum price"}
            </span>
          </span>
          <BidButton tone="border-[1.5px] border-brand-red-soft text-brand-red-soft" live={live}>Fold</BidButton>
          <BidButton tone="bg-brand-green text-white" live={live}>+1</BidButton>
          <BidButton tone="bg-brand-green text-white" live={live}>+5</BidButton>
          <BidButton tone="bg-brand-yellow text-black" live={live}>All in</BidButton>
        </div>
      </div>

      <Presence>
        {sold && (
          <motion.div key="sold" initial={{ scale: 2.2, opacity: 0, rotate: -18 }} animate={{ scale: 1, opacity: 1, rotate: -10 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 20 }}
            className="absolute left-[22px] top-[40px] z-20 flex items-center gap-1 rounded-[6px] border-[2.5px] border-brand-green bg-black/55 px-2 py-[3px] text-brand-green">
            <Gavel className="size-[12px]" strokeWidth={2.6} />
            <span className="text-[15px] font-black uppercase italic leading-none">Sold</span>
          </motion.div>
        )}
      </Presence>
    </div>
  );
}
