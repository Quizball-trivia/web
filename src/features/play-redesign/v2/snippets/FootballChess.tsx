"use client";

import type { CSSProperties, ReactNode } from "react";
import { motion } from "motion/react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { useLoop, pop } from "./kit";

/** The Play-page snapshot: two moves planned, the winger on the ball lining up the pass for a first-time shot. */
export const SNAPSHOT_AT = 2;

/*
 * A scaled replica of the real /football-chess screen (src/features/football-chess: Board, Scorebug, MovePanel, QuizOverlay):
 * the floodlit 9×11 checkerboard pitch, blue pucks for you and red for the rival, numbered plan arrows, the move tray.
 */

const W = 9, H = 11, ROWS = H + 1;
const BOARD_W = 141, BOARD_H = 188;
const ROOT = { "--grass-a": "#1e7e41", "--grass-b": "#197038", "--grass-edge": "#11502a" } as CSSProperties;
const YOU = "#1645FF", RIVAL = "#FF4B4B", GOLD = "#FFE500";

type Sq = [number, number];
const at = (f: number, r: number) => ({ left: `${(f / W) * 100}%`, top: `${((0.5 + (H - 1 - r)) / ROWS) * 100}%` });
const ballAt = ([f, r]: Sq, goal = false) => goal
  ? { left: `${((f + 0.34) / W) * 100}%`, top: `${(0.09 / ROWS) * 100}%` }
  : { left: `${((f + 0.6) / W) * 100}%`, top: `${((0.5 + (H - 1 - r) + 0.6) / ROWS) * 100}%` };
const spring = { type: "spring", stiffness: 170, damping: 22 } as const;

// invented line-ups: [number, role, file, rank]
const MINE: Array<[number, string, number, number]> = [[1, "GK", 4, 0], [4, "DF", 3, 1], [5, "DF", 5, 1], [8, "PM", 4, 3], [7, "WG", 1, 4]];
const THEIRS: Array<[number, string, number, number]> = [[1, "GK", 4, 10], [3, "DF", 2, 9], [4, "DF", 4, 9], [5, "DF", 6, 9], [8, "PM", 2, 7], [11, "WG", 6, 6], [9, "ST", 5, 5]];

const TRAY = ["No.9 runs forward", "No.11 dribbles forward", "No.11 to No.9, shot ≤4s"];

