/** Everything between the first row and the pitch: the tunnel the teams walk out of, the benches, fences, banners on the
 * wall, corner flags. Built into the ground's own meshes, so it costs no extra draws (glass is one more). */

import type { Ground } from './grounds';
import { dim, mixHex, type Mold, type P3 } from './mold';
import { CORE_X, CORE_Z, edgeAt, edgesOf, noise, type Corner, type Edge, type Part, type Row, type Side } from './shape';

export interface Tunnel {
  at: Side | Corner;
  /** Along the side, from its middle, in world units. */
  x?: number;
  /** An opening in the wall; stairs coming up out of the ground; a tube pulled out towards the pitch; a glass box. */
  kind: 'mouth' | 'steps' | 'tube' | 'glass';
  /** Frame or cover, and its second colour. */
  color: string;
  trim: string;
  /** Half its width. */
  half?: number;
  /** A carpet from the mouth to the touchline. */
  carpet?: string;
  /** The stairs' treads and their front edges. */
  tread?: [string, string];
}
export interface Benches {
  side: Side;
  /** From the middle of the side to the middle of each bench. */
  x: number;
  /** A clear curved roof standing free; a box with a solid roof; seats sunk into the first rows. */
  kind: 'shell' | 'box' | 'sunk';
  seat: string;
  roof: string;
  half?: number;
}
export interface Pitchside {
  /** What lies round the grass, and how much grass there is past the lines (goal side, touchline side). */
  strip: { color: string; past: [number, number]; round?: number; /** A thin line along its inner edge. */ line?: string };
  tunnel?: Tunnel;
  benches?: Benches;
  fence?: { parts: Part[]; kind: 'glass' | 'mesh' | 'rail'; high: number; color: string };
  /** Cloth hung along the front wall, one colour after the other. */
  banners?: { parts: Part[]; colors: string[]; /** Length of each, about. */ long: number };
  /** The nets (white at almost every real ground), and the poles behind that hold them back. */
  net: string[];
  poles?: string;
  /** Mats lying flat beside the goals. */
  mats?: [string, string];
  flag: string;
  /** The boards' own colours: back and words. */
  boards?: [string, string][];
}

/** Along the stand from the opening's middle, away from the pitch, and up. */
type At = (s: number, out: number, y: number) => P3;
const from = (e: Edge): At => (s, out, y) => [e.x + e.nx * out - e.nz * s, y, e.z + e.nz * out + e.nx * s];

/** The wall under the first row, and the boards in front of it, measured from the stand's edge. */
export const WALL = 5.6;
const BOARDS = 3.4;
const TUNNEL_H = 1.75;
export const halfOf = (t: Tunnel) => t.half ?? 1.7;

const isSide = (p: Part): p is Side => p === 'far' || p === 'near' || p === 'left' || p === 'right';
/** The middle of a part, moved along by `x`. */
function middle(part: Part, x = 0): Edge {
  const e = edgeAt(edgesOf(part), 0.5);
  return { ...e, x: e.x - e.nz * x, z: e.z + e.nx * x };
}

/** Seats that make way for the tunnel and for benches sunk into the stand. */
export function makesWay(g: Ground, part: Part, x: number, z: number, row: Row): boolean {
  if (row.tier || row.row > 4) return false;
  const p = g.side;
  const off = (e: Edge) => Math.abs(-(x - e.x) * e.nz + (z - e.z) * e.nx);
  if (p.tunnel?.at === part && row.row < 4 && off(middle(part, p.tunnel.x)) < halfOf(p.tunnel) + 0.75) return true;
  if (p.benches?.side !== part || p.benches.kind !== 'sunk' || row.row > 2) return false;
  return [-1, 1].some((s) => off(middle(part, s * p.benches!.x)) < (p.benches!.half ?? 3) + 0.5);
}
/** Where the boards leave a way through. */
export const gapOf = (g: Ground): { side: Side; at: number; half: number } | null => {
  const t = g.side.tunnel;
  return t && isSide(t.at) ? { side: t.at, at: t.x ?? 0, half: halfOf(t) + 0.5 } : null;
};

