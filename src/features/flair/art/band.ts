/**
 * Geometry for drawing along the card's border band (the flat vector frames). The outline is resampled to even
 * steps and walked clockwise from the bottom tip, so `s = 0` is the tip, `s = BAND_LEN / 2` is the top of the crown
 * and `s` and `BAND_LEN - s` are mirror images. `v` is the distance in from the outer edge (view-box units).
 */

import { outlinePoints, VIEW_H, VIEW_W } from "../cardShape";

type P = readonly [number, number];

function closedResample(pts: P[], step: number): P[] {
  const ring = [...pts, pts[0]];
  const out: P[] = [];
  let carry = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    let t = carry;
    while (t < len) {
      out.push([ax + ((bx - ax) * t) / len, ay + ((by - ay) * t) / len]);
      t += step;
    }
    carry = t - len;
  }
  return out;
}

const STEP = 0.5;
const raw = closedResample(outlinePoints(120), STEP);
const tip = raw.reduce((best, p, i) => (p[1] > raw[best][1] ? i : best), 0);
const PTS = [...raw.slice(tip), ...raw.slice(0, tip)];
const N = PTS.length;
export const BAND_LEN = N * STEP;

const area = PTS.reduce((a, [x, y], i) => {
  const [nx, ny] = PTS[(i + 1) % N];
  return a + x * ny - nx * y;
}, 0);
const SIGN = area > 0 ? 1 : -1;

/** A point `v` in from the edge at arc length `s`, with the band's direction there (degrees, 0 = along +x). */
export function bandAt(s: number, v = 0): { x: number; y: number; angle: number } {
  const i = Math.round((((s % BAND_LEN) + BAND_LEN) % BAND_LEN) / STEP) % N;
  const k = 8;
  const [ax, ay] = PTS[(i - k + N) % N];
  const [bx, by] = PTS[(i + k) % N];
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const tx = (bx - ax) / len;
  const ty = (by - ay) / len;
  const nx = -ty * SIGN;
  const ny = tx * SIGN;
  const [px, py] = PTS[i];
  return { x: px + nx * v, y: py + ny * v, angle: (Math.atan2(ty, tx) * 180) / Math.PI };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** `count` evenly spaced stations round the band (optionally skipping arcs near the tip and crown). */
export function stations(count: number, v: number, opts: { skipTip?: number; skipCrown?: number; offset?: number } = {}) {
  const { skipTip = 0, skipCrown = 0, offset = 0 } = opts;
  const out: { x: number; y: number; angle: number; s: number }[] = [];
  for (let i = 0; i < count; i++) {
    const s = ((i + 0.5 + offset) / count) * BAND_LEN;
    const fromTip = Math.min(s, BAND_LEN - s);
    const fromCrown = Math.abs(s - BAND_LEN / 2);
    if (fromTip < skipTip || fromCrown < skipCrown) continue;
    out.push({ ...bandAt(s, v), s });
  }
  return out;
}

/** Placement at a station: local +x runs along the band, local +y points in from the edge. */
export const place = (p: { x: number; y: number; angle: number }, extraDeg = 0, scale = 1) =>
  `translate(${r1(p.x)} ${r1(p.y)}) rotate(${r1(p.angle + extraDeg)}) scale(${scale} ${scale * SIGN})`;

/**
 * A repeating motif drawn in band coordinates: `unit` is a list of polylines in (u, v) with u in [0, 1) along one
 * repeat and v inward from the edge. Returns one SVG path (each polyline subdivided so it follows the curve).
 */
export function alongBand(unit: P[][], repeats: number, close = false): string {
  const w = BAND_LEN / repeats;
  const parts: string[] = [];
  for (let r = 0; r < repeats; r++) {
    for (const line of unit) {
      const pts: string[] = [];
      for (let j = 0; j < line.length; j++) {
        const [u0, v0] = line[j];
        const next = line[j + 1];
        const steps = next ? Math.max(1, Math.ceil((Math.abs(next[0] - u0) * w) / 3)) : 1;
        for (let k = 0; k < steps; k++) {
          if (!next && k > 0) break;
          const t = k / steps;
          const u = next ? u0 + (next[0] - u0) * t : u0;
          const v = next ? v0 + (next[1] - v0) * t : v0;
          const p = bandAt((r + u) * w, v);
          pts.push(`${r1(p.x)} ${r1(p.y)}`);
        }
      }
      parts.push(`M${pts.join("L")}${close ? "Z" : ""}`);
    }
  }
  return parts.join("");
}

/** The card outline scaled in towards the centre by `d` units (the opening; cheap, one path + a transform). */
export const insetTransform = (d: number) => {
  const sx = (VIEW_W - 2 * d) / VIEW_W;
  const sy = (VIEW_H - 2 * d) / VIEW_H;
  return `translate(${VIEW_W / 2} ${VIEW_H / 2}) scale(${r1(sx * 1000) / 1000} ${r1(sy * 1000) / 1000}) translate(${-VIEW_W / 2} ${-VIEW_H / 2})`;
};
