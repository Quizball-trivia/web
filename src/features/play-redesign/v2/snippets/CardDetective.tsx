"use client";

import { motion } from "motion/react";
import { ArrowLeft, Flag as FlagIcon, Lightbulb, Lock, Send } from "lucide-react";

import { cn } from "@/lib/utils";
import { P, CLUBS, useLoop, typed, Crest, FLAGS } from "./kit";

/** The Play-page snapshot: loop step 5 (two clues bought on the gold card, the rest still locked with their prices). */
export const SNAPSHOT_AT = 5;

/*
 * A copy of the daily's DetectiveCard, drawn at its own 300×424 size and scaled down: gold card, locked clue chips with
 * their prices, the silhouette, the "? ? ?" name plate and the stat columns.
 */
const GOLD_BG = [
  "radial-gradient(135% 85% at 50% 0%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 40%)",
  "radial-gradient(130% 110% at 50% 104%, rgba(112,80,18,0.4) 0%, rgba(112,80,18,0) 52%)",
  "linear-gradient(180deg, #f9e6a4 0%, #f0d488 20%, #e5c164 48%, #d3ab46 76%, #c69b38 100%)",
].join(", ");
const CARD_SCALE = 0.425;

function LockChip({ cost, size = "md" }: { cost: number; size?: "lg" | "md" | "sm" }) {
  const dims = size === "lg" ? "h-[34px] px-2.5 text-[13px]" : size === "md" ? "h-[27px] px-2 text-[11px]" : "h-[22px] px-1.5 text-[10px]";
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-[6px] border-2 border-brand-yellow bg-fut-badge/85 font-black tabular-nums text-brand-yellow", dims)} style={{ boxShadow: "0 0 10px rgba(255,213,74,0.6)" }}>
      <Lock className={size === "lg" ? "size-4" : "size-3"} /> {cost}
    </span>
  );
}

function Slot({ h, open, lock, hint, children }: { h: number; open: boolean; lock: React.ReactNode; hint?: string; children: React.ReactNode }) {
  return (
    <div className="mb-1 flex w-full flex-col items-center justify-center" style={{ height: h }}>
      {open ? <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-0.5">{children}</motion.div>
        : <span className="flex flex-col items-center gap-0.5">{lock}{hint && <span className="text-[8px] font-black uppercase tracking-wider text-fut-ink/55">{hint}</span>}</span>}
    </div>
  );
}

function SlotLabel({ children }: { children: React.ReactNode }) {
  return <span className="max-w-[86px] truncate text-center text-[9px] font-bold uppercase leading-none tracking-wide text-fut-ink/80">{children}</span>;
}