interface Molds { m: Mold; lit: Mold; glass: Mold }

const plate = (m: Mold, p: At, s: [number, number], out: [number, number], y: number, color: string) => m.quad(p(s[0], out[0], y), p(s[1], out[0], y), p(s[1], out[1], y), p(s[0], out[1], y), color);
/** A block seen from the pitch: front, both sides and the top. */
function block(m: Mold, p: At, s: [number, number], out: [number, number], y: [number, number], color: string) {
  m.quad(p(s[0], out[0], y[0]), p(s[1], out[0], y[0]), p(s[1], out[0], y[1]), p(s[0], out[0], y[1]), color);
  for (const k of s) m.quad(p(k, out[0], y[0]), p(k, out[1], y[0]), p(k, out[1], y[1]), p(k, out[0], y[1]), dim(color, 0.72));
  plate(m, p, s, out, y[1], mixHex(color, '#ffffff', 0.14));
}

/** The dark way in, with the lit corridor at its end. */
function corridor({ m, lit }: Molds, p: At, half: number, high: number, out: number) {
  m.quad(p(-half, out, 0), p(half, out, 0), p(half, out, high), p(-half, out, high), ['#10141a', '#05070a']);
  const [w, h] = [half * 0.42, high * 0.56];
  lit.quad(p(-w, out - 0.03, 0.12), p(w, out - 0.03, 0.12), p(w, out - 0.03, h), p(-w, out - 0.03, h), ['#6d6350', '#c9b98f']);
  // Lamps along its ceiling, closer together the further in.
  for (const [a, y] of [[0.8, 0.9], [0.62, 0.78], [0.5, 0.68]]) lit.quad(p(-half * a * 0.5, out - 0.04, high * y), p(half * a * 0.5, out - 0.04, high * y), p(half * a * 0.5, out - 0.04, high * y + 0.07), p(-half * a * 0.5, out - 0.04, high * y + 0.07), '#ffe9b8');
}

