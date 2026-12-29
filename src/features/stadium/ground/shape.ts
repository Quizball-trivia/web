/** The maths of a real-looking ground: rows of every stand, and the edge they follow. Pure; shares the match's track
 * (stadium3d.layout), so the stands start right behind the boards. */

import { TERRACE, TRACK_W } from '../stadium3d.layout';

export type Side = 'far' | 'near' | 'left' | 'right';
export type Corner = 'farLeft' | 'farRight' | 'nearLeft' | 'nearRight';
export type Part = Side | Corner;
export const SIDES: Side[] = ['far', 'right', 'near', 'left'];
export const CORNERS: Corner[] = ['farLeft', 'farRight', 'nearRight', 'nearLeft'];

export interface Tier {
  rows: number;
  /** Height gained per row (a row is one unit deep). */
  rise: number;
  /** Height of the wall under this tier (the balcony or the boxes behind the tier below). */
  gap: number;
  /** How far the tier reaches out over the one below. */
  over: number;
}
export type StandShape = Tier[];
export const T = (rows: number, rise: number, gap = 0, over = 0): Tier => ({ rows, rise, gap, over });

/** The straight sides run between these; the corners turn round (±CORE_X, ±CORE_Z). */
export const CORE_X = TRACK_W.hx - TRACK_W.r;
export const CORE_Z = TRACK_W.hz - TRACK_W.r;
/** The first row's distance from there, and its height. */
export const FRONT = TRACK_W.r + TERRACE.setback;
const BASE = 1;

export interface Row { out: number; y: number; tier: number; /** Row within the whole stand, and within its tier. */ row: number; inTier: number; tierRows: number; /** Height of the tier's underside. */ under: number }

export function rowsOf(shape: StandShape): Row[] {
  const rows: Row[] = [];
  let out = FRONT;
  let y = BASE;
  shape.forEach((t, tier) => {
    // Never flatter than this: from the pitch a shallow stand would show heads only.
    const rise = Math.max(t.rise, 0.66);
    if (tier) {
      y += t.gap + 1.7;
      out -= t.over;
    }
    const under = tier ? y - 0.9 : 0;
    for (let i = 0; i < t.rows; i += 1) {
      rows.push({ out, y, tier, row: rows.length, inTier: i, tierRows: t.rows, under });
      out += 1;
      y += rise;
    }
    y -= rise;
  });
  return rows;
}
export const topOf = (shape: StandShape): Row => rowsOf(shape).at(-1) ?? { out: FRONT, y: 0, tier: 0, row: 0, inTier: 0, tierRows: 0, under: 0 };

/** A point of the stand's inner edge and the way out from it. */
export interface Edge { x: number; z: number; nx: number; nz: number }
export const at = (e: Edge, out: number): [number, number] => [e.x + e.nx * out, e.z + e.nz * out];

/** `span`: only this share of the side (0 to 1 from its start), for a small stand. */
export function sideEdges(side: Side, parts: number, span: [number, number] = [0, 1]): Edge[] {
  return Array.from({ length: parts + 1 }, (_, i) => {
    const t = (span[0] + (span[1] - span[0]) * (i / parts)) * 2 - 1;
    if (side === 'far') return { x: t * CORE_X, z: -CORE_Z, nx: 0, nz: -1 };
    if (side === 'near') return { x: -t * CORE_X, z: CORE_Z, nx: 0, nz: 1 };
    if (side === 'left') return { x: -CORE_X, z: -t * CORE_Z, nx: -1, nz: 0 };
    return { x: CORE_X, z: t * CORE_Z, nx: 1, nz: 0 };
  });
}
const START: Record<Corner, number> = { farLeft: Math.PI, farRight: -Math.PI / 2, nearRight: 0, nearLeft: Math.PI / 2 };

/** Round the corner, in the same direction as the sides. */
export function cornerEdges(corner: Corner, parts: number): Edge[] {
  const sx = corner.endsWith('Left') ? -1 : 1;
  const sz = corner.startsWith('far') ? -1 : 1;
  return Array.from({ length: parts + 1 }, (_, i) => {
    const a = START[corner] + (i / parts) * (Math.PI / 2);
    return { x: sx * CORE_X, z: sz * CORE_Z, nx: Math.cos(a), nz: Math.sin(a) };
  });
}
export const edgesOf = (part: Part, fine = 1, span?: [number, number]): Edge[] => (part === 'far' || part === 'near' ? sideEdges(part, 24 * fine, span) : part === 'left' || part === 'right' ? sideEdges(part, 14 * fine, span) : cornerEdges(part, 10 * fine));

