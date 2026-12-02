"use client";

import type { CSSProperties } from "react";
import { useLoop } from "./kit";

/** The Play-page snapshot: loop step 5 (the move drawn on the tactics board up to the shot, answers still open). */
export const SNAPSHOT_AT = 5;

/*
 * A faithful copy of the live tactics board (TacticsBoard2D): flat green pitch, ring players (red attack, navy defence,
 * amber keeper), ink arrows for carries and runs, thin white passes, the yellow shot. Board units: x 0..105, y 0..68.
 */
const L = 105;
const W = 68;
const INK = "rgba(15,26,20,0.82)";
type Kind = "carry" | "run" | "pass" | "shot";
type Pt = [number, number];
const MOVES: { kind: Kind; pts: Pt[]; who?: number }[] = [
  { kind: "carry", pts: [[36, 46], [46, 50], [55, 47]], who: 0 },
  { kind: "run", pts: [[60, 14], [67, 17], [72, 23]], who: 1 },
  { kind: "pass", pts: [[55, 47], [72, 23]] },
  { kind: "run", pts: [[64, 54], [77, 50], [88, 41]], who: 2 },
  { kind: "pass", pts: [[72, 23], [88, 41]] },
  { kind: "shot", pts: [[88, 41], [97, 37], [105, 33]] },
];
const DEFENCE: Pt[] = [[62, 34], [79, 29], [83, 52], [93, 22], [71, 44], [90, 47]];
const KEEPER: Pt = [101, 35];

function head(pts: Pt[]) {
  const [ex, ey] = pts[pts.length - 1];
  const [px, py] = pts[pts.length - 2];
  const len = Math.hypot(ex - px, ey - py) || 1;
  const [ux, uy] = [(ex - px) / len, (ey - py) / len];
  const [bx, by] = [ex - ux * 1.9, ey - uy * 1.9];
  return `M${ex} ${ey} L${bx - uy * 1.18} ${by + ux * 1.18} L${bx + uy * 1.18} ${by - ux * 1.18} Z`;
}

function Trail({ kind, pts }: { kind: Kind; pts: Pt[] }) {
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  const [ex, ey] = pts[pts.length - 1];
  if (kind === "pass") return <g><path d={d} fill="none" stroke="#fff" strokeWidth={0.5} /><circle cx={ex} cy={ey} r={0.95} fill="none" stroke="#fff" strokeWidth={0.5} /></g>;
  const color = kind === "shot" ? "#FFE500" : INK;
  return <g><path d={d} fill="none" stroke={color} strokeWidth={kind === "shot" ? 0.95 : kind === "run" ? 0.55 : 1.05} strokeDasharray={kind === "run" ? "0.9 1.5" : undefined} strokeLinecap="round" /><path d={head(pts)} fill={color} /></g>;
}

const OPTION: CSSProperties = { border: "1.5px solid #FFE500", boxShadow: "0 0 5px 1px rgba(255,229,0,0.25)" };

function optionStyle(state: "idle" | "locked" | "correct" | "dim"): CSSProperties {
  if (state === "correct") return { backgroundColor: "#38B60E", border: "1.5px solid transparent", boxShadow: "0 1px 5px 1px rgba(56,182,14,0.25)" };
  if (state === "locked") return { ...OPTION, backgroundColor: "rgba(255,229,0,0.14)", boxShadow: "0 0 8px 2px rgba(255,229,0,0.45)" };
  return { ...OPTION, opacity: state === "dim" ? 0.4 : 1 };
}

