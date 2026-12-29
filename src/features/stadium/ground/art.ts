/** Pictures made of seats: words, stripes, badges. A ground's stands wear them like the real ones do. */

import { CORE_X, CORE_Z, noise, type Part, type Row } from './shape';

/** Where a seat is: its share along the stand and up its tier and up the whole stand (0 to 1), how far from the stand's
 * middle (a seat is about 0.8 wide), and its own scattered number. */
export interface At { u: number; v: number; h: number; x: number; row: number; n: number }
export type Paint = (at: At) => string | null;
export interface Art {
  on: Part[];
  /** Which tiers (all when left out). */
  tiers?: number[];
  paint: Paint;
  /** A word or picture that must read: everyone in it wears its colour, and holds up a card at a goal. */
  read?: boolean;
  /** Only what the fans wear; the seats under them stay as they are. */
  loose?: boolean;
}

const lengthOf = (part: Part, out: number) => (part === 'far' || part === 'near' ? 2 * CORE_X : part === 'left' || part === 'right' ? 2 * CORE_Z : (out * Math.PI) / 2);
export function artAt(art: Art[] | undefined, s: { part: Part; along: number; row: Row; rows: number }, i: number): { color: string; read: boolean } | null {
  if (!art || s.row.tierRows === 99) return null;
  for (const a of art) {
    if (!a.on.includes(s.part) || (a.tiers && !a.tiers.includes(s.row.tier))) continue;
    const color = a.paint({ u: s.along, v: (s.row.inTier + 0.5) / s.row.tierRows, h: (s.row.row + 0.5) / s.rows, x: (s.along - 0.5) * lengthOf(s.part, s.row.out), row: s.row.row, n: noise(i + 71) });
    if (color) return { color, read: !!a.read };
  }
  return null;
}

/** The seats of a row in runs of one colour: from and to along the stand (null: the row keeps its own). */
export function runsOf(art: Art[] | undefined, part: Part, row: Row, rows: number): [number, number, string | null][] | null {
  const list = art?.filter((a) => !a.loose && a.on.includes(part) && (!a.tiers || a.tiers.includes(row.tier)));
  if (!list?.length) return null;
  const n = Math.ceil(lengthOf(part, row.out) / 0.3);
  const runs: [number, number, string | null][] = [];
  for (let i = 0; i < n; i += 1) {
    const color = artAt(list, { part, along: (i + 0.5) / n, row, rows }, 0)?.color ?? null;
    const last = runs.at(-1);
    if (last && last[2] === color) last[1] = (i + 1) / n;
    else runs.push([i / n, (i + 1) / n, color]);
  }
  return runs;
}

const [W, H] = [640, 64];
const drawn = new Map<string, Uint8ClampedArray>();
/** The word as wide as W and as tall as H; `squeeze`: how wide its letters may get against their own shape. */
function pixelsOf(text: string, squeeze: number): Uint8ClampedArray {
  const key = `${text}:${squeeze}`;
  let px = drawn.get(key);
  if (px) return px;
  const c = document.createElement('canvas');
  [c.width, c.height] = [W, H];
  const ctx = c.getContext('2d')!;
  ctx.font = '900 100px Arial, sans-serif';
  ctx.textAlign = 'center';
  const m = ctx.measureText(text);
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  ctx.setTransform(Math.min((W * 0.98) / w, (H / h) * squeeze), 0, 0, H / h, W / 2, (m.actualBoundingBoxAscent * H) / h);
  ctx.fillText(text, 0, 0);
  px = ctx.getImageData(0, 0, W, H).data;
  drawn.set(key, px);
  return px;
}

/** Whether the middle of this seat is ink in a word filling the box from (u0, v0) to (u1, v1). */
function ink(text: string, { u, v }: At, [u0, u1]: [number, number], [v0, v1]: [number, number], squeeze: number): boolean {
  if (u < u0 || u >= u1 || v < v0 || v >= v1) return false;
  const px = pixelsOf(text, squeeze);
  const x = Math.min(W - 1, Math.floor(((u - u0) / (u1 - u0)) * W));
  const y = Math.min(H - 1, Math.floor((1 - (v - v0) / (v1 - v0)) * H));
  return px[(y * W + x) * 4 + 3] > 110;
}

export interface WordAt { /** From and to along the stand, and up the tier. */ u?: [number, number]; v?: [number, number]; /** The seats round it (left out: they keep their own). */ back?: string; squeeze?: number }
export const word = (text: string, color: string, { u = [0.05, 0.95], v = [0.1, 0.92], back, squeeze = 1.7 }: WordAt = {}): Paint => (at) => (ink(text, at, u, v, squeeze) ? color : back && at.u >= u[0] - 0.03 && at.u <= u[1] + 0.03 ? back : null);

/** Blocks side by side; `slant` leans them, `share` of each is painted. */
export const bars = (colors: (string | null)[], wide: number, { slant = 0, loose = 0 }: { slant?: number; loose?: number } = {}): Paint => (at) => {
  if (at.n < loose) return null;
  const k = Math.floor((at.x + at.row * slant + 1000 * wide * colors.length) / wide);
  return colors[k % colors.length];
};
/** A football in a ring across the tiers: [radius, colour] of the ring and of its rim, `rows` the stand has. */
export const ball = (size: number, ring: [number, string], rim: [number, string], rows: number, mid = 0.5): Paint => ({ x, h }) => {
  const y = (h - mid) * rows * 1.16;
  const d = Math.hypot(x, y);
  if (d >= rim[0]) return null;
  if (d >= ring[0]) return rim[1];
  if (d >= size) return ring[1];
  // The dark patch in the middle and the five round its edge.
  const a = ((Math.atan2(x, y) / (Math.PI * 2) + 1) * 5) % 1;
  const off = Math.abs(a - 0.5) * 2;
  return d < size * 0.34 || (d > size * 0.76 && off < 0.42) ? '#141b33' : '#ffffff';
};
/** Seats thrown together like dots on a screen: each colour with its weight. */
export const dots = (parts: [string, number][]): Paint => {
  const all = parts.reduce((a, [, w]) => a + w, 0);
  return ({ n }) => {
    let k = n * all;
    for (const [c, w] of parts) if ((k -= w) < 0) return c;
    return parts[0][0];
  };
};
/** The first of these that paints the seat. */
export const over = (...paints: Paint[]): Paint => (at) => {
  for (const p of paints) {
    const c = p(at);
    if (c) return c;
  }
  return null;
};
