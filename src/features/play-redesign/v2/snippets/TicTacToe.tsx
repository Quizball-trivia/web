"use client";

import { motion } from "motion/react";
import { CalendarDays, Shirt, Trophy } from "lucide-react";

import { cn } from "@/lib/utils";
import { P, CLUBS, FLAGS, useLoop, Crest } from "./kit";

/** The Play-page snapshot: loop step 7 — two squares each, your turn, a square picked and a name being typed. */
export const SNAPSHOT_AT = 7;

/*
 * The real board (football-grid MatchBoard + GridHud) scaled to the stage: yellow column clues, blue row clues, claimed
 * squares with a portrait and the claimant's colour, and the HUD's score pill, turn pill, timer and Skip / Draw buttons.
 */

const CYAN = "#1CB0F6";
const RED_SOFT = "#FF4B4B";
const CELL = 44;
const GAP = 3;

type Claim = { cell: number; mine: boolean; name: string; skin: string };
const OPENING: Claim[] = [{ cell: 4, mine: true, name: P[1], skin: "#E8B58F" }, { cell: 0, mine: false, name: P[6], skin: "#8C5A3C" }];
const MOVES: (Claim & { at: number })[] = [
  { cell: 2, mine: true, name: P[3], skin: "#F1C7A5", at: 3 },
  { cell: 8, mine: false, name: P[10], skin: "#C98E64", at: 5 },
  { cell: 6, mine: true, name: P[8], skin: "#6E4630", at: 8 },
];

function Camo() {
  return (
    <svg viewBox="0 0 320 200" className="absolute inset-0 size-full" aria-hidden>
      <rect width="320" height="200" fill="#0F1420" />
      <g fill="#121212" opacity="0.9">
        <path d="M-10 30 L60 10 L110 40 L80 80 L20 70 Z" />
        <path d="M140 -10 L230 20 L200 70 L150 50 Z" />
        <path d="M230 90 L330 60 L330 150 L270 140 Z" />
        <path d="M40 140 L120 120 L150 170 L90 210 L30 190 Z" />
      </g>
      <g fill="#12203A" opacity="0.7">
        <path d="M90 60 L170 80 L150 120 L100 110 Z" />
        <path d="M250 0 L320 0 L320 40 L270 50 Z" />
        <path d="M170 150 L250 160 L240 210 L180 210 Z" />
      </g>
    </svg>
  );
}

function Portrait({ skin }: { skin: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-[22px] rounded-full shadow-[0_2px_6px_rgba(0,0,0,.35)] ring-1 ring-white/60" aria-hidden>
      <rect width="24" height="24" fill="#D9DEE3" />
      <path d="M3 25 C4 18 8 16.5 12 16.5 C16 16.5 20 18 21 25 Z" fill="#2B3440" />
      <ellipse cx="12" cy="10.5" rx="4.6" ry="5.4" fill={skin} />
      <path d="M7.3 9 C7.3 5.2 9.5 4 12 4 C14.6 4 16.8 5.3 16.7 9 C15.5 7.4 13.8 6.9 12 6.9 C10.2 6.9 8.5 7.4 7.3 9 Z" fill="#2A1E17" />
    </svg>
  );
}

function Clue({ axis, icon, eyebrow, title }: { axis: "column" | "row"; icon: React.ReactNode; eyebrow?: string; title: string }) {
  return (
    <div className={cn("relative flex flex-col items-center justify-center gap-[2px] overflow-hidden rounded-[9px] border px-0.5 text-center",
      axis === "row" ? "border-white/10 bg-gradient-to-b from-brand-blue to-brand-blue/75 text-white" : "border-yellow-200/40 bg-gradient-to-b from-brand-yellow-soft to-brand-yellow text-black/80")}>
      <span className="absolute right-[3px] top-px text-[5px] font-bold opacity-45">ⓘ</span>
      <span className="flex h-[17px] items-center">{icon}</span>
      <span className="flex flex-col items-center leading-[1.05]">
        {eyebrow && <span className="text-[5.5px] font-medium opacity-75">{eyebrow}</span>}
        <span className="text-[7px] font-extrabold">{title}</span>
      </span>
    </div>
  );
}

function FlagIcon({ i }: { i: number }) {
  const [a, b, c] = FLAGS[i % FLAGS.length];
  return <span className="flex h-[13px] w-[19px] overflow-hidden"><span className="flex-1" style={{ background: a }} /><span className="flex-1" style={{ background: b }} /><span className="flex-1" style={{ background: c }} /></span>;
}

