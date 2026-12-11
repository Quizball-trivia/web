"use client";

import { motion } from "motion/react";

import { cn } from "@/lib/utils";
import { useLoop } from "./kit";

/** The Play-page snapshot: loop step 4 (every coin placed, Confirm bets lit). */
export const SNAPSHOT_AT = 4;

/** The daily screens' bg-pattern.webp, drawn as a few dark shapes (the image itself is too heavy for ~30 cards). */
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

/** MoneyDropGame's OPTION_COLORS: letter badge tint, slider fill and thumb ring. */
const COLORS = [
  { light: "bg-emerald-500/15", text: "text-emerald-400", fill: "#10B981" },
  { light: "bg-blue-500/15", text: "text-blue-400", fill: "#3B82F6" },
  { light: "bg-yellow-500/15", text: "text-yellow-400", fill: "#EAB308" },
  { light: "bg-purple-500/15", text: "text-purple-400", fill: "#A855F7" },
];

const OPTIONS = ["Valdora", "Port Arlen", "Kestrel", "Brennow"];
const RIGHT = 1;
const BETS = [[0, 0, 0, 0], [0, 300, 0, 0], [200, 600, 0, 0], [300, 600, 0, 100], [300, 600, 0, 100]];
const BANK = 1000;

function Bills({ amount }: { amount: number }) {
  const n = Math.min(Math.ceil(amount / 100), 10);
  return (
    <span className="flex h-[9px] justify-end">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="flex h-[9px] w-[15px] items-center justify-center rounded-[1.5px] border border-brand-green-deep bg-gradient-to-br from-brand-green-light to-brand-green text-[6px] font-bold leading-none text-white"
          style={{ marginLeft: i ? -4 : 0, rotate: `${(((i * 7 + 3) % 10) - 5) * 0.5}deg` }}>$</span>
      ))}
    </span>
  );
}

export function MoneyDrop() {
  const s = useLoop(10, 600);
  const reveal = s >= 5 && s <= 8;
  const bets = BETS[Math.min(s, 4)];
  const placed = bets.reduce((a, b) => a + b, 0);
  const allIn = placed === BANK;
  return (
    <div className="relative h-full overflow-hidden text-white">
      <Backdrop />
      <div className="relative flex h-full flex-col px-3 pt-2">
        {/* Question card: difficulty + category chips, the prompt. */}
        <div className="rounded-[14px] bg-surface-card/40 px-3 pb-1 pt-1">
          <div className="flex items-center gap-1">
            <span className="rounded-full bg-brand-orange/15 px-1.5 py-px text-[8px] font-bold uppercase text-brand-orange">Medium</span>
            <span className="rounded-full bg-brand-cyan/15 px-1.5 py-px text-[8px] font-bold text-brand-cyan">Transfers</span>
          </div>
          <p className="mt-0.5 text-center text-[12px] font-bold leading-snug">Where did Sørby start his career?</p>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-[9px] font-bold uppercase tracking-wider text-brand-slate">{reveal ? "Revealing answer…" : "Place your bets"}</span>
          {!reveal && <span className={cn("text-[10px] font-black tabular-nums", allIn ? "text-brand-green-light" : "text-brand-orange")}>{allIn ? "All in!" : `${(BANK - placed).toLocaleString("en")} remaining`}</span>}
        </div>
        <div className="mt-1 grid grid-cols-2 gap-1.5">
          {OPTIONS.map((o, i) => {
            const c = COLORS[i];
            const bet = bets[i];
            const won = reveal && i === RIGHT;
            const lost = reveal && i !== RIGHT && bet > 0;
            return (
              <motion.div key={o} animate={lost ? { y: 40, opacity: 0, scale: 0.85 } : { y: 0, opacity: reveal && !won ? 0.3 : 1, scale: 1 }} transition={{ duration: 0.7, ease: "easeIn" }}
                className={cn("h-[45px] rounded-[12px] px-2 py-1", won ? "border-[1.5px] border-brand-green/40 bg-brand-green/15" : lost ? "border-[1.5px] border-brand-red-soft/30 bg-brand-red-soft/10" : "bg-surface-card/40")}>
                <div className="flex h-[15px] items-center gap-1.5">
                  <span className={cn("flex size-[15px] shrink-0 items-center justify-center rounded-[4px] text-[8px] font-black", won ? "bg-brand-green-light text-white" : cn(c.light, c.text))}>{"ABCD"[i]}</span>
                  <span className={cn("min-w-0 flex-1 truncate text-[10.5px] font-bold", won && "text-brand-green-light")}>{o}</span>
                  {bet > 0 && <span className={cn("text-[10px] font-black tabular-nums", won ? "text-brand-green-light" : "text-brand-orange")}>{won ? `+${bet}` : bet}</span>}
                </div>
                {won ? (
                  <p className="mt-2 text-[9px] font-black uppercase tracking-wide text-brand-green-light">Saved {bet}</p>
                ) : (
                  <>
                    <div className="relative mt-[5px] h-[5px] rounded-full bg-white/10">
                      <motion.div className="absolute inset-y-0 left-0 rounded-full" style={{ background: c.fill }} animate={{ width: `${(bet / BANK) * 100}%` }} transition={{ type: "spring", stiffness: 160, damping: 22 }} />
                      <motion.span className="absolute top-1/2 size-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white" style={{ borderColor: c.fill }}
                        animate={{ left: `${Math.max(3, (bet / BANK) * 100)}%` }} transition={{ type: "spring", stiffness: 160, damping: 22 }} />
                    </div>
                    <div className="mt-[5px]">{bet > 0 && <Bills amount={bet} />}</div>
                  </>
                )}
              </motion.div>
            );
          })}
        </div>
        <div className={cn("mt-1.5 flex h-[24px] items-center justify-center rounded-[12px] text-[10px] font-semibold uppercase tracking-wide",
          reveal ? "invisible" : allIn ? "bg-brand-green text-white" : "bg-brand-green/30 text-white/40")}
          style={allIn && !reveal ? { boxShadow: "0 1.76px 6.334px 1.32px rgba(56, 182, 14, 0.25)" } : undefined}>
          {allIn ? "Confirm bets" : "Allocate all 1,000 coins"}
        </div>
      </div>
    </div>
  );
}
