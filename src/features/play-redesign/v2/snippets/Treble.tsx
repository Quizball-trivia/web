"use client";

import { motion } from "motion/react";
import { AppWindow, Armchair, Bandage, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clover, Coins, Crown, RefreshCw, Zap } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { P, useLoop } from "./kit";

/** The Play-page snapshot: loop step 6 (landed on a league, the signing offers open). */
export const SNAPSHOT_AT = 6;

type Kind = "start" | "league" | "challenge" | "luck" | "jail" | "market" | "badLuck" | "toJail" | "legend";

/** The real board's 20 squares (Start top-left, clockwise) with invented leagues' short names. */
const BOARD: [Kind, string?][] = [
  ["start"], ["league", "AUR"], ["challenge"], ["league", "BRI"], ["luck"], ["jail"], ["challenge"], ["league", "NUB"], ["challenge"], ["league", "TRU"],
  ["market"], ["league", "MAR"], ["badLuck"], ["league", "SEL"], ["challenge"], ["toJail"], ["league", "PAM"], ["legend"], ["league", "DUN"], ["challenge"],
];

const STRIP: Record<Kind, string> = {
  start: "bg-brand-green", league: "bg-brand-blue", legend: "bg-brand-purple", challenge: "bg-brand-yellow", luck: "bg-brand-green-light",
  market: "bg-brand-orange", badLuck: "bg-brand-red-soft", jail: "bg-brand-red", toJail: "bg-brand-red",
};

const LABEL: Partial<Record<Kind, [string, string]>> = {
  start: ["New season", "text-brand-green-light"], challenge: ["Challenge", "text-brand-yellow"], luck: ["Luck", "text-brand-green-light"],
  jail: ["Suspended", "text-brand-red-light"], market: ["Transfers", "text-brand-orange"], badLuck: ["Injury", "text-brand-red-light"],
  toJail: ["Red card", "text-brand-red-light"], legend: ["Legends", "text-brand-purple"],
};

/** Seat colours in seat order, as the real tokens, avatars and banner stripe. */
const SEATS = [
  { name: "You", tone: "bg-brand-blue" },
  { name: "Golazo 88", tone: "bg-brand-orange" },
  { name: "Rabona 77", tone: "bg-brand-purple" },
  { name: "Tiki Taka 22", tone: "bg-brand-cyan" },
];

function cellOf(square: number) {
  if (square <= 5) return { row: 0, col: square };
  if (square <= 9) return { row: square - 5, col: 5 };
  if (square <= 15) return { row: 5, col: 15 - square };
  return { row: 20 - square, col: 0 };
}

function SquareIcon({ kind, short, small }: { kind: Kind; short?: string; small: boolean }) {
  const s = small ? "size-[11px]" : "size-[14px]";
  if (kind === "league") return <span className={cn("flex items-center justify-center rounded-[3px] bg-white font-black leading-none text-black", small ? "h-[10px] w-[15px] text-[5px]" : "h-[13px] w-[18px] text-[6px]")}>{short}</span>;
  if (kind === "toJail") return <span className={cn("rotate-[-10deg] rounded-[2px] bg-brand-red-soft shadow-[1px_1px_0_rgba(0,0,0,0.4)]", small ? "h-[10px] w-[8px]" : "h-[13px] w-[10px]")} />;
  if (kind === "challenge") {
    return (
      <span className="relative flex">
        <span className={cn("flex items-center justify-center rounded-[2px] bg-brand-blue ring-1 ring-white/60", small ? "h-[10px] w-[8px]" : "h-[12px] w-[10px]")}><span className="size-[4px] rounded-full bg-white" /></span>
        <Zap className="absolute -right-[5px] -top-[2px] size-[8px] fill-brand-yellow text-brand-yellow" />
      </span>
    );
  }
  const Icon = { start: RefreshCw, luck: Clover, jail: Armchair, market: AppWindow, badLuck: Bandage, legend: Crown }[kind];
  const tone = { start: "text-brand-green-light", luck: "fill-brand-green text-brand-green-light", jail: "fill-brand-blue text-brand-blue-soft", market: "fill-brand-blue/40 text-brand-blue-soft", badLuck: "fill-brand-red-pale text-brand-red-light", legend: "fill-brand-gold text-brand-gold" }[kind];
  return <Icon className={cn(s, tone)} strokeWidth={2.5} />;
}