function tunnel(molds: Molds, t: Tunnel) {
  const { m, glass } = molds;
  const p = from(middle(t.at, t.x));
  const w = halfOf(t);
  const h = TUNNEL_H;
  if (t.carpet) plate(m, p, [-w * 0.7, w * 0.7], [0.1, WALL - 0.1], 0.004, t.carpet);
  if (t.kind === 'steps') {
    // Down into the ground: a dark pit, its steps, low walls and a rail round it, and a gate behind.
    const [a, b] = [1.1, WALL - 0.4];
    const steps = 6;
    for (let i = 0; i < steps; i += 1) {
      const [o0, o1] = [a + ((b - a) * i) / steps, a + ((b - a) * (i + 1)) / steps];
      plate(m, p, [-w, w], [o0, o1], 0.006, dim(t.tread?.[0] ?? '#8f979f', 0.95 - i * 0.13));
      plate(m, p, [-w, w], [o1 - 0.12, o1], 0.008, t.tread ? dim(t.tread[1], 0.95 - i * 0.1) : '#0b0e12');
    }
    for (const s of [-1, 1]) {
      block(m, p, s < 0 ? [-w - 0.3, -w] : [w, w + 0.3], [a, WALL], [0, 0.75], t.color);
      m.beam(p(s * (w + 0.15), a, 1.35), p(s * (w + 0.15), WALL, 1.35), 0.07, '#e9eef2');
      for (const o of [a, (a + b) / 2, b]) m.beam(p(s * (w + 0.15), o, 0.7), p(s * (w + 0.15), o, 1.35), 0.07, '#e9eef2');
    }
    corridor(molds, p, w, 1.8, WALL - 0.08);
    block(m, p, [-w - 0.4, w + 0.4], [WALL - 0.3, WALL + 3.4], [1.8, 2.05], t.trim);
    return;
  }
  if (t.kind === 'tube') {
    // Hoops of cloth pulled out over the way in, in two colours.
    const n = 8;
    const [a, b] = [0.9, WALL];
    const bend = 10;
    const arc = (i: number): [number, number] => [-Math.cos((i / bend) * Math.PI) * w, 0.9 + Math.sin((i / bend) * Math.PI) * (h - 1.1)];
    for (let k = 0; k < n; k += 1) {
      const [o0, o1] = [a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n];
      const c = t.color;
      for (let i = 0; i < bend; i += 1) {
        const [[s0, y0], [s1, y1]] = [arc(i), arc(i + 1)];
        m.quad(p(s0, o0, y0), p(s1, o0, y1), p(s1, o1, y1), p(s0, o1, y0), dim(c, 0.72 + 0.28 * Math.sin(((i + 0.5) / bend) * Math.PI)));
      }
      for (const s of [-1, 1]) m.quad(p(s * w, o0, 0), p(s * w, o1, 0), p(s * w, o1, 0.9), p(s * w, o0, 0.9), dim(c, 0.72));
    }
    // Its mouth: dark inside, a rim in front.
    for (let i = 0; i < bend; i += 1) {
      const [[s0, y0], [s1, y1]] = [arc(i), arc(i + 1)];
      m.quad(p(s0, a + 0.25, 0), p(s1, a + 0.25, 0), p(s1, a + 0.25, y1), p(s0, a + 0.25, y0), ['#1a2027', '#07090c']);
      m.beam(p(s0, a, y0), p(s1, a, y1), 0.16, t.trim);
    }
    molds.lit.quad(p(-w * 0.3, a + 0.2, 0.1), p(w * 0.3, a + 0.2, 0.1), p(w * 0.3, a + 0.2, 1.5), p(-w * 0.3, a + 0.2, 1.5), ['#5d5442', '#b9a97f']);
    return;
  }
  // An opening in the stand: walls either side, a roof with the ground's colour on its front.
  const front = t.kind === 'glass' ? BOARDS - 0.6 : BOARDS + 0.9;
  corridor(molds, p, w, h, WALL - 0.06);
  if (t.kind === 'glass') {
    for (const s of [-1, 1]) {
      glass.quad(p(s * w, front, 0), p(s * w, WALL, 0), p(s * w, WALL, h - 0.1), p(s * w, front, h - 0.1), '#d6ecf7');
      for (const o of [front, (front + WALL) / 2]) m.beam(p(s * w, o, 0), p(s * w, o, h), 0.12, t.trim);
      block(m, p, s < 0 ? [-w - 0.3, -w] : [w, w + 0.3], [WALL - 0.3, WALL + 3.6], [0, h], t.color);
    }
    glass.quad(p(-w, front, h), p(w, front, h), p(w, WALL, h), p(-w, WALL, h), '#d6ecf7');
  } else for (const s of [-1, 1]) block(m, p, s < 0 ? [-w - 0.4, -w] : [w, w + 0.4], [front, WALL + 3.6], [0, h], t.color);
  block(m, p, [-w - 0.4, w + 0.4], [t.kind === 'glass' ? WALL - 0.4 : front - 0.15, WALL + 3.6], [h, h + 0.34], t.color);
  m.quad(p(-w - 0.4, (t.kind === 'glass' ? WALL - 0.4 : front - 0.15) - 0.02, h + 0.1), p(w + 0.4, (t.kind === 'glass' ? WALL - 0.4 : front - 0.15) - 0.02, h + 0.1), p(w + 0.4, (t.kind === 'glass' ? WALL - 0.4 : front - 0.15) - 0.02, h + 0.22), p(-w - 0.4, (t.kind === 'glass' ? WALL - 0.4 : front - 0.15) - 0.02, h + 0.22), t.trim);
}

