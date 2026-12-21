/**
 * Drawing kit for the stadium scenes: every ground is a "bowl" seen from a little above, built from a superellipse
 * (n = 2 an oval, n ≈ 5 a rounded box, n ≥ 8 a rectangle) so one set of helpers draws the façade, the rim, the
 * seating inside and the roof ring. The scene's view box is 400×240: the horizon sits at y 168 and a bowl's base is an
 * ellipse whose nearest point touches y 232 (so its centre line is `FOOT - ry`).
 */

import type { ReactNode } from "react";

export const INK = "#0A1620";
export const HZ = 168;
export const FOOT = 232;
export const CX = 200;

export interface Mode {
  night: boolean;
  /** Document-unique id for gradients, clips and patterns. */
  id: (key: string) => string;
}

export const pick = <T,>(m: Mode, day: T, night: T): T => (m.night ? night : day);

type Pt = [number, number];
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Points along a superellipse from angle `from` to `to`; angles grow towards the viewer first (0 = right end). */
export function arc(cx: number, cy: number, rx: number, ry: number, n = 2, from = 0, to = Math.PI * 2, steps = 64): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    const c = Math.cos(a);
    const s = Math.sin(a);
    pts.push([r1(cx + rx * Math.sign(c) * Math.abs(c) ** (2 / n)), r1(cy + ry * Math.sign(s) * Math.abs(s) ** (2 / n))]);
  }
  return pts;
}

export const poly = (pts: Pt[], close = false) => `M${pts.map((p) => `${p[0]} ${p[1]}`).join("L")}${close ? "Z" : ""}`;
export const loop = (cx: number, cy: number, rx: number, ry: number, n = 2) => poly(arc(cx, cy, rx, ry, n, 0, Math.PI * 2, 96), true);
/** The half facing the viewer, right end to left end. */
export const nearHalf = (cx: number, cy: number, rx: number, ry: number, n = 2) => arc(cx, cy, rx, ry, n, 0, Math.PI, 56);
export const farHalf = (cx: number, cy: number, rx: number, ry: number, n = 2) => arc(cx, cy, rx, ry, n, Math.PI, Math.PI * 2, 56);
export const nearLine = (cx: number, y: number, rx: number, ry: number, n = 2) => poly(nearHalf(cx, y, rx, ry, n));

/** The outside wall from the rim at `top` down to the ground. */
export const facade = (cx: number, top: number, ground: number, rx: number, ry: number, n = 2) =>
  poly([...nearHalf(cx, top, rx, ry, n), ...nearHalf(cx, ground, rx, ry, n).reverse()], true);

/** Where angle `a` (0..π, the near side) lands on the wall: x and the drop below the wall's centre line. */
export function wallAt(cx: number, rx: number, ry: number, n: number, a: number) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: r1(cx + rx * Math.sign(c) * Math.abs(c) ** (2 / n)), dy: r1(ry * Math.abs(s) ** (2 / n)) };
}

/** Vertical lines on the wall, spaced evenly round the bowl (so they bunch up at the ends, like real perspective). */
export function ribs(cx: number, y1: number, y2: number, rx: number, ry: number, n: number, count: number, inset = 0.03) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const { x, dy } = wallAt(cx, rx, ry, n, Math.PI * (inset + ((1 - 2 * inset) * i) / Math.max(1, count - 1)));
    d += `M${x} ${r1(y1 + dy)}V${r1(y2 + dy)}`;
  }
  return d;
}

/** Wall gradient: darker at both ends so the bowl reads round. */
export function WallGrad({ id, base, edge }: { id: string; base: string; edge: string }) {
  return (
    <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stopColor={edge} />
      <stop offset="0.32" stopColor={base} />
      <stop offset="0.62" stopColor={base} />
      <stop offset="1" stopColor={edge} />
    </linearGradient>
  );
}