function GoldCard({ nation, club, solved }: { nation: boolean; club: boolean; solved: boolean }) {
  const [a, b, c] = FLAGS[2];
  const stats: [string, number | null, number][] = [["PAC", null, 5], ["SHO", 61, 5], ["PAS", null, 5], ["DRI", null, 5], ["DEF", 84, 5], ["PHY", null, 5]];
  return (
    <div className="relative h-[424px] w-[300px] select-none overflow-hidden rounded-[22px]"
      style={{ background: GOLD_BG, boxShadow: solved ? "0 0 0 2px #38B60E, 0 20px 50px rgba(56,182,14,0.4)" : "0 18px 44px rgba(0,0,0,0.55)" }}>
      <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(116deg, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0) 24%, rgba(255,255,255,0) 60%, rgba(255,255,255,0.32) 78%, rgba(255,255,255,0) 100%)", mixBlendMode: "soft-light" }} />
      <div className="pointer-events-none absolute inset-[5px] rounded-[17px] border border-fut-border/25" />
      <span className="absolute right-3.5 top-3.5 z-30 rounded-lg bg-fut-badge/85 px-3 py-1.5 text-[15px] font-black uppercase tracking-wider text-fut-gold-light">Ed 26</span>
      <div className="relative h-[264px]">
        <svg viewBox="0 0 120 150" className="absolute bottom-0 right-3 h-[224px] w-auto" aria-hidden>
          <g fill="#33270a" fillOpacity="0.22"><circle cx="60" cy="46" r="30" /><path d="M14 150c0-30 20-52 46-52s46 22 46 52z" /></g>
        </svg>
        <div className="relative z-20 flex w-[96px] flex-col items-center pl-3.5 pt-5 text-fut-ink">
          <Slot h={48} open={solved} lock={<LockChip cost={30} size="lg" />} hint="OVR"><span className="text-[49px] font-black leading-[0.82] tracking-tight">84</span></Slot>
          <Slot h={30} open lock={null}><span className="text-[18px] font-black uppercase leading-none tracking-wide">CB</span></Slot>
          <span className="my-2 h-px w-10 bg-fut-ink/40" />
          <Slot h={40} open={nation || solved} lock={<LockChip cost={10} />} hint="Nation">
            <span className="flex h-[23px] w-[34px] overflow-hidden rounded-[3px] shadow-[0_1px_2px_rgba(0,0,0,0.4)]"><span className="flex-1" style={{ background: a }} /><span className="flex-1" style={{ background: b }} /><span className="flex-1" style={{ background: c }} /></span>
            <SlotLabel>Norvania</SlotLabel>
          </Slot>
          <Slot h={40} open={solved} lock={<LockChip cost={15} />} hint="League"><SlotLabel>Liga Norte</SlotLabel></Slot>
          <Slot h={40} open={club || solved} lock={<LockChip cost={20} />} hint="Club"><Crest c={CLUBS[2].c} c2={CLUBS[2].c2} size={26} /><SlotLabel>{CLUBS[2].name}</SlotLabel></Slot>
        </div>
      </div>
      <div className="relative z-10 mx-4 flex h-10 items-center justify-center">
        <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-fut-ink/45 to-transparent" />
        {solved ? <span className="truncate px-2 text-[21px] font-black uppercase tracking-wide text-fut-ink-deep">{P[5]}</span>
          : <span className="text-[23px] font-black tracking-[0.5em] text-fut-ink/45">? ? ?</span>}
      </div>
      <div className="relative z-10 mt-2 flex items-stretch justify-center px-4 pb-4 text-fut-ink-deep">
        {[stats.slice(0, 3), stats.slice(3)].map((col, i) => (
          <div key={i} className={cn("flex flex-col gap-2", i === 0 ? "pr-5" : "border-l border-fut-ink/25 pl-5")}>
            {col.map(([k, v, cost]) => (
              <div key={k} className="flex h-[26px] items-center gap-1.5">
                <span className="flex w-[52px] justify-end">{v !== null || solved ? <span className="text-[23px] font-black leading-none tabular-nums">{v ?? 70}</span> : <LockChip cost={cost} size="sm" />}</span>
                <span className="text-[12px] font-bold uppercase tracking-wide text-fut-ink/85">{k}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardDetective() {
  const s = useLoop(10, 520);
  const nation = s >= 2;
  const club = s >= 4;
  const solved = s >= 8;
  const budget = 100 - (nation ? 10 : 0) - (club ? 20 : 0);
  const draft = typed(P[5], s, 5, 3).toUpperCase();
  return (
    <div className="flex h-full gap-3 bg-surface-page-alt p-2.5 font-poppins text-white">
      <div className="shrink-0" style={{ width: 300 * CARD_SCALE, height: 424 * CARD_SCALE }}>
        <div className="origin-top-left" style={{ transform: `scale(${CARD_SCALE})` }}><GoldCard nation={nation} club={club} solved={solved} /></div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-[26px] items-stretch gap-1.5 pr-1">
          <span className="flex size-[26px] items-center justify-center rounded-full bg-white/[0.06] text-white/75"><ArrowLeft className="size-3.5" /></span>
          <span className="flex flex-1 items-center justify-center rounded-[10px] bg-brand-blue text-[11px] font-semibold">Card 2/5</span>
          <span className="flex min-w-[44px] items-center justify-center gap-1 rounded-[10px] bg-brand-blue px-1.5 text-[11px] font-semibold tabular-nums"><Lightbulb className="size-3 text-sky-300" />{budget}</span>
        </div>
        <p className="mt-2.5 text-[8.5px] font-black uppercase tracking-wider text-white/55">{solved ? "Solved" : "Tap a lock to buy that clue"}</p>
        <p className="mt-0.5 text-[11px] font-black uppercase tracking-wider text-brand-yellow">Today {solved ? 160 + budget : 160} pts</p>
        <p className="mt-1.5 flex items-start gap-1 text-[7.5px] font-semibold leading-snug text-white/45"><Lightbulb className="size-2.5 shrink-0 text-sky-300" />Hint budget resets every card</p>
        <div className="mt-auto">
          {solved ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-[12px] bg-white/[0.06] px-2 py-2 text-center">
              <p className="text-[13px] font-black leading-tight">{P[5]}</p>
              <p className="text-[9px] font-semibold text-white/70">Nice — +{budget}</p>
            </motion.div>
          ) : (
            <>
              <div className="relative flex h-[34px] items-center justify-center rounded-[10px] bg-brand-blue px-6 text-[11px] font-semibold uppercase">
                {draft ? <span>{draft}<span className="ml-px inline-block h-3 w-px animate-pulse bg-white align-middle" /></span> : <span className="normal-case text-white/50">Name the player…</span>}
                <Send className="absolute right-2.5 size-3.5 text-white/85" />
              </div>
              <div className="mt-1.5 flex items-center justify-end text-[8px] font-black uppercase tracking-wider text-white/45"><FlagIcon className="mr-1 size-2.5" />Give up</div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