/** The benches' seats: the substitutes sit on them (fans.ts). */
export function benchSpots(g: Ground): { x: number; y: number; z: number; nx: number; nz: number }[] {
  const b = g.side.benches;
  if (!b) return [];
  const half = b.half ?? 3;
  return [-1, 1].flatMap((s) => {
    const e = middle(b.side, s * b.x);
    return Array.from({ length: 6 }, (_, i) => {
      const [x, y, z] = from(e)(-half + 0.6 + (i * (2 * half - 1.2)) / 5, b.kind === 'sunk' ? WALL + 0.9 : WALL - 0.8, b.kind === 'sunk' ? 0.95 : 0.45);
      return { x, y, z, nx: e.nx, nz: e.nz };
    });
  });
}

function benches({ m, glass }: Molds, b: Benches) {
  const half = b.half ?? 3;
  for (const s of [-1, 1]) {
    const p = from(middle(b.side, s * b.x));
    if (b.kind === 'sunk') {
      // A bay in the stand, its seats in two rows of the bench's colour, under a short roof.
      block(m, p, [-half - 0.25, half + 0.25], [WALL - 0.15, WALL + 0.35], [0, 0.95], b.roof);
      m.quad(p(-half, WALL + 1.5, 0.5), p(half, WALL + 1.5, 0.5), p(half, WALL + 2.2, 1.75), p(-half, WALL + 2.2, 1.75), [dim(b.seat, 0.8), b.seat]);
      for (const k of [-1, 1]) m.quad(p(k * (half + 0.2), WALL, 0), p(k * (half + 0.2), WALL + 2.6, 0), p(k * (half + 0.2), WALL + 2.6, 1.9), p(k * (half + 0.2), WALL, 1.2), b.roof);
      block(m, p, [-half - 0.25, half + 0.25], [WALL + 1.1, WALL + 2.8], [1.88, 2], b.roof);
      continue;
    }
    const back = WALL - 0.2;
    const front = back - 1.05;
    // Seats, and what they stand on.
    block(m, p, [-half, half], [back - 0.75, back - 0.1], [0.05, 0.42], dim(b.seat, 0.85));
    m.quad(p(-half, back - 0.12, 0.4), p(half, back - 0.12, 0.4), p(half, back - 0.02, 1.1), p(-half, back - 0.02, 1.1), b.seat);
    if (b.kind === 'box') {
      m.quad(p(-half - 0.1, back, 0), p(half + 0.1, back, 0), p(half + 0.1, back, 1.62), p(-half - 0.1, back, 1.62), dim(b.roof, 0.6));
      block(m, p, [-half - 0.2, half + 0.2], [front, back + 0.1], [1.62, 1.76], b.roof);
      for (const k of [-1, 1]) m.quad(p(k * (half + 0.1), front + 0.35, 0), p(k * (half + 0.1), back, 0), p(k * (half + 0.1), back, 1.62), p(k * (half + 0.1), front + 0.1, 1.62), dim(b.roof, 0.75));
      continue;
    }
    // The clear shell: up the back and over.
    const line: [number, number][] = [[back, 0.1], [back + 0.05, 1.1], [back - 0.2, 1.5], [back - 0.6, 1.68], [front, 1.7]];
    for (let i = 0; i + 1 < line.length; i += 1) {
      const [[o0, y0], [o1, y1]] = [line[i], line[i + 1]];
      glass.quad(p(-half, o0, y0), p(half, o0, y0), p(half, o1, y1), p(-half, o1, y1), '#cfe6f2');
      for (let k = 0; k <= 4; k += 1) m.beam(p(-half + (k * half) / 2, o0, y0), p(-half + (k * half) / 2, o1, y1), 0.09, b.roof);
    }
    m.beam(p(-half, front, 1.7), p(half, front, 1.7), 0.1, b.roof);
  }
}

