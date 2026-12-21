import { H, SIDE } from "../engine/engine";
import type { MatchState, Move } from "../engine/types";
import { moveTarget } from "../game/helpers";

export const W10 = 90, H10 = 120;
const cx = (f: number) => f * 10 + 5;
const cy = (r: number) => (r >= H ? 2.6 : r < 0 ? (H + 1) * 10 - 2.6 : 10 + (H - 1 - r) * 10);
export type Head = "w" | "b" | "r" | "g";
export const HEAD_FILL: Record<Head, string> = { w: "#fff", b: "#8FA6FF", r: "#FF8A8A", g: "#FFE500" };
export const ARROW = { you: "#8FA6FF", rival: "#FF8A8A", gold: "#FFE500", bad: "#FF8A8A", white: "#fff" };

/** The arrow-head markers, once per pitch. */
export function ArrowDefs() {
  return (
    <defs>
      {(Object.keys(HEAD_FILL) as Head[]).map((h) => (
        <marker key={h} id={`fc-ah-${h}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill={HEAD_FILL[h]} />
        </marker>
      ))}
    </defs>
  );
}

// a coach's marker arrow: slightly curved, shortened so it stops at the edge of the target; n draws a step number on it
export function Arrow({ a, b, col, head, w = 0.9, dash, bend = 0.14, n, leaves }: {
  a: [number, number]; b: [number, number]; col: string; head: Head; w?: number; dash?: string; bend?: number; n?: number; leaves?: boolean;
}) {
  let x1 = cx(a[0]), y1 = cy(a[1]), x2 = cx(b[0]), y2 = cy(b[1]);
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const toGoal = b[1] >= H || b[1] < 0;
  x1 += ux * 3.4; y1 += uy * 3.4; x2 -= ux * (toGoal ? 0 : 3.6); y2 -= uy * (toGoal ? 0 : 3.6);
  const k = bend * len, mx = (x1 + x2) / 2 - uy * k, my = (y1 + y2) / 2 + ux * k;
  let bx = 0.25 * x1 + 0.5 * mx + 0.25 * x2, by = 0.25 * y1 + 0.5 * my + 0.25 * y2;
  if (leaves && len < 16) { bx = cx(a[0]); by = cy(a[1]); }
  return (
    <>
      <path d={`M${x1.toFixed(2)} ${y1.toFixed(2)} Q${mx.toFixed(2)} ${my.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} markerEnd={`url(#fc-ah-${head})`} />
      {!!n && (
        <>
          <circle cx={bx.toFixed(2)} cy={by.toFixed(2)} r="2.5" fill="#0F1420" stroke={col} strokeWidth=".55" />
          <text x={bx.toFixed(2)} y={(by + 1.05).toFixed(2)} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="3" fill="#fff">{n}</text>
        </>
      )}
    </>
  );
}

// one look per kind of move: players run in solid lines, the ball travels in dashes (high arcs over players), shots in gold
export function MoveArrow({ st, m, col, head, n, w }: { st: MatchState; m: Move; col: string; head: Head; n?: number; w: number }) {
  const from: [number, number] = [st.pf[m.i], st.pr[m.i]];
  let to = moveTarget(st, m);
  if (m.k === "P" && m.x >= 0) to = [st.pf[m.x], st.pr[m.x]];
  const ball = m.k === "P", shot = m.k === "S";
  return (
    <>
      <Arrow a={from} b={to} col={shot ? ARROW.gold : col} head={shot ? "g" : head} w={w} dash={ball ? "2 1.2" : undefined} bend={ball && m.lf ? 0.32 : 0.12} n={n} leaves={m.k === "M" || m.k === "D"} />
      {m.k === "P" && m.v && m.x < 0 && <Arrow a={to} b={[m.v.gf, SIDE(m.i) === 0 ? H : -1]} col={ARROW.gold} head="g" w={w * 0.9} bend={0} />}
    </>
  );
}

/** The night pitch: 9 × 11 squares mown in a checkerboard, floodlit, Quizball boards behind each goal. */
export function PitchMarkings() {
  const PW = W10, PH = H10, y0 = 5, y1 = PH - 5, mx = PW / 2, my = PH / 2;
  const L = { stroke: "#F3F6FF", strokeWidth: 0.42, fill: "none", strokeOpacity: 0.88 } as const;
  const squares = [];
  for (let r = 0; r < 11; r++) for (let f = 0; f < 9; f++) squares.push(<rect key={`${f}-${r}`} x={f * 10} y={y0 + r * 10} width="10" height="10" fill={(f + r) % 2 ? "var(--grass-b)" : "var(--grass-a)"} />);
  const corners: Array<[number, number, number]> = [[0.4, y0, 0], [PW - 0.4, y0, 90], [0.4, y1, 270], [PW - 0.4, y1, 180]];
  return (
    <>
      <defs>
        <radialGradient id="fc-flood" cx="50%" cy="46%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset=".55" stopColor="#fff" stopOpacity=".04" /><stop offset="1" stopColor="#000" stopOpacity=".34" /></radialGradient>
        <pattern id="fc-mesh" width="1.6" height="1.6" patternUnits="userSpaceOnUse"><path d="M0 0L1.6 1.6M1.6 0L0 1.6" stroke="#fff" strokeWidth=".12" strokeOpacity=".55" /></pattern>
      </defs>
      <rect x="0" y="0" width={PW} height={PH} fill="var(--grass-edge)" />
      {squares}
      <rect x="0" y="0" width={PW} height={PH} fill="url(#fc-flood)" />
      <rect x=".4" y={y0} width={PW - 0.8} height={y1 - y0} {...L} />
      <line x1="0" y1={my} x2={PW} y2={my} stroke="#F3F6FF" strokeWidth=".6" strokeOpacity=".95" />
      <circle cx={mx} cy={my} r="11" {...L} /><circle cx={mx} cy={my} r=".8" fill="#F3F6FF" />
      <rect x="20" y={y0} width="50" height="20" {...L} /><rect x="20" y={y1 - 20} width="50" height="20" {...L} />
      <rect x="30" y={y0} width="30" height="10" {...L} /><rect x="30" y={y1 - 10} width="30" height="10" {...L} />
      <circle cx={mx} cy={y0 + 25} r=".7" fill="#F3F6FF" /><circle cx={mx} cy={y1 - 25} r=".7" fill="#F3F6FF" />
      <path d={`M${mx - 7} ${y0 + 20} A8 8 0 0 0 ${mx + 7} ${y0 + 20}`} {...L} /><path d={`M${mx - 7} ${y1 - 20} A8 8 0 0 1 ${mx + 7} ${y1 - 20}`} {...L} />
      {corners.map(([x, y, a]) => (
        <path key={a} d={`M${x + (a === 0 || a === 270 ? 1.6 : -1.6)} ${y} A1.6 1.6 0 0 ${a === 0 || a === 180 ? 0 : 1} ${x} ${y + (a < 180 ? 1.6 : -1.6)}`} {...L} />
      ))}
      {[0.5, y1].map((gy) => (
        <g key={gy}>
          <rect x="30" y={gy} width="30" height="4.5" fill="rgba(255,255,255,.08)" />
          <rect x="30" y={gy} width="30" height="4.5" fill="url(#fc-mesh)" stroke="#F3F6FF" strokeWidth=".4" />
          {[2, 63].map((x0) => (
            <g key={x0}>
              <rect x={x0} y={gy + 1} width="25" height="2.6" rx=".5" fill="#050918" />
              <text x={x0 + 12.5} y={gy + 3.05} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="2" letterSpacing=".3" fill="#5E7FFF">QUIZBALL</text>
            </g>
          ))}
        </g>
      ))}
    </>
  );
}