function Cell({ square, active, occupied }: { square: number; active: boolean; occupied: boolean }) {
  const [kind, short] = BOARD[square];
  const { row, col } = cellOf(square);
  const label = LABEL[kind];
  return (
    <span className={cn("relative flex flex-col items-center overflow-hidden rounded-[3px] bg-surface-page-alt", active && "z-[5] ring-[1.5px] ring-brand-yellow")} style={{ gridRow: row + 1, gridColumn: col + 1 }}>
      <span className={cn("absolute inset-x-0 top-0 h-[2px]", STRIP[kind])} />
      <span className={cn("flex flex-col items-center justify-center gap-px pt-[3px]", occupied ? "h-[62%]" : "flex-1")}>
        <SquareIcon kind={kind} short={short} small={occupied} />
        {label && !occupied && <span className={cn("max-w-full truncate px-px text-[4.5px] font-bold leading-none", label[1])}>{label[0]}</span>}
      </span>
    </span>
  );
}

/** Die faces as the real 3D die: white, dark pips, a red one. */
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]], 2: [[27, 27], [73, 73]], 3: [[27, 27], [50, 50], [73, 73]], 4: [[27, 27], [73, 27], [27, 73], [73, 73]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[27, 25], [73, 25], [27, 50], [73, 50], [27, 75], [73, 75]],
};

function Die({ value, rolling }: { value: number; rolling: boolean }) {
  return (
    <motion.span key={rolling ? "roll" : value} initial={rolling ? { rotate: 0 } : { rotate: -70, scale: 0.7 }} animate={rolling ? { rotate: 360 } : { rotate: -14, scale: 1 }}
      transition={rolling ? { duration: 0.6, ease: "linear" } : { type: "spring", stiffness: 300, damping: 16 }}
      className="relative block size-[26px] rounded-[6px] bg-white shadow-[2px_3px_0_#c9ccd3,3px_6px_8px_rgba(0,0,0,0.45)]">
      {PIPS[value].map(([x, y], k) => <span key={k} className={cn("absolute -translate-x-1/2 -translate-y-1/2 rounded-full", value === 1 ? "size-[7px] bg-brand-red" : "size-[5px] bg-surface-page")} style={{ left: `${x}%`, top: `${y}%` }} />)}
    </motion.span>
  );
}

/** Token spot in the square's bottom lane, spread when several share it (same maths as the real Tokens). */
function spot(square: number, k: number, n: number) {
  const { row, col } = cellOf(square);
  const dx = (k - (n - 1) / 2) * Math.min(0.26, 0.78 / n);
  return { left: `${((col + 0.5 + dx) / 6) * 100}%`, top: `${((row + 0.8) / 6) * 100}%` };
}

const OFFERS = [{ n: P[0], club: "Valdora", pts: 8, price: 120 }, { n: P[3], club: "Port Arlen", pts: 7, price: 105 }, { n: P[6], club: "Kestrel", pts: 5, price: 75 }];

/** The real centre is a mown pitch (a photo); drawn here so the card loads nothing. */
function Pitch() {
  return (
    <div aria-hidden className="absolute inset-0" style={{ background: "repeating-linear-gradient(90deg, #3f7f26 0 14.28%, #3a7723 14.28% 28.56%)" }}>
      <span className="absolute inset-x-0 top-[7%] h-px bg-[#c9c25a]/70" />
      <span className="absolute inset-x-0 bottom-[7%] h-px bg-[#c9c25a]/70" />
      <span className="absolute inset-y-[7%] left-1/2 w-px bg-[#c9c25a]/70" />
      <span className="absolute left-1/2 top-1/2 size-[22%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#c9c25a]/70" />
    </div>
  );
}

const MY_PATH = [3, 3, 4, 5, 6, 7];