/** The whole way round, starting at the far left: for the screen ring. */
export const loopEdges = (): Edge[] => [edgesOf('far'), edgesOf('farRight'), edgesOf('right'), edgesOf('nearRight'), edgesOf('near'), edgesOf('nearLeft'), edgesOf('left'), edgesOf('farLeft')].flat();

/** Pushes the middle of each side out, so the stands stand on an oval while the pitch and its boards stay square. */
export type Bend = (x: number, z: number) => [number, number];
const hill = (v: number, half: number) => (Math.abs(v) < half ? Math.cos((v / half) * (Math.PI / 2)) ** 2 : 0);
/** 0 at the lines, 1 from the boards out. */
const past = (v: number, line: number) => {
  const t = Math.min(1, Math.max(0, (Math.abs(v) - line) / 3.6));
  return Math.sign(v) * t * t * (3 - 2 * t);
};
export function bendOf(oval: [number, number] | undefined): Bend {
  if (!oval) return (x, z) => [x, z];
  const [side, end] = oval;
  return (x, z) => [x + end * past(x, CORE_X + 0.8) * hill(z, CORE_Z + 14), z + side * past(z, CORE_Z + 0.1) * hill(x, CORE_X + 14)];
}

/** Which stand a direction out of the pitch belongs to. */
export function partAt(nx: number, nz: number): Part {
  if (Math.abs(nx) < 1e-3) return nz < 0 ? 'far' : 'near';
  if (Math.abs(nz) < 1e-3) return nx < 0 ? 'left' : 'right';
  return `${nz < 0 ? 'far' : 'near'}${nx < 0 ? 'Left' : 'Right'}` as Corner;
}

export interface Seat { x: number; y: number; z: number; yaw: number; nz: number; row: Row; rows: number; /** 0 to 1 along the stand. */ along: number; part: Part }

/** How much of the stand's length a row fills (0 to 1, from the middle), where its top tier is cut to a hill. */
export function fillOf(r: Row, crest?: { tier: number; share: number }): number {
  if (!crest || r.tier !== crest.tier) return 1;
  const straight = r.tierRows * (1 - crest.share);
  const t = (r.inTier - straight + 1) / (r.tierRows - straight);
  return t <= 0 ? 1 : 0.34 + 0.66 * Math.sqrt(Math.max(0, 1 - t * t));
}

/** Seats along a stand, one spacing apart on every row. */
export function seatsOf(edges: Edge[], shape: StandShape, part: Part, spacing: number): Seat[] {
  const seats: Seat[] = [];
  const rows = rowsOf(shape);
  for (const r of rows) {
    const line = edges.map((e) => at(e, r.out));
    const lengths = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
    const total = lengths.reduce((a, b) => a + b, 0);
    const n = Math.floor(total / spacing);
    let k = 0;
    let before = 0;
    for (let i = 0; i < n; i += 1) {
      const d = ((i + 0.5) / n) * total;
      while (k < lengths.length - 1 && d > before + lengths[k]) before += lengths[k++];
      const t = (d - before) / lengths[k];
      const [a, b] = [edges[k], edges[k + 1]];
      const nx = a.nx + (b.nx - a.nx) * t;
      const nz = a.nz + (b.nz - a.nz) * t;
      seats.push({ x: line[k][0] + (line[k + 1][0] - line[k][0]) * t, z: line[k][1] + (line[k + 1][1] - line[k][1]) * t, y: r.y, yaw: Math.atan2(-nx, -nz), nz, row: r, rows: rows.length, along: (i + 0.5) / n, part });
    }
  }
  return seats;
}

/** Walkways up the stand, every few seats. */
export const blocksOf = (part: Part) => (part === 'far' || part === 'near' ? 7 : part === 'left' || part === 'right' ? 4 : 3);
export function isAisle(s: { part: Part; along: number }): boolean {
  const f = (s.along * blocksOf(s.part)) % 1;
  return f < 0.065 || f > 0.935;
}
/** The edge's point at a share of the way along it. */
export function edgeAt(edges: Edge[], t: number): Edge {
  const k = Math.min(edges.length - 2, Math.floor(t * (edges.length - 1)));
  const f = t * (edges.length - 1) - k;
  const [a, b] = [edges[k], edges[k + 1]];
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, nx: a.nx + (b.nx - a.nx) * f, nz: a.nz + (b.nz - a.nz) * f };
}
/** The same 0 to 1 for the same number, scattered. */
export const noise = (i: number) => Math.abs(Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1;