/** The seating seen through the rim: tiers from the rim inwards, then the pitch (with an optional running track). */
export function Bowl({ m, cx = CX, top, rx, ry, n = 2, tiers, track, pitchScale = 1 }: {
  m: Mode;
  cx?: number;
  top: number;
  rx: number;
  ry: number;
  n?: number;
  tiers: string[];
  track?: string;
  pitchScale?: number;
}) {
  const clip = m.id(`bowl${top}${rx}`);
  const step = track ? 0.1 : 0.12;
  const k = tiers.length;
  const prx = rx * (1 - k * step) * 0.86 * pitchScale;
  const pry = ry * (1 - k * step) * 0.8 * pitchScale;
  const py = top + k * ry * 0.04;
  const grass = pick(m, ["#3F9A4E", "#4FAE5C"], ["#2F8A45", "#3B9C52"]);
  const pclip = m.id(`pitch${top}${rx}`);
  // The pitch itself: a true rectangle (straight touchlines and goal lines) on a grass apron.
  const W = prx * 0.9;
  const H = pry * 0.8;
  const box = (s: 1 | -1) => `M${cx + s * W} ${py - H * 0.6}H${cx + s * (W - W * 0.32)}V${py + H * 0.6}H${cx + s * W}`;
  const stripes: ReactNode[] = [];
  for (let i = 0; i < 10; i++) {
    if (i % 2) stripes.push(<rect key={i} x={cx - W + (i * 2 * W) / 10} y={py - H} width={(2 * W) / 10} height={H * 2} fill={grass[1]} />);
  }
  return (
    <g>
      <defs>
        <clipPath id={clip}><path d={loop(cx, top, rx, ry, n)} /></clipPath>
        <clipPath id={pclip}><rect x={cx - W} y={py - H} width={2 * W} height={2 * H} /></clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        {tiers.map((c, i) => (
          <path key={i} d={loop(cx, top + i * ry * 0.04, rx * (1 - i * step), ry * (1 - i * step), n)} fill={c} />
        ))}
        {/* Row lines across the seating. */}
        {tiers.map((_, i) => (
          <path key={`r${i}`} d={loop(cx, top + i * ry * 0.04 + 0.8, rx * (1 - i * step - step / 2), ry * (1 - i * step - step / 2), n)} fill="none" stroke={INK} strokeOpacity={0.18} strokeWidth={0.7} />
        ))}
        {track && <path d={loop(cx, py, prx * 1.22, pry * 1.32, 2.6)} fill={track} />}
        {track && <path d={`${loop(cx, py, prx * 1.16, pry * 1.24, 2.6)}${loop(cx, py, prx * 1.09, pry * 1.15, 2.6)}`} fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={0.5} />}
        <path d={loop(cx, py, prx, pry, 7)} fill={grass[0]} />
        <rect x={cx - W} y={py - H} width={2 * W} height={2 * H} fill={grass[0]} />
        <g clipPath={`url(#${pclip})`}>{stripes}</g>
        <g fill="none" stroke="#fff" strokeOpacity={0.88} strokeWidth={0.8}>
          <rect x={cx - W} y={py - H} width={2 * W} height={2 * H} />
          <path d={`M${cx} ${py - H}V${py + H}${box(1)}${box(-1)}`} />
          <ellipse cx={cx} cy={py} rx={W * 0.16} ry={H * 0.28} />
        </g>
      </g>
      <path d={loop(cx, top, rx, ry, n)} fill="none" stroke={INK} strokeWidth={1.6} />
    </g>
  );
}

/** A roof ring round the rim (the opening shows the bowl underneath). */
export function RoofRing({ cx = CX, y, rx, ry, n = 2, inner = 0.74, innerY = 1, fill, stroke = INK }: {
  cx?: number;
  y: number;
  rx: number;
  ry: number;
  n?: number;
  inner?: number;
  innerY?: number;
  fill: string;
  stroke?: string;
}) {
  return (
    <g>
      <path d={`${loop(cx, y, rx, ry, n)}${loop(cx, y + ry * 0.08, rx * inner, ry * inner * innerY, n)}`} fill={fill} fillRule="evenodd" stroke={stroke} strokeWidth={1.4} strokeLinejoin="round" />
    </g>
  );
}

/** Off: the owner asked for no round glows over a ground (12-03). */
const HAZE_ON = false;