export function Treble() {
  const s = useLoop(12, 650);
  const mine = s < 8;
  const myPos = MY_PATH[Math.min(s, 5)];
  const botPos = s < 9 ? 11 : s === 9 ? 12 : 13;
  const pos = [myPos, botPos, 18, 0];
  const rolling = s === 1 || s === 8;
  const die = s === 0 ? 2 : s < 8 ? 4 : 2;
  const buying = s === 6 || s === 7;
  const signed = s >= 8;
  const bubble = s === 5 || s === 6 || s === 7 ? { text: "You rolled 4: Liga Nube", tone: "bg-surface-page text-white" }
    : signed && s < 10 ? { text: `You sign ${P[0]} for €120M (+8)`, tone: "bg-brand-green text-black" }
    : s >= 10 ? { text: "Golazo 88 rolled 2: Liga Selva", tone: "bg-surface-page text-white" } : null;
  const turn = mine ? 0 : 1;
  const me = { money: signed ? 160 : 280, points: signed ? 22 : 14 };
  const table = [
    { seat: 0, ...me },
    { seat: 1, money: 310, points: 12 },
    { seat: 2, money: 250, points: 15 },
    { seat: 3, money: 340, points: 9 },
  ].sort((a, b) => b.points - a.points);

  return (
    <div className="absolute inset-0 flex gap-2 py-[10px] pl-2 pr-[6px] text-white">
      <section className="relative aspect-square h-full shrink-0 rounded-[10px] bg-brand-blue p-[3px]">
        <div className="relative grid size-full grid-cols-6 grid-rows-6 gap-[2px]">
          {BOARD.map((_, sq) => <Cell key={sq} square={sq} active={sq === pos[turn] && !rolling && s !== 2 && s !== 3 && s !== 4} occupied={pos.includes(sq)} />)}
          <div className="relative overflow-hidden rounded-[6px]" style={{ gridRow: "2 / span 4", gridColumn: "2 / span 4" }}>
            <Pitch />
            <span aria-hidden className="absolute inset-0 text-white/70">
              <ChevronRight className="absolute left-[18%] top-0 size-[9px]" />
              <ChevronDown className="absolute right-0 top-[18%] size-[9px]" />
              <ChevronLeft className="absolute bottom-0 right-[18%] size-[9px]" />
              <ChevronUp className="absolute bottom-[18%] left-0 size-[9px]" />
            </span>
            <span className="absolute left-[30%] top-[24%]"><Die value={die} rolling={rolling} /></span>
            <div className="absolute inset-x-0 bottom-[7px] flex justify-center px-1">
              <Presence mode="wait">
                {s === 0 ? (
                  <motion.p key="hint" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-full bg-surface-page px-1.5 py-[2px] text-[6px] font-black uppercase text-brand-yellow">Drag &amp; throw the die</motion.p>
                ) : bubble ? (
                  <motion.p key={bubble.text} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn("rounded-[5px] px-1.5 py-[2px] text-center text-[6.5px] font-bold leading-tight", bubble.tone)}>{bubble.text}</motion.p>
                ) : null}
              </Presence>
            </div>
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {SEATS.map((seat, i) => {
              const same = pos.map((p, j) => (p === pos[i] ? j : -1)).filter((j) => j >= 0);
              return (
                <motion.span key={i} initial={false} animate={spot(pos[i], same.indexOf(i), same.length)} transition={{ type: "spring", stiffness: 380, damping: 24 }}
                  className={cn("absolute flex size-[12px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[6px] font-black ring-[1.5px]", seat.tone, i === 0 ? "z-20 ring-brand-yellow" : "z-10 ring-white", turn === i && "outline outline-[1.5px] outline-offset-1 outline-brand-yellow")}>
                  {seat.name.slice(0, 1)}
                </motion.span>
              );
            })}
          </div>
        </div>
      </section>

      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <div className={cn("flex items-center gap-1.5 overflow-hidden rounded-[10px] px-1.5 py-[5px]", mine ? "bg-brand-yellow text-black" : "bg-brand-blue text-white")}>
          {!mine && <span className="-my-[5px] -ml-1.5 w-[3px] self-stretch bg-brand-orange" />}
          <span className={cn("flex size-[20px] shrink-0 items-center justify-center rounded-full bg-surface-page text-[8px] font-black text-white ring-[1.5px]", mine ? "ring-black/70" : "ring-white")}>{SEATS[turn].name.slice(0, 1)}</span>
          <span className="min-w-0 flex-1">
            <span className={cn("block truncate font-black uppercase leading-tight", mine ? "text-[10.5px]" : "text-[8px]")}>{mine ? "Your turn" : "Golazo 88's turn"}</span>
            <span className="block truncate text-[7px] font-bold leading-tight opacity-80">{rolling || s === 0 ? (s === 0 ? "throw the die" : "throwing the die") : mine && s < 6 ? "throwing the die" : mine ? "signing a footballer" : "throwing the die"}</span>
          </span>
        </div>

        {buying ? (
          <div className="flex min-h-0 flex-1 flex-col rounded-[10px] bg-surface-page-alt p-1.5">
            <p className="flex items-center gap-1 text-[7.5px] font-black uppercase leading-tight">
              <span className="flex h-[12px] w-[17px] shrink-0 items-center justify-center rounded-[3px] bg-white text-[5.5px] text-black">NUB</span>Liga Nube: sign a player
            </p>
            <p className="mt-[2px] flex items-center gap-0.5 text-[6.5px] text-white/60"><Coins className="size-[7px]" />€280M · 14 pts</p>
            <div className="mt-[3px] grid gap-[3px]">
              {OFFERS.map((o, k) => (
                <motion.div key={o.n} animate={{ scale: s === 7 && k === 0 ? 0.97 : 1 }} className={cn("flex items-center gap-1 rounded-[6px] px-1 py-[2px]", s === 7 && k === 0 ? "bg-white/5" : "bg-white/10")}>
                  <span className="flex size-[17px] shrink-0 flex-col items-center justify-center rounded-[4px] bg-brand-blue">
                    <span className="text-[8.5px] font-black leading-none">{o.pts}</span><span className="text-[4.5px] font-black uppercase leading-none">pts</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[8px] font-black leading-tight">{o.n}</span>
                    <span className="block truncate text-[5.5px] leading-tight text-white/60">{o.club}</span>
                  </span>
                  <span className="flex flex-col items-end leading-none">
                    <span className="block text-[7.5px] font-black leading-none text-brand-yellow">€{o.price}M</span>
                    <span className="mt-px block text-[5px] font-bold text-white/60">→ {14 + o.pts} pts</span>
                    <span className="mt-px block rounded-[3px] bg-brand-green px-[3px] text-[5px] font-black uppercase leading-[7px] text-black">Sign</span>
                  </span>
                </motion.div>
              ))}
            </div>
            <span className="mt-[5px] rounded-[6px] border-[1.5px] border-white/25 py-px text-center text-[7px] font-bold">Not now</span>
          </div>
        ) : (
          <>
            {s === 0 ? <span className="rounded-[8px] border-[1.5px] border-brand-blue bg-brand-blue py-[5px] text-center text-[8px] font-bold">Or tap here to roll</span>
              : mine ? <span className="flex h-[22px] items-center justify-center rounded-[8px] bg-surface-page-alt text-[7px] font-bold text-white/50">Rolling…</span>
              : <span className="rounded-[10px] bg-surface-page-alt py-[6px] text-center text-[7.5px] font-bold text-white/80">Golazo 88 is rolling…</span>}
            <ol className="grid gap-[3px]">
              {table.map((r, rank) => (
                <li key={r.seat} className={cn("relative flex items-center gap-1 rounded-[5px] bg-surface-page-alt px-1 py-[2px]", r.seat === 0 && "ring-1 ring-brand-yellow")}>
                  <span className={cn("absolute inset-y-[3px] left-0 w-[1.5px] rounded-r-full", SEATS[r.seat].tone)} />
                  <span className="w-[6px] text-center text-[6.5px] font-black text-white/50">{rank + 1}</span>
                  <span className={cn("size-[11px] shrink-0 rounded-full", SEATS[r.seat].tone)} />
                  <span className="min-w-0 flex-1 truncate text-[7px] font-bold">{SEATS[r.seat].name}</span>
                  <span className="text-[7px] font-black">{r.points} pts</span>
                  <span className="text-[6.5px] font-bold text-brand-yellow">€{r.money}M</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