export function TicTacToe() {
  const s = useLoop(10, 650);
  const claims = [...OPENING, ...MOVES.filter((m) => s >= m.at)];
  const selected = s === 1 || s === 2 ? 2 : s === 7 ? 6 : null;
  const won = s >= 8;
  const yourTurn = !(s === 4 || s === 5);
  const timer = s === 4 ? 1 : s === 5 ? 0.6 : s === 0 || s === 6 ? 1 : s === 1 || s === 7 ? 0.78 : s === 2 ? 0.62 : 0.55;
  const mineCount = claims.filter((c) => c.mine).length;
  const typing = s === 2 ? `${P[3].slice(0, 4)}` : s === 7 ? P[8].slice(0, 6) : "";
  const status = s === 3 || s === 8 ? "Square claimed!" : null;
  const columns = [
    <Clue key="c0" axis="column" icon={<Crest c={CLUBS[0].c} c2={CLUBS[0].c2} size={13} />} title={CLUBS[0].name} />,
    <Clue key="c1" axis="column" icon={<Trophy className="size-[14px] text-brand-blue" strokeWidth={2.4} />} eyebrow="Winner" title="Lantern Cup" />,
    <Clue key="c2" axis="column" icon={<Shirt className="size-[14px]" strokeWidth={2.4} />} title="Forward" />,
  ];
  const rows = [
    <Clue key="r0" axis="row" icon={<Crest c={CLUBS[2].c} c2={CLUBS[2].c2} size={13} />} title={CLUBS[2].name} />,
    <Clue key="r1" axis="row" icon={<FlagIcon i={1} />} title="Ostmark" />,
    <Clue key="r2" axis="row" icon={<CalendarDays className="size-[14px] text-brand-yellow" strokeWidth={2.4} />} eyebrow="Born" title="1990–99" />,
  ];
  return (
    <div className="absolute inset-0 overflow-hidden">
      <Camo />
      <div className="absolute grid" style={{ left: 10, top: 8, gridTemplateColumns: `repeat(4, ${CELL}px)`, gridTemplateRows: `repeat(4, ${CELL}px)`, gap: GAP }}>
        <span />
        {columns}
        {[0, 1, 2].map((r) => [
          rows[r],
          ...[0, 1, 2].map((c) => {
            const cell = r * 3 + c;
            const claim = claims.find((k) => k.cell === cell);
            const line = won && [2, 4, 6].includes(cell);
            return (
              <div key={cell} className={cn("relative flex flex-col items-center justify-center gap-px overflow-hidden rounded-[9px] border-[1.5px] p-0.5",
                claim ? (claim.mine ? "border-brand-cyan bg-brand-cyan/20" : "border-brand-red-soft bg-brand-red-soft/15") : selected === cell ? "border-brand-cyan bg-brand-cyan/15" : "border-white/10 bg-white/[0.03]",
                line && "ring-2 ring-brand-green shadow-[0_0_12px_rgba(56,182,14,0.6)]")}>
                {claim ? (
                  <motion.span key={claim.name} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18 }} className="flex flex-col items-center gap-px">
                    <Portrait skin={claim.skin} />
                    <span className="max-w-[40px] truncate text-[6.5px] font-black leading-tight" style={{ color: claim.mine ? CYAN : RED_SOFT }}>{claim.name}</span>
                  </motion.span>
                ) : <span className="text-[10px] font-black text-white/15">·</span>}
              </div>
            );
          }),
        ])}
      </div>

      <div className="absolute flex flex-col" style={{ left: 204, top: 8, width: 108 }}>
        <div className="flex w-[72px] flex-col items-center">
          <span className="flex h-[26px] min-w-[60px] items-center justify-center rounded-[9px] bg-brand-blue px-2 text-[17px] font-black tabular-nums text-white">
            {won ? 1 : 0}<span className="mx-1 text-white/60">–</span>0
          </span>
          <span className="mt-0.5 text-[6px] font-bold uppercase tracking-wide text-white/50">Game 1 of 3</span>
        </div>
        <div className="mt-[7px] flex items-center justify-between text-[10px] font-black uppercase">
          <span style={{ color: CYAN }}>You · {mineCount}</span>
          <span style={{ color: RED_SOFT }}>{claims.length - mineCount} · Rival</span>
        </div>
        <span className={cn("mt-[7px] rounded-full py-[3px] text-center text-[9px] font-black uppercase tracking-wide",
          won ? "bg-brand-green text-white" : yourTurn ? "bg-brand-yellow text-black" : "bg-white/10 text-white/70")}>
          {won ? "You win!" : yourTurn ? "Your turn" : "Rival's turn"}
        </span>
        <div className="mt-[7px] flex items-center gap-1.5">
          <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-white/10">
            <motion.div className="h-full rounded-full bg-brand-yellow" animate={{ width: `${won ? 0 : timer * 100}%` }} transition={{ duration: 0.5, ease: "linear" }} />
          </div>
          <span className="w-[18px] text-right text-[13px] font-black tabular-nums text-brand-yellow">{won ? "–" : Math.round(timer * 40)}</span>
        </div>
        <div className="mt-[7px] flex gap-1.5">
          <span className="flex h-[22px] flex-1 items-center justify-center rounded-[7px] border-[1.5px] border-brand-red-soft/60 text-[7.5px] font-black uppercase tracking-wide text-brand-red-soft">Skip</span>
          <span className="flex h-[22px] flex-1 items-center justify-center rounded-[7px] border-[1.5px] border-brand-orange/70 text-[7.5px] font-black uppercase tracking-wide text-brand-orange">Draw</span>
        </div>
        <div className="mt-[9px] flex h-[30px] items-center rounded-[9px] border-[1.5px] border-brand-cyan/70 bg-surface-card px-2 text-[10px] font-bold text-white">
          {typing ? <>{typing}<span className="ml-px inline-block h-3 w-px animate-pulse bg-white" /></> : <span className="text-[7px] font-bold uppercase leading-tight text-white/45">{status ? <span className="text-brand-green">✓ {status}</span> : "Tap a square, name a footballer"}</span>}
        </div>
      </div>
    </div>
  );
}