/** Edges of a part without the stretch the tunnel takes. */
function open(g: Ground, part: Part, parts: number): [Edge, Edge][] {
  const edges = Array.from({ length: parts + 1 }, (_, i) => edgeAt(edgesOf(part, 1, isSide(part) ? g.span?.[part] : undefined), i / parts));
  const t = g.side.tunnel;
  const mid = t?.at === part ? middle(part, t.x) : null;
  const near = (e: Edge) => {
    if (!mid) return false;
    const [dx, dz] = [e.x + e.nx * WALL - mid.x - mid.nx * WALL, e.z + e.nz * WALL - mid.z - mid.nz * WALL];
    return Math.hypot(dx, dz) < halfOf(t!) + 0.6;
  };
  return edges.slice(1).flatMap((b, i) => (near(edges[i]) || near(b) ? [] : [[edges[i], b] as [Edge, Edge]]));
}
const spot = (e: Edge, out: number, y: number): P3 => [e.x + e.nx * out, y, e.z + e.nz * out];
const longOf = (part: Part) => (part === 'far' || part === 'near' ? 2 * CORE_X : part === 'left' || part === 'right' ? 2 * CORE_Z : (WALL * Math.PI) / 2);

export function buildPitchside(g: Ground, molds: Molds) {
  const { m, glass } = molds;
  const p = g.side;
  if (p.tunnel) tunnel(molds, p.tunnel);
  if (p.benches) benches(molds, p.benches);
  if (p.banners) for (const part of p.banners.parts) {
    const { colors, long } = p.banners;
    open(g, part, Math.max(2, Math.round(longOf(part) / long))).forEach(([a, b], i) => {
      const c = colors[i % colors.length];
      const second = colors[(i + 1) % colors.length];
      const [low, high] = [0.35 + noise(i * 3 + part.length) * 0.15, 1.72];
      const out = WALL - 0.1;
      const [x, y] = [edgeAt([a, b], 0.04), edgeAt([a, b], 0.96)];
      m.quad(spot(x, out, low), spot(y, out, low), spot(y, out, high), spot(x, out, high), [dim(c, 0.86), c]);
      // A line of words from afar.
      const n = 5 + Math.floor(noise(i + 9) * 3);
      for (let k = 0; k < n; k += 1) {
        const [u, v] = [edgeAt([x, y], 0.12 + (k * 0.76) / n), edgeAt([x, y], 0.12 + ((k + 0.72) * 0.76) / n)];
        m.quad(spot(u, out - 0.03, 0.82), spot(v, out - 0.03, 0.82), spot(v, out - 0.03, 1.38), spot(u, out - 0.03, 1.38), c === second ? '#ffffff' : second);
      }
    });
  }
  if (p.fence) for (const part of p.fence.parts) {
    const { kind, high, color } = p.fence;
    const out = WALL - 0.35;
    open(g, part, Math.max(3, Math.round(longOf(part) / 2.6))).forEach(([a, b]) => {
      for (const e of [a, b]) m.beam(spot(e, out, 0), spot(e, out, high), kind === 'mesh' ? 0.12 : 0.08, color);
      m.beam(spot(a, out, high), spot(b, out, high), 0.08, color);
      if (kind === 'rail') m.beam(spot(a, out, high * 0.55), spot(b, out, high * 0.55), 0.06, color);
      else glass.quad(spot(a, out, 0.1), spot(b, out, 0.1), spot(b, out, high), spot(a, out, high), kind === 'mesh' ? '#1c2128' : '#dcecf4');
    });
  }
  if (p.poles) for (const sx of [-1, 1]) for (const z of [-3.2, 3.2]) {
    const x = sx * 27.2;
    m.beam([x, 0, z], [x, 2.9, z], 0.09, p.poles);
    m.beam([x, 2.9, z], [sx * 26.8, 3.1, z * 1.25], 0.03, '#dfe4e8');
  }
  // A flag in every corner of the pitch.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [x, z] = [sx * 25, sz * 15];
    m.beam([x, 0, z], [x, 1.25, z], 0.06, '#f4f6f2');
    m.quad([x, 0.88, z], [x - sx * 0.5, 0.98, z - 0.12], [x - sx * 0.5, 1.16, z - 0.12], [x, 1.25, z], p.flag);
  }
}