export function GuessTheGoal() {
  const s = useLoop(10, 560);
  const shown = Math.min(s + 1, MOVES.length);
  const scored = s >= 6;
  const picked = s >= 7;
  const revealed = s >= 8;
  const at = (who: number, base: Pt) => {
    const m = MOVES.findIndex((mv) => mv.who === who);
    return m >= 0 && m < shown ? MOVES[m].pts[MOVES[m].pts.length - 1] : base;
  };
  const attack: Pt[] = [at(0, [36, 46]), at(1, [60, 14]), at(2, [64, 54]), [44, 28]];
  const last = MOVES[shown - 1];
  const ball = scored ? [L + 1, 33] : last.pts[last.pts.length - 1];
  const options = ["Okafor vs Kestrel", "Vidal vs Brennow", "Marín vs Valdora"];
  return (
    <div className="flex h-full gap-2.5 bg-surface-page-alt p-3 pt-2.5 font-poppins text-white">
      <div className="flex w-[186px] shrink-0 flex-col gap-1">
        <div className="flex h-[16px] items-center justify-between gap-1.5 pl-[62px] text-[9px] font-black uppercase tracking-wider">
          <span className="text-white/45">Solved 2/5</span>
          {revealed ? <span className="text-brand-green-bright">+60 points</span> : <span className="text-brand-yellow">+{Math.max(60, 100 - shown * 8)} points</span>}
        </div>
        <div className="flex items-center gap-1">
          <span className="rounded-full bg-white/[0.07] px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide text-white/80">Move {shown}/{MOVES.length}</span>
          {!scored && <span className="rounded-full bg-white/[0.07] px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide" style={{ color: last.kind === "shot" ? "#FFE500" : "#fff" }}>{{ carry: "Dribble", run: "Run", pass: "Pass", shot: "Shot!" }[last.kind]}</span>}
        </div>
        <svg viewBox={`-3 -3 ${L + 8.6} ${W + 6}`} className="w-full overflow-hidden rounded-[10px] bg-black" aria-hidden>
          <rect x={-3} y={-3} width={L + 8.6} height={W + 6} fill="#5da95b" />
          {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={(L / 6) * i} y={0} width={L / 12} height={W} fill="rgba(255,255,255,0.045)" />)}
          <g fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={0.45}>
            <rect x={0} y={0} width={L} height={W} /><line x1={L / 2} y1={0} x2={L / 2} y2={W} /><circle cx={L / 2} cy={W / 2} r={9.15} />
            <rect x={L - 16.5} y={W / 2 - 20.16} width={16.5} height={40.32} /><rect x={L - 5.5} y={W / 2 - 9.16} width={5.5} height={18.32} />
            <rect x={0} y={W / 2 - 20.16} width={16.5} height={40.32} /><rect x={0} y={W / 2 - 9.16} width={5.5} height={18.32} />
          </g>
          <rect x={L} y={W / 2 - 3.66} width={2.4} height={7.32} fill="rgba(255,255,255,0.25)" stroke="#fff" strokeWidth={0.5} />
          {MOVES.slice(0, shown).map((m, i) => <Trail key={i} kind={m.kind} pts={m.pts} />)}
          {[...attack.map((p) => [p, "#e23c34"] as const), ...DEFENCE.map((p) => [p, "#1d3461"] as const), [KEEPER, "#f2a900"] as const].map(([[x, y], ring], i) => (
            <g key={i}><circle cx={x} cy={y + 0.5} r={2.1} fill="rgba(0,0,0,0.18)" /><circle cx={x} cy={y} r={2.1} fill="#fff" stroke={ring} strokeWidth={0.9} /></g>
          ))}
          <circle cx={ball[0]} cy={ball[1]} r={1.1} fill="#fff" stroke="#111" strokeWidth={0.35} />
          {scored && !picked && (
            <g><rect x={L / 2 + 10} y={6} width={32} height={10} rx={2.4} fill="rgba(10,16,12,0.78)" />
              <text x={L / 2 + 26} y={13.2} textAnchor="middle" fontSize={7} fontWeight={900} fill="#FFE500" style={{ letterSpacing: "0.08em" }}>GOAL!</text></g>
          )}
        </svg>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-[18px]">
        <p className="text-[8.5px] font-black uppercase tracking-wider text-white/45">Which goal is this?</p>
        {options.map((o, i) => (
          <div key={o} className="flex min-h-[36px] items-center justify-center rounded-[11px] px-1.5 text-center text-[9.5px] font-bold uppercase leading-[1.15]"
            style={optionStyle(revealed ? (i === 1 ? "correct" : "dim") : picked ? (i === 1 ? "locked" : "dim") : "idle")}>
            {o}
          </div>
        ))}
      </div>
    </div>
  );
}