export function FootballChess() {
  const s = useLoop(10, 650);
  const planned = s <= 2 ? s : 3;
  const replay = s >= 6;
  const goal = s === 9;
  const nine: Sq = s === 0 ? [4, 6] : [4, 8];
  const eleven: Sq = s <= 1 || s === 6 ? [7, 4] : [7, 7];
  const ball = s >= 8 ? (goal ? ballAt([4, H], true) : ballAt(nine)) : ballAt(eleven);
  const phase = s <= 2 ? `Move ${s + 1} of 3` : s === 3 ? "Locked in" : s <= 5 ? "Question" : goal ? "Replay" : `Replay: move ${s - 5}`;
  const sel: Sq | null = s === 0 ? nine : s === 1 || s === 2 ? eleven : null;
  const dots: Sq[] = s === 0 ? [[3, 7], [4, 7], [5, 7], [4, 8], [3, 6], [5, 6], [4, 5], [3, 5], [2, 6]]
    : s === 1 ? [[7, 5], [7, 6], [7, 7], [6, 5], [8, 5], [6, 4], [8, 4], [6, 3], [8, 3]] : [];
  const rings: Sq[] = s === 2 ? [[8, 8], [7, 9], [5, 7], [4, 3]] : [];
  const beat = replay && !goal ? s - 6 : -1;

  return (
    <div className="absolute inset-0 flex gap-1.5 bg-[#071013] p-1.5 font-poppins text-white" style={ROOT}>
      <div className="relative shrink-0" style={{ width: BOARD_W, height: BOARD_H, perspective: 400 }}>
        <div className="relative size-full overflow-hidden rounded-[7px] bg-[#11502a] shadow-[0_0_0_1px_rgba(255,255,255,0.07)]" style={{ transform: "rotateX(11deg)", transformOrigin: "50% 100%" }}>
          <svg className="absolute inset-0 size-full" viewBox="0 0 90 120" aria-hidden>
            <PitchMarkings />
            {s === 2 && <rect x="30" y="0" width="30" height="5" fill="rgba(255,229,0,0.55)" />}
            {s === 2 && <text x="45" y="3.6" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="3.4" fill="#2a2400">≤4s</text>}
            {dots.map(([f, r]) => <circle key={`d${f}${r}`} cx={f * 10 + 5} cy={cy(r)} r="1.5" fill="rgba(255,255,255,0.92)" />)}
            {rings.map(([f, r]) => <circle key={`r${f}${r}`} cx={f * 10 + 5} cy={cy(r)} r="1.4" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth=".5" />)}
            <g opacity={replay ? 0.38 : 1}>
              {planned >= 1 && <Arrow a={[4, 6]} b={[4, 8]} n={1} />}
              {planned >= 2 && <Arrow a={[7, 4]} b={[7, 7]} n={2} />}
              {planned >= 3 && <><Arrow a={[7, 7]} b={[4, 8]} n={3} dash="2 1.2" /><Arrow a={[4, 8]} b={[4, H]} col={GOLD} /></>}
            </g>
            {beat === 0 && <Arrow a={[4, 6]} b={[4, 8]} n={1} col="#8FA6FF" />}
            {beat === 1 && <Arrow a={[7, 4]} b={[7, 7]} n={2} col="#8FA6FF" />}
            {beat === 2 && <><Arrow a={[7, 7]} b={[4, 8]} n={3} dash="2 1.2" col="#8FA6FF" /><Arrow a={[4, 8]} b={[4, H]} col={GOLD} /></>}
            {s === 2 && <Arrow a={[7, 7]} b={[4, 8]} dash="1.6 1.1" bend={0.12} />}
          </svg>

          {THEIRS.map(([n, role, f, r]) => <Puck key={`t${n}`} n={n} role={role} away style={at(f, r)} />)}
          {MINE.map(([n, role, f, r]) => <Puck key={`m${n}`} n={n} role={role} style={at(f, r)} />)}
          <Puck n={9} role="ST" sel={sel === nine} gold={s === 2} carry={s === 8} animate={at(...nine)} />
          <Puck n={11} role="WG" sel={sel === eleven} carry={s <= 7} animate={at(...eleven)} />

          <motion.div className="absolute z-[5] aspect-square drop-shadow-[0_1px_1px_rgba(0,0,0,0.55)]" style={{ width: (BOARD_W / W) * 0.4 }} animate={ball} transition={spring}>
            <svg viewBox="0 0 20 20" className="block size-full" aria-hidden><circle cx="10" cy="10" r="9.2" fill="#fbfbf8" stroke="#1a1a1a" strokeWidth="1" /><polygon points="10,6.3 13.5,8.9 12.2,13 7.8,13 6.5,8.9" fill="#1a1a1a" /></svg>
          </motion.div>

          {s === 2 && (
            <motion.div {...pop} className="absolute z-[9] -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-[5px] border border-white/25 bg-[rgba(6,10,28,0.94)] px-1.5 py-[3px] text-[8px] font-semibold leading-none shadow-[0_4px_10px_rgba(0,0,0,0.45)]" style={{ left: "52%", top: "21%" }}>
              Pass to No.9: <b className="font-bold text-brand-yellow">shot ≤4s</b>
            </motion.div>
          )}
          <Presence>
            {goal && (
              <motion.b {...pop} className="absolute inset-x-0 top-[38%] z-[8] text-center text-[33px] font-black uppercase italic leading-none text-brand-yellow [text-shadow:0_0_20px_rgba(255,229,0,0.5),0_4px_14px_rgba(0,0,0,0.6)]">
                Goal!
              </motion.b>
            )}
          </Presence>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Scorebug s={s} phase={phase} planned={planned} goal={goal} />
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 rounded-[10px] bg-[#0F1420] p-2 ring-1 ring-white/[0.07]">
          <div className="flex items-center justify-between gap-1">
            <span className="whitespace-nowrap text-[9.5px] font-extrabold uppercase leading-none">Your moves</span>
            <span className="flex shrink-0 gap-[3px]">
              <span className={cn("rounded-[6px] border border-white/15 px-1 py-[4px] text-[8px] font-bold leading-none", s === 0 || s >= 3 ? "text-white/30" : "text-white/70")}>Undo</span>
              <span className={cn("rounded-[6px] px-1.5 py-[5px] text-[9.5px] font-extrabold uppercase leading-none", s >= 3 ? "bg-white/10 text-white/40" : "bg-brand-green text-white")}>{s === 0 ? "Hold" : "Done"}</span>
            </span>
          </div>
          <ol className="grid flex-1 grid-cols-3 gap-1">
            {TRAY.map((t, k) => {
              const done = k < planned, next = s <= 2 && k === planned, shot = k === 2;
              const ok = replay && (goal || k < beat);
              return (
                <li key={k} className={cn("flex min-w-0 flex-col gap-0.5 rounded-[6px] border px-1 py-1 text-[7.5px] font-medium leading-[1.15]",
                  done ? cn("border-solid", ok ? "border-brand-green-light/70 bg-brand-green/10" : shot ? "border-brand-yellow/70 bg-brand-yellow/10" : "border-[#6684FF]/55 bg-brand-blue/15") : "border-dashed border-white/[0.16] bg-black/20 text-white/45",
                  beat === k && "shadow-[0_0_0_1.5px_rgba(255,229,0,.8)]")}>
                  <span className={cn("text-[11px] font-extrabold leading-none", !done ? "text-white/45" : ok ? "text-brand-green-light" : shot ? "text-brand-yellow" : "text-[#8FA6FF]")}>{k + 1}</span>
                  <span className="line-clamp-3">{done ? t : next ? "Next move" : ""}</span>
                </li>
              );
            })}
          </ol>
          <p className="line-clamp-2 min-h-[2.3em] text-[8px] leading-[1.15] text-white/70">
            {s <= 2 ? <><b className="font-semibold text-white">{s === 0 ? "No.9, striker." : "No.11, winger."}</b> Drag him to a dot, a ring or the goal.</>
              : s <= 5 ? <><b className="font-semibold text-white">Locked in:</b> 3 moves.</> : "Playing out the round…"}
          </p>
        </div>
      </div>

      <Presence>{(s === 4 || s === 5) && <Quiz key="q" answered={s === 5} />}</Presence>
    </div>
  );
}

const cy = (r: number) => (r >= H ? 2.6 : 10 + (H - 1 - r) * 10);

function Scorebug({ s, phase, planned, goal }: { s: number; phase: string; planned: number; goal: boolean }) {
  return (
    <div className="flex flex-col gap-1 rounded-[10px] bg-[#0F1420] px-1.5 pb-1 pt-1.5 ring-1 ring-white/[0.08]">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1">
        <div className="flex min-w-0 items-center gap-1">
          <i className="w-[3px] self-stretch rounded bg-brand-blue" />
          <div className="flex flex-col gap-[3px]">
            <b className="text-[10px] font-extrabold uppercase leading-none">You</b>
            {s === 3 ? <span className="w-fit whitespace-nowrap rounded-full bg-brand-green/20 px-1 py-px text-[6.5px] font-bold leading-none text-brand-green-light">Locked in</span>
              : <span className="flex gap-[2px]">{[0, 1, 2].map((k) => <i key={k} className={cn("h-[2.5px] w-2 rounded-sm", s <= 2 && k < planned ? "bg-[#6684FF]" : "bg-white/15")} />)}</span>}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-3.5 text-center text-[20px] font-black leading-none tabular-nums">{goal ? 1 : 0}</span>
          <span className="rounded-[4px] bg-brand-blue px-1 py-[3px] text-[9px] font-extrabold leading-none tabular-nums">14&apos;</span>
          <span className="w-3.5 text-center text-[20px] font-black leading-none tabular-nums">0</span>
        </div>
        <div className="flex min-w-0 items-center justify-end gap-1">
          <div className="flex flex-col items-end gap-[3px]">
            <b className="text-[10px] font-extrabold uppercase leading-none">Rival</b>
            {s <= 2 && <span className={cn("rounded-full px-1 py-px text-[6.5px] font-bold leading-none", s === 2 ? "bg-brand-green/20 text-brand-green-light" : "bg-white/10 text-white/70")}>{s === 2 ? "Ready" : "Planning"}</span>}
          </div>
          <i className="w-[3px] self-stretch rounded bg-[#FF4B4B]" />
        </div>
      </div>
      <div className="flex justify-center gap-1.5 text-[8px] leading-none text-white/55">
        <span>Round 4 of 20</span><b className="font-bold text-white">{phase}</b>
      </div>
      <div className="h-[2px] overflow-hidden rounded bg-white/10">
        {s <= 2 && <motion.i className="block h-full bg-[#6684FF]" animate={{ width: `${82 - s * 14}%` }} transition={{ duration: 0.6, ease: "linear" }} />}
      </div>
    </div>
  );
}

function Puck({ n, role, away, sel, gold, carry, style, animate }: { n: number; role: string; away?: boolean; sel?: boolean; gold?: boolean; carry?: boolean; style?: CSSProperties; animate?: { left: string; top: string } }) {
  const gk = role === "GK";
  return (
    <motion.div className="absolute z-[2] grid place-items-center" style={{ width: `${100 / W}%`, height: `${100 / ROWS}%`, ...style }} animate={animate} transition={spring}>
      {sel && <span className="absolute size-[92%] rounded-full shadow-[0_0_0_1.5px_#fff,0_0_10px_3px_rgba(255,255,255,0.4)]" />}
      {gold && <span className="absolute size-[104%] rounded-full border-2 border-brand-yellow shadow-[0_0_10px_rgba(255,229,0,0.8)]" />}
      <span className="relative grid aspect-square w-[80%] place-items-center rounded-full"
        style={{ background: gk ? "#141b33" : away ? RIVAL : YOU, boxShadow: `inset 0 0 0 1.5px ${gk ? (away ? "#ff8a8a" : "#6684ff") : "rgba(255,255,255,0.92)"}, 0 2px 3px -1px rgba(0,0,0,0.55)${carry ? ", 0 0 0 2px rgba(255,255,255,0.22), 0 0 8px rgba(255,255,255,0.35)" : ""}` }}>
        <b className="text-[7.5px] font-extrabold leading-none tabular-nums text-white">{n}</b>
      </span>
      <span className="absolute bottom-[-6%] left-1/2 -translate-x-1/2 rounded-[1.5px] bg-[rgba(6,10,28,0.8)] px-[2px] py-[1px] text-[4px] font-bold leading-none tracking-[0.04em] text-white">{role}</span>
    </motion.div>
  );
}

/** The coach's marker arrow from the real board, with a bigger step badge so it reads on a card. */
function Arrow({ a, b, col = "#fff", n, dash, bend = 0.12 }: { a: Sq; b: Sq; col?: string; n?: number; dash?: string; bend?: number }) {
  let x1 = a[0] * 10 + 5, y1 = cy(a[1]), x2 = b[0] * 10 + 5, y2 = cy(b[1]);
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const toGoal = b[1] >= H;
  x1 += ux * 3.4; y1 += uy * 3.4; x2 -= ux * (toGoal ? 0 : 3.6); y2 -= uy * (toGoal ? 0 : 3.6);
  const k = bend * len, mx = (x1 + x2) / 2 - uy * k, my = (y1 + y2) / 2 + ux * k;
  const bx = 0.25 * x1 + 0.5 * mx + 0.25 * x2, by = 0.25 * y1 + 0.5 * my + 0.25 * y2;
  const hx = x2 - ux * 0.2, hy = y2 - uy * 0.2, px = -uy, py = ux;
  return (
    <>
      <path d={`M${x1} ${y1} Q${mx} ${my} ${x2 - ux * 2} ${y2 - uy * 2}`} fill="none" stroke={col} strokeWidth="1.15" strokeLinecap="round" strokeDasharray={dash} />
      <path d={`M${hx} ${hy} L${hx - ux * 3.2 + px * 1.7} ${hy - uy * 3.2 + py * 1.7} L${hx - ux * 3.2 - px * 1.7} ${hy - uy * 3.2 - py * 1.7}Z`} fill={col} />
      {!!n && (
        <>
          <circle cx={bx} cy={by} r="3.5" fill="#0F1420" stroke={col} strokeWidth=".6" />
          <text x={bx} y={by + 1.5} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="4.3" fill="#fff">{n}</text>
        </>
      )}
    </>
  );
}

/** The real night pitch: 9 × 11 mown squares, floodlight, markings, goals with Quizball boards. */
function PitchMarkings() {
  const PW = 90, PH = 120, y0 = 5, y1 = PH - 5, mx = PW / 2, my = PH / 2;
  const L = { stroke: "#F3F6FF", strokeWidth: 0.5, fill: "none", strokeOpacity: 0.88 } as const;
  const squares: ReactNode[] = [];
  for (let r = 0; r < 11; r++) for (let f = 0; f < 9; f++) squares.push(<rect key={`${f}-${r}`} x={f * 10} y={y0 + r * 10} width="10" height="10" fill={(f + r) % 2 ? "var(--grass-b)" : "var(--grass-a)"} />);
  return (
    <>
      <defs>
        <radialGradient id="fcs-flood" cx="50%" cy="46%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset=".55" stopColor="#fff" stopOpacity=".04" /><stop offset="1" stopColor="#000" stopOpacity=".34" /></radialGradient>
      </defs>
      <rect x="0" y="0" width={PW} height={PH} fill="var(--grass-edge)" />
      {squares}
      <rect x="0" y="0" width={PW} height={PH} fill="url(#fcs-flood)" />
      <rect x=".4" y={y0} width={PW - 0.8} height={y1 - y0} {...L} />
      <line x1="0" y1={my} x2={PW} y2={my} stroke="#F3F6FF" strokeWidth=".7" strokeOpacity=".95" />
      <circle cx={mx} cy={my} r="11" {...L} />
      <rect x="20" y={y0} width="50" height="20" {...L} /><rect x="20" y={y1 - 20} width="50" height="20" {...L} />
      <rect x="30" y={y0} width="30" height="10" {...L} /><rect x="30" y={y1 - 10} width="30" height="10" {...L} />
      <path d={`M${mx - 7} ${y0 + 20} A8 8 0 0 0 ${mx + 7} ${y0 + 20}`} {...L} /><path d={`M${mx - 7} ${y1 - 20} A8 8 0 0 1 ${mx + 7} ${y1 - 20}`} {...L} />
      {[0.5, y1].map((gy) => (
        <g key={gy}>
          <rect x="30" y={gy} width="30" height="4.5" fill="rgba(255,255,255,.14)" stroke="#F3F6FF" strokeWidth=".4" />
          {[2, 63].map((x0) => (
            <g key={x0}>
              <rect x={x0} y={gy + 0.6} width="25" height="3.2" rx=".5" fill="#050918" />
              <text x={x0 + 12.5} y={gy + 3.1} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="2.4" letterSpacing=".3" fill="#5E7FFF">QUIZBALL</text>
            </g>
          ))}
        </g>
      ))}
    </>
  );
}

const OPTS = ["Kestrel", "Port Arlen", "Brennow", "Calloway"];

/** The question card over the whole screen, as in the real QuizOverlay. */
function Quiz({ answered }: { answered: boolean }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30 grid place-items-center bg-[rgba(3,6,20,.66)] p-3">
      <motion.div initial={{ y: 10, scale: 0.97 }} animate={{ y: 0, scale: 1 }} className="w-[250px] rounded-[12px] bg-[#0F1420] p-2.5 ring-1 ring-white/15 shadow-[0_20px_50px_-12px_rgba(0,0,0,.9)]">
        <div className="mb-1 flex items-center justify-between text-[8px] text-white/50">
          <b className="text-[9px] font-extrabold uppercase tracking-wider text-[#8FA6FF]">Question</b><span>Round 4 of 20</span>
        </div>
        <p className="mb-1.5 text-[12px] font-semibold leading-tight">Which club did Okafor start at?</p>
        <div className="relative mb-3">
          <div className="h-[3px] overflow-hidden rounded bg-white/10">
            <motion.i className="block h-full origin-left bg-[linear-gradient(90deg,#38B60E,#FFE500_65%,#FF6B6B)]" initial={{ scaleX: 1 }} animate={{ scaleX: answered ? 0.84 : 0.9 }} transition={{ duration: 0.6, ease: "linear" }} />
          </div>
          <span className="absolute -top-[2px] h-[7px] w-[1.5px] bg-brand-yellow shadow-[0_0_4px_#FFE500]" style={{ left: "66.7%" }}>
            <b className="absolute left-1/2 top-[8px] -translate-x-1/2 whitespace-nowrap text-[7px] font-bold leading-none text-brand-yellow">Shot 4s</b>
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          {OPTS.map((o, k) => {
            const right = answered && k === 2;
            return (
              <div key={o} className={cn("flex h-[22px] items-center gap-1.5 rounded-[7px] border px-1.5 text-[10px] font-semibold leading-none", right ? "border-brand-green-light bg-brand-green/25" : "border-white/20 bg-white/[0.05]")}>
                <span className={cn("grid size-3 shrink-0 place-items-center rounded-[3px] text-[7px] font-bold", right ? "bg-brand-green-light text-black" : "bg-white/10 text-white/55")}>{k + 1}</span>{o}
              </div>
            );
          })}
        </div>
        {answered && (
          <div className="mt-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-1 text-center text-[8.5px] font-bold tabular-nums">
            <span className="rounded-[6px] bg-black/25 py-1 text-brand-green-light">You <Check className="inline size-2.5" strokeWidth={3} /> 1.8s</span>
            <span className="text-[9px] font-black uppercase text-brand-yellow">You go first</span>
            <span className="rounded-[6px] bg-black/25 py-1 text-brand-green-light">Rival <Check className="inline size-2.5" strokeWidth={3} /> 3.4s</span>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
