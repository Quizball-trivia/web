"use client";

import { motion } from "motion/react";
import { Info, RefreshCw } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { CLUBS, pop, useLoop } from "./kit";

/** The Play-page snapshot: loop step 4, the pick screen with the landed squad listed (Pick 6 of 11). */
export const SNAPSHOT_AT = 4;

// Replica of the real pick screen (src/features/draft/DraftViews.tsx: SpinCard, DraftPitch, WalletStrip, ProgressStrip,
// SquadList), laid out like its desktop two-column board. Invented players and clubs only.

const tierBg = (r: number) => (r >= 85 ? "bg-brand-yellow text-surface-page" : r >= 75 ? "bg-brand-green text-white" : "bg-brand-blue text-white");
const priceTone = (price: number, each: number) => (price <= each ? "text-brand-green-light" : price <= each * 1.7 ? "text-brand-yellow" : "text-orange-400");

/** 4-3-3 places, as in draft.rules FORMATIONS. */
const SLOTS = [
  { id: "gk", label: "GK", x: 50, y: 91 }, { id: "lb", label: "LB", x: 13, y: 70 }, { id: "lcb", label: "CB", x: 37, y: 75 }, { id: "rcb", label: "CB", x: 63, y: 75 },
  { id: "rb", label: "RB", x: 87, y: 70 }, { id: "lcm", label: "CM", x: 26, y: 49 }, { id: "cm", label: "CM", x: 50, y: 53 }, { id: "rcm", label: "CM", x: 74, y: 49 },
  { id: "lw", label: "LW", x: 17, y: 23 }, { id: "st", label: "ST", x: 50, y: 16 }, { id: "rw", label: "RW", x: 83, y: 23 },
];

const SIGNED: Record<string, { name: string; r: number }> = {
  st: { name: "Marín", r: 90 }, lcm: { name: "Kowal", r: 78 }, cm: { name: "Vidal", r: 76 }, lcb: { name: "Ibarra", r: 74 }, rb: { name: "Sørby", r: 80 },
};
const ORDER = [74, 80, 78, 76, 90];

const SQUAD = [
  { name: "Teo Haddad", stat: "34 apps · 6 goals", r: 89, price: 43, to: "CB", slot: "rcb" },
  { name: "Ivo Lindqvist", stat: "16 clean sheets", r: 83, price: 35, to: "GK", slot: "gk" },
  { name: "Mats Okafor", stat: "7 goals · 2 assists", r: 82, price: 25, to: "CM", slot: "rcm" },
  { name: "Rui Petrescu", stat: "9 goals · 4 assists", r: 81, price: 27, to: "RW", slot: "rw" },
];

const TABS = [["GK", 1], ["DEF", 6], ["MID", 4], ["FWD", 6]] as const;
const ROLL = ["2009/10", "1998/99", "2021/22"];

function Reel({ label, value, sub, rolling, tone, k }: { label: string; value: string; sub?: string; rolling: boolean; tone: "blue" | "yellow"; k: string }) {
  const blue = tone === "blue";
  return (
    <div className={cn("relative min-w-0 overflow-hidden rounded-xl px-1.5 py-1.5 shadow-lg", blue ? "flex-1 bg-brand-blue text-white" : "w-[60px] shrink-0 bg-brand-yellow text-surface-page")}>
      <span aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0 h-1/2", blue ? "bg-white/10" : "bg-white/25")} />
      <p className={cn("relative text-[6.5px] font-bold uppercase tracking-[0.12em]", blue ? "text-white/70" : "text-surface-page/70")}>{label}</p>
      <motion.p key={k} initial={{ y: rolling ? -10 : -4, opacity: 0.3 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: rolling ? 0.12 : 0.3 }}
        className={cn("relative truncate text-[11.5px] font-black leading-tight", rolling && "blur-[0.6px]")}>{value}</motion.p>
      {sub && <p className={cn("relative truncate text-[7px] font-semibold", blue ? "text-white/75" : "text-surface-page/75")}>{sub}</p>}
    </div>
  );
}

function Pitch({ picks, fresh }: { picks: Record<string, { name: string; r: number }>; fresh: string | null }) {
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl bg-[#28780e] ring-1 ring-white/15">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        <g fill="none" stroke="#DDCA05" strokeWidth="1.2" vectorEffect="non-scaling-stroke">
          <line x1="7.3" y1="0" x2="7.3" y2="100" /><line x1="92.7" y1="0" x2="92.7" y2="100" /><line x1="7.3" y1="50" x2="92.7" y2="50" />
          <ellipse cx="50" cy="50" rx="10.3" ry="6.5" /><polyline points="30.6,0 30.6,9.5 69.4,9.5 69.4,0" /><polyline points="30.6,100 30.6,90.5 69.4,90.5 69.4,100" />
        </g>
      </svg>
      <div aria-hidden className="absolute inset-0 bg-black/10" />
      {SLOTS.map((s) => {
        const p = picks[s.id];
        return (
          <div key={s.id} className="absolute w-12 -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${s.x}%`, top: `${s.y}%` }}>
            {p ? (
              <motion.span {...(s.id === fresh ? pop : {})} className={cn("mx-auto flex size-[21px] items-center justify-center rounded-full text-[9.5px] font-black tabular-nums shadow-[0_2px_6px_rgba(0,0,0,0.45)] ring-[1.5px] ring-white", tierBg(p.r))}>{p.r}</motion.span>
            ) : (
              <span className="mx-auto flex size-[21px] items-center justify-center rounded-full border border-dashed border-white/70 bg-black/25 text-[7.5px] font-black text-white">{s.label}</span>
            )}
            {p && <span className="mx-auto mt-px block w-fit max-w-full truncate rounded-full bg-black/60 px-1 text-[6px] font-bold leading-[9px] text-white">{p.name}</span>}
          </div>
        );
      })}
    </div>
  );
}