/** Floodlight haze over the bowl at night: the scene's one moving layer. */
export function Haze({ m, cx = CX, cy, rx, ry, color = "#FFF6D6", className }: { m: Mode; cx?: number; cy: number; rx: number; ry: number; color?: string; className?: string }) {
  // Owner 12-03: no round light blobs over the grounds. Kept as a switch so a scene can bring a glow back on purpose.
  if (!m.night || !HAZE_ON) return null;
  const g = m.id("haze");
  return (
    <g className={className}>
      <defs>
        <radialGradient id={g}>
          <stop offset="0" stopColor={color} stopOpacity={0.55} />
          <stop offset="0.55" stopColor={color} stopOpacity={0.18} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${g})`} />
    </g>
  );
}

/** A row of lit windows / LED dots along a wall line (night only). */
export function Lights({ m, d, color = "#FFE8A3", width = 1.6, dash = "1.5 4" }: { m: Mode; d: string; color?: string; width?: number; dash?: string }) {
  if (!m.night) return null;
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" />;
}

/** Background land: a ridge through `pts`, stretched flat far past both sides of the view box. */
export function Ridge({ pts, fill, y = HZ }: { pts: Pt[]; fill: string; y?: number }) {
  const first = pts[0] ?? [0, y];
  return <path d={`M-1200 ${y + 40}V${first[1]}H${first[0]}${pts.map((p) => `L${p[0]} ${p[1]}`).join("")}H1600V${y + 40}Z`} fill={fill} />;
}

/** The paved plaza round a ground's base, and its contact shadow. */
export const Footprint = ({ m, cx = CX, rx, ry, n = 2 }: { m: Mode; cx?: number; rx: number; ry: number; n?: number }) => (
  <g>
    <path d={loop(cx, FOOT - ry, rx + 34, ry + 12, Math.min(n, 4))} fill={pick(m, "#B8C1C7", "#1A2436")} />
    <path d={loop(cx, FOOT - ry + 3, rx + 6, ry + 4, n)} fill="#000" opacity={0.2} />
  </g>
);

/** A slim lattice mast (floodlight or pylon): base half-width `b`, top half-width `t`. */
export function Mast({ x, y1, y2, b = 3, t = 1.4, fill, lattice = true }: { x: number; y1: number; y2: number; b?: number; t?: number; fill: string; lattice?: boolean }) {
  const h = y1 - y2;
  let zig = "";
  if (lattice) {
    const seg = Math.max(4, Math.round(h / 7));
    for (let i = 0; i < seg; i++) {
      const ya = y1 - (h * i) / seg;
      const yb = y1 - (h * (i + 1)) / seg;
      const wa = b - ((b - t) * i) / seg;
      const wb = b - ((b - t) * (i + 1)) / seg;
      zig += i % 2 ? `M${r1(x + wa)} ${r1(ya)}L${r1(x - wb)} ${r1(yb)}` : `M${r1(x - wa)} ${r1(ya)}L${r1(x + wb)} ${r1(yb)}`;
    }
  }
  return (
    <g>
      <path d={`M${x - b} ${y1}L${x - t} ${y2}H${x + t}L${x + b} ${y1}Z`} fill={fill} stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
      {zig && <path d={zig} stroke={INK} strokeWidth={0.6} strokeOpacity={0.7} />}
    </g>
  );
}

/** A floodlight head: a small panel of lamps, lit at night (owner 12-03: no round halo round the lamps). */
export function LampHead({ m, x, y, w = 12, h = 6 }: { m: Mode; x: number; y: number; w?: number; h?: number }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={1} fill={pick(m, "#DDE3E8", "#FFF4C2")} stroke={INK} strokeWidth={1} />
      <path d={`M${x - w / 2 + w / 4} ${y - h / 2}V${y + h / 2}M${x} ${y - h / 2}V${y + h / 2}M${x + w / 4} ${y - h / 2}V${y + h / 2}`} stroke={INK} strokeWidth={0.5} strokeOpacity={0.5} />
    </g>
  );
}

/** Sky, stars, and the ground band, drawn well past the view box so a wide container never shows an edge. */
export function SkyAndGround({ m, sky, ground }: { m: Mode; sky: [string, string]; ground: string }) {
  const g = m.id("sky");
  const stars: Pt[] = [[30, 22], [88, 40], [140, 14], [262, 26], [318, 12], [372, 38], [-60, 30], [460, 24], [196, 6], [-140, 12], [540, 44]];
  return (
    <g>
      <defs>
        <linearGradient id={g} gradientUnits="userSpaceOnUse" x1="0" y1="-40" x2="0" y2={HZ}>
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect x={-1600} y={-1400} width={3600} height={1400 + HZ} fill={`url(#${g})`} />
      {m.night && stars.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 0.8 : 1.2} fill="#fff" opacity={0.7} />)}
      <rect x={-1600} y={HZ} width={3600} height={1400} fill={ground} />
      <rect x={-1600} y={HZ} width={3600} height={4} fill="#000" opacity={0.1} />
    </g>
  );
}