export function Draft() {
  const s = useLoop(10, 600);
  // 0 armed · 1-2 reels rolling · 3-5 squad landed (5: top row pressed) · 6-9 signed, re-armed for the next spin
  const signed = s >= 6;
  const armed = s === 0 || signed;
  const rolling = s === 1 || s === 2;
  const listed = s >= 3 && s <= 5;
  const picks = signed ? { ...SIGNED, rcb: { name: "Haddad", r: 89 } } : SIGNED;
  const order = signed ? [...ORDER, 89] : ORDER;
  const left = signed ? 127 : 170;
  const each = signed ? 25 : 28;
  const club = armed ? "?" : rolling ? CLUBS[(s * 2) % CLUBS.length].name : CLUBS[3].name;
  const season = armed ? "?" : rolling ? ROLL[s] : "2013/14";
  return (
    <div className="flex h-full flex-col bg-surface-page-alt px-2 pb-2 pt-[7px] text-white">
      <div className="grid grid-cols-11 gap-[3px]">
        {Array.from({ length: 11 }, (_, i) => (
          <motion.span key={i} initial={false} animate={{ scaleY: order[i] ? 1 : 0.6 }} className={cn("h-[3px] origin-bottom rounded-full", order[i] ? tierBg(order[i]).split(" ")[0] : "bg-white/15")} />
        ))}
      </div>
      <div className="mt-[6px] flex min-h-0 flex-1 gap-2">
        <div className="flex w-[146px] shrink-0 flex-col gap-[5px]">
          <div className="flex gap-1.5">
            <Reel label="Club" value={club} sub={armed ? undefined : "First Division"} rolling={rolling} tone="blue" k={`c${club}`} />
            <Reel label="Season" value={season} rolling={rolling} tone="yellow" k={`s${season}`} />
          </div>
          <Pitch picks={picks} fresh={signed ? "rcb" : null} />
        </div>
        <div className="relative flex min-w-0 flex-1 flex-col gap-1">
          <div className="rounded-lg bg-white/[0.05] px-2 py-1">
            <div className="flex items-baseline justify-between gap-1 tabular-nums">
              <motion.span key={left} initial={{ opacity: 0.4, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-[13px] font-black leading-none text-brand-yellow">€{left}M</motion.span>
              <span className="truncate text-[7px] font-bold text-white/80">≈ €{each}M each</span>
            </div>
            <div className="mt-1 h-[3px] overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full rounded-full bg-brand-yellow" initial={false} animate={{ width: `${((300 - left) / 300) * 100}%` }} />
            </div>
          </div>
          <div className="grid grid-cols-5 gap-[3px]">
            <span className={cn("flex h-[17px] items-center justify-center rounded-md text-[7.5px] font-black", listed ? "bg-white text-surface-page" : "bg-surface-card text-white/80")}>All</span>
            {TABS.map(([t, n]) => (
              <span key={t} className="flex h-[17px] items-center justify-center gap-[2px] rounded-md bg-surface-card text-[7px] font-black text-white/80">
                {t}<span className="rounded-full bg-white/10 px-[2px] text-[6px] tabular-nums">{listed ? n : 0}</span>
              </span>
            ))}
          </div>
          {listed ? (
            <ul className="space-y-[3px]">
              {SQUAD.map((p, i) => (
                <motion.li key={p.name} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04, duration: 0.2 }}
                  className={cn("flex h-[27px] items-center gap-1.5 rounded-lg pl-1 pr-0.5", s === 5 && i === 0 ? "bg-brand-blue/40 ring-1 ring-brand-blue" : "bg-surface-card/90")}>
                  <span className={cn("flex size-[20px] shrink-0 items-center justify-center rounded-md text-[9.5px] font-black tabular-nums shadow-md", tierBg(p.r))}>{p.r}</span>
                  <span className="min-w-0 flex-1 leading-none">
                    <span className="block truncate text-[9px] font-bold">{p.name}</span>
                    <span className="mt-[2px] block truncate text-[6px] text-white/65">{p.stat}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-[2px] leading-none">
                    <span className={cn("text-[8.5px] font-black tabular-nums", priceTone(p.price, each))}>€{p.price}M</span>
                    <span className="rounded-[3px] bg-white/10 px-[3px] py-px text-[6px] font-black text-white/80">→ {p.to}</span>
                  </span>
                  <Info className="size-2 shrink-0 text-white/45" aria-hidden />
                </motion.li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-1.5 pb-3">
              <p className="text-[8px] font-semibold text-white/70">{rolling ? "Spinning…" : "Spin to see the squad"}</p>
              <span className={cn("flex h-7 w-full items-center justify-center gap-1 rounded-full bg-brand-green text-[11px] font-black uppercase tracking-wide text-white", rolling && "opacity-50")}>
                <RefreshCw className="size-3" aria-hidden />Spin
              </span>
            </div>
          )}
          <Presence>
            {signed && s <= 8 && (
              <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
                className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 rounded-full bg-white py-[3px] pl-2.5 pr-[3px] text-[8.5px] font-bold text-surface-page shadow-xl">
                <span className="min-w-0 flex-1 truncate">Haddad signed</span>
                <span className="rounded-full bg-brand-blue px-2 py-[3px] text-[7px] font-black uppercase text-white">Undo</span>
              </motion.div>
            )}
          </Presence>
        </div>
      </div>
    </div>
  );
}
