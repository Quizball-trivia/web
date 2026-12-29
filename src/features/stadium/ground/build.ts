/** Turns a ground's shape into meshes (built once): what light falls on, what shines by itself, where the lamps are. */

import * as THREE from 'three';
import { artAt, runsOf } from './art';
import type { Ground, Roof } from './grounds';
import { Mold, dim, mixHex, type P3 } from './mold';
import { buildPitchside } from './pitchside';
import { piecesOf, type Piece } from './sectors';
import { CORE_X, CORE_Z, CORNERS, FRONT, SIDES, at, bendOf, blocksOf, cornerEdges, edgeAt, edgesOf, fillOf, loopEdges, noise, rowsOf, sideEdges, topOf, type Corner, type Edge, type Part, type Side, type StandShape } from './shape';

const DARK = '#1b2028';
const point = (e: Edge, out: number, y: number): P3 => [at(e, out)[0], y, at(e, out)[1]];
export interface Built { solid: Piece[]; lit: Piece[]; /** Edges that change colour with the moment. */ glow: Piece[]; /** See-through: fences and bench roofs. */ glass: Piece[]; lamps: P3[] }
interface Molds { m: Mold; lit: Mold; glow: Mold; glass: Mold; lamps: P3[] }

/** How dark a row is: deep under the tier above, light at the front. */
export function shadeAt(shape: StandShape, tier: number, inTier: number): number {
  const over = shape[tier + 1]?.over ?? 0;
  const fromBack = shape[tier].rows - 1 - inTier;
  return over && fromBack < 3 ? 0.55 + 0.15 * fromBack : 1;
}
const capsOf = (g: Ground, part: Part) => (part === 'far' || part === 'near' || part === 'left' || part === 'right' ? g.span?.[part] : undefined);

/** Boxes side by side, each in its dark frame: dark glass, and some with the lights on. */
function boxes(g: Ground, lit: Mold, edges: Edge[], out: number, y0: number, y1: number, tier: number) {
  const n = edges.length - 1;
  for (let i = 0; i < n; i += 1) {
    const on = noise(i * 3 + tier * 17);
    if (on < 0.06) continue;
    const [a, b] = [edgeAt(edges, (i + 0.04) / n), edgeAt(edges, (i + 0.96) / n)];
    const c = noise(i * 7 + tier * 31 + edges[0].x) < (g.boxLit ?? 0.28) ? dim(g.boxes!, 0.42 + 0.3 * on) : mixHex('#161b23', '#3b4756', on);
    lit.quad(point(a, out, y0), point(b, out, y0), point(b, out, y1), point(a, out, y1), [dim(c, 0.6), c]);
  }
}

/** Ways out among the seats: a dark opening under a concrete lintel. */
function doors(g: Ground, m: Mold, edges: Edge[], shape: StandShape, part: Part) {
  if (!g.doors || part.length > 5) return;
  const n = blocksOf(part);
  const rows = rowsOf(shape);
  for (const d of g.doors) {
    const r = rows.find((q) => q.tier === d.tier && q.inTier === d.row);
    if (!r || (d.on && !d.on.includes(part))) continue;
    for (let b = 0; b < n; b += 1) {
      const e = edgeAt(edges, (b + 0.5) / n);
      const p = (s: number, out: number, y: number): P3 => [e.x + e.nx * out - e.nz * s, y, e.z + e.nz * out + e.nx * s];
      const [f, back, y0, y1] = [r.out - 0.5, r.out + 2.4, r.y - 0.3, r.y + 1.55];
      const side = mixHex(g.concrete, '#ffffff', 0.12);
      m.quad(p(-0.8, f, y0), p(0.8, f, y0), p(0.8, f, y1), p(-0.8, f, y1), ['#0b0e13', '#161b22']);
      for (const s of [-1, 1]) {
        m.quad(p(s * 0.8, f - 0.02, y0), p(s * 1.05, f - 0.02, y0), p(s * 1.05, f - 0.02, y1), p(s * 0.8, f - 0.02, y1), dim(side, 0.85));
        m.quad(p(s * 1.05, f, y0), p(s * 1.05, back, y0), p(s * 1.05, back, y1), p(s * 1.05, f, y1), dim(side, 0.6));
      }
      m.quad(p(-1.05, f - 0.02, y1), p(1.05, f - 0.02, y1), p(1.05, f - 0.02, y1 + 0.32), p(-1.05, f - 0.02, y1 + 0.32), side);
      m.quad(p(-1.05, f, y1 + 0.32), p(1.05, f, y1 + 0.32), p(1.05, back, y1 + 0.32), p(-1.05, back, y1 + 0.32), dim(side, 0.9));
    }
  }
}

/** The stairs up a stand, where no one sits. */
function stairs(g: Ground, m: Mold, edges: Edge[], shape: StandShape, part: Part) {
  const n = blocksOf(part);
  const plain = g.stairs ?? mixHex(g.concrete, '#ffffff', 0.15);
  // A word runs on over the stairs, or they would cut its letters.
  const words = g.art?.filter((a) => a.read);
  const rows = rowsOf(shape);
  for (let b = part.length > 5 ? 1 : 0; b <= (part.length > 5 ? n - 1 : n); b += 1) {
    const e = edgeAt(edges, b / n);
    const p = (out: number, y: number, s: number): P3 => [e.x + e.nx * out - e.nz * s, y, e.z + e.nz * out + e.nx * s];
    rows.forEach((r, i) => {
      if (Math.abs((2 * b) / n - 1) > fillOf(r, g.crest?.[part as Side])) return;
      const before = rows[i - 1];
      const k = shadeAt(shape, r.tier, r.inTier) * 0.9;
      const color = (words?.length && artAt(words, { part, along: b / n, row: r, rows: rows.length }, 0)?.color) || plain;
      const [f, back] = [r.out - 0.52, r.out + 0.5];
      m.quad(p(f, r.y + 0.03, -0.42), p(f, r.y + 0.03, 0.42), p(back, r.y + 0.03, 0.42), p(back, r.y + 0.03, -0.42), dim(color, k));
      if (before?.tier === r.tier) m.quad(p(f, before.y, -0.42), p(f, before.y, 0.42), p(f, r.y + 0.03, 0.42), p(f, r.y + 0.03, -0.42), dim(color, 0.6 * k));
    });
  }
}

function stand(g: Ground, { m, lit }: Molds, all: Edge[], shape: StandShape, look: [string, string], part: Part) {
  const rows = rowsOf(shape);
  stairs(g, m, all, shape, part);
  doors(g, m, all, shape, part);
  if (g.rimLight) lit.strip(all, [topOf(shape).out + 0.45, topOf(shape).y + 1.35], [topOf(shape).out + 0.45, topOf(shape).y + 1.85], g.rimLight);
  rows.forEach((r, i) => {
    const before = rows[i - 1];
    const first = !before || before.tier !== r.tier;
    const front = r.out - 0.5;
    const k = shadeAt(shape, r.tier, r.inTier);
    const base = (g.seatsTier?.[r.tier] ?? look)[r.row % 2];
    // A row cut to a hill is shorter; its ends show as steps.
    const fill = fillOf(r, g.crest?.[part as Side]);
    const edges = fill < 1 ? edgesOf(part, 1, [0.5 - fill / 2, 0.5 + fill / 2]) : all;
    if (first) {
      const wall = r.tier ? g.band : g.pitchWall;
      if (r.tier) {
        // A slim painted front over the dark edge of the deck.
        const line = r.y + 0.5 - (g.bandHigh ?? 0.55);
        m.strip(edges, [front, r.under], [front, line], dim(g.concrete, 0.4));
        m.strip(edges, [front, line], [front, r.y + 0.5], [dim(wall, 0.8), wall]);
      } else m.strip(edges, [front, r.under], [front, r.y + 0.5], [dim(wall, 0.8), wall]);
      if (r.tier) {
        // The rail's top edge, the dark underside, and what is behind the tier below: lit boxes or a gangway.
        m.strip(edges, [front, r.y + 0.5], [front + 0.25, r.y + 0.5], '#ffffff');
        const back = rows.filter((q) => q.tier === r.tier).at(-1)!.out + 0.5;
        m.strip(edges, [front, r.under], [back, r.under], [dim(g.concrete, 0.42), DARK]);
        const w = before.out + 0.5;
        m.strip(edges, [w, before.y], [w, r.under], DARK);
        if (g.boxes) {
          const [low, high, floors] = [before.y + 0.95, Math.max(before.y + 1.5, r.under - 0.12), g.boxFloors ?? 1];
          for (let f = 0; f < floors; f += 1) {
            const [y0, y1] = [low + ((high - low) * f) / floors, low + ((high - low) * (f + 1)) / floors];
            boxes(g, lit, edges, w - 0.06 + f * 0.01, y0 + (f ? 0.75 : 0), y1, r.tier + f);
            if (f) {
              m.strip(edges, [w - 0.9, y0], [w - 0.9, y0 + 0.75], [dim(g.band, 0.8), g.band]);
              m.strip(edges, [w - 0.9, y0], [w, y0], DARK);
            }
          }
        }
      }
    }
    const riser = first ? null : (g.seatsTier?.[r.tier] ?? look)[1];
    const seats = (line: Edge[], color: string, back: string | null) => {
      if (back) m.strip(line, [front, before.y], [front, r.y], dim(back, 0.62 * k));
      m.strip(line, [front, r.y], [r.out + 0.5, r.y], [dim(color, k), dim(color, 0.8 * k)]);
    };
    const runs = fill < 1 && !g.art ? null : runsOf(g.art, part, r, rows.length);
    if (!runs) seats(edges, base, riser);
    else for (const [from, to, color] of runs) {
      const [a, b] = [Math.max(from, 0.5 - fill / 2), Math.min(to, 0.5 + fill / 2)];
      if (b - a < 1e-4) continue;
      // Cut fine wherever the row bends: round a corner, or along an oval's side.
      const steps = part.length > 5 || g.oval ? Math.max(1, Math.round((b - a) * (all.length - 1))) : 1;
      seats(Array.from({ length: steps + 1 }, (_, q) => edgeAt(all, a + ((b - a) * q) / steps)), color ?? base, riser && (color ?? riser));
    }
    for (const e of [edges[0], edges.at(-1)!]) m.cap(e, front, r.out + 0.5, r.tier ? r.under : 0, r.y, g.concrete);
    // Bars to lean on, every few rows of a standing terrace.
    if (g.rails?.[part] && r.row % 4 === 3) m.strip(edges, [front + 0.05, r.y + 0.72], [front + 0.05, r.y + 0.9], g.rails[part]!);
  });
}

const bowAt = (r: Roof, e: Edge) => {
  if (!r.bow || Math.abs(e.nx * e.nz) > 1e-3) return 0;
  const t = e.nz ? e.x / CORE_X : e.z / CORE_Z;
  return r.bow * (1 - t * t);
};
/** Where a point of the ground's edge is, -1 to 1 along the pitch and across it: one smooth line through the corners. */
const place = (e: Edge): [number, number] => {
  const [x, z] = at(e, 12);
  return [x / (CORE_X + 12), z / (CORE_Z + 12)];
};
/** How far out a roof starts and where its front edge is, for a stand this deep. */
export const backOf = (r: Roof, shape: StandShape) => r.over?.[1] ?? topOf(shape).out + 1.2;
/** A square opening runs on into the corners (the higher the number, the sharper). */
export const innerOf = (r: Roof, back: number, e: Edge) => {
  const reach = r.reach * (r.pull?.(...place(e)) ?? 1);
  const inner = back - reach;
  return r.square ? Math.min(back - 1, inner / (Math.abs(e.nx) ** r.square + Math.abs(e.nz) ** r.square) ** (1 / r.square)) : inner;
};
/** The roof's height at its back and at its front edge. */
export const roofY = (r: Roof, shape: StandShape, e: Edge): [number, number] => {
  const y = (r.over?.[0] ?? topOf(shape).y + r.up + 1.2) + bowAt(r, e) + (r.lift?.(...place(e)) ?? 0);
  return [y, y + r.climb];
};
/** Where a big screen hangs over the far stand: from the roof's front edge, or standing on the back of an open one. */
export function screenSpot(g: Ground): { y: number; z: number; hangs: boolean } {
  const [roof, shape] = [g.roofs.far, g.sides.far];
  const e = edgesOf('far')[12];
  const top = topOf(shape);
  if (!roof) return { y: top.y + 1.6 + (g.extras.includes('balconies') ? BALCONY.floors * BALCONY.floor + 1.3 : 0), z: -CORE_Z - top.out - (g.oval?.[0] ?? 0), hangs: false };
  const edge = roofY(roof, shape, e)[1];
  // A low stand would vanish behind it: the screen stands on its roof.
  if (edge < 14) return { y: edge + 1, z: -CORE_Z - top.out, hangs: false };
  return { y: edge - 1.2, z: -CORE_Z - innerOf(roof, backOf(roof, shape), e) - (g.oval?.[0] ?? 0) + 0.6, hangs: true };
}
/** A steel girder along an edge: two rails and the bars between them. */
function girder(m: Mold, edges: Edge[], p: (e: Edge, up: boolean) => P3, color: string) {
  for (let i = 0; i + 1 < edges.length; i += 1) {
    const [a, b] = [edges[i], edges[i + 1]];
    m.beam(p(a, true), p(b, true), 0.26, color);
    m.beam(p(a, false), p(b, false), 0.26, color);
    m.beam(p(a, i % 2 > 0), p(b, i % 2 === 0), 0.14, dim(color, 0.86));
  }
}

/** Steel under a whole roof: trusses from back to front, and others along the stand between them. */
function grid(m: Mold, edges: Edge[], p: (e: Edge, t: number, lift: number) => P3, color: string, deep: number, every: number) {
  const n = 6;
  const shade = dim(color, 0.78);
  edges.forEach((e, i) => {
    if (i % every || (i === edges.length - 1 && edges.length > 2)) return;
    m.beam(p(e, 0, -deep), p(e, 0.98, -deep), 0.24, color);
    for (let k = 0; k < n; k += 1) m.beam(p(e, k / n, k % 2 ? -0.1 : -deep), p(e, (k + 1) / n, k % 2 ? -deep : -0.1), 0.15, shade);
  });
  for (const t of [0.04, 0.36, 0.68, 0.97]) for (let i = 0; i + 1 < edges.length; i += 1) {
    m.beam(p(edges[i], t, -deep), p(edges[i + 1], t, -deep), 0.24, color);
    m.beam(p(edges[i], t, i % 2 ? -0.1 : -deep), p(edges[i + 1], t, i % 2 ? -deep : -0.1), 0.15, shade);
  }
}

/** A see-through or solid roof: underside, top, front edge, steel, lamps. */
function roofOver(g: Ground, { m, lit, glow, lamps }: Molds, edges: Edge[], shape: StandShape, r: Roof, every: number) {
  const top = topOf(shape);
  const back = backOf(r, shape);
  const y = (e: Edge) => roofY(r, shape, e)[0];
  const inner = (e: Edge) => innerOf(r, back, e);
  /** A share of the way in. */
  const outAt = (e: Edge, t: number) => back - (back - inner(e)) * t;
  const yIn = (e: Edge) => y(e) + r.climb;
  // The back wall: concrete below, a dark gap or gold screen above the last row.
  const wall = r.wall ?? [dim(g.concrete, 0.45), dim(g.concrete, 0.7)] as [string, string];
  m.strip(edges, [top.out + 1.2, 0], [top.out + 1.2, top.y + 1.5], [dim(g.concrete, 0.6), g.concrete]);
  if (r.over) m.strip(edges, [top.out + 1.2, top.y + 1.5], [back, top.y + 1.5], dim(g.concrete, 0.7));
  const gold = g.extras.includes('goldLattice');
  if (gold) lit.band(edges, () => [back - 0.05, top.y + 1.2], (e) => [back - 0.05, y(e)], (i) => (i % 2 ? ['#8a5f1a', '#f0c257'] : ['#c78f2e', '#ffe08a']));
  else if (!r.open) (r.glow ? lit : m).band(edges, () => [back, top.y + 1.5], (e) => [back, y(e)], wall);
  if (r.glow) for (let i = 0; i < edges.length; i += 2) {
    const [a, b] = [edges[i], edges[i + 2] ?? edges[i]];
    const [low, mid2] = [top.y + 1.5, (top.y + 1.5 + y(a)) / 2];
    m.beam(point(a, back - 0.15, low), point(a, back - 0.15, y(a)), 0.2, r.glow);
    if (b === a) continue;
    m.beam(point(a, back - 0.15, low), point(b, back - 0.15, y(b)), 0.12, r.glow);
    m.beam(point(a, back - 0.15, mid2), point(b, back - 0.15, (top.y + 1.5 + y(b)) / 2), 0.12, r.glow);
  }
  const yMid = (e: Edge) => y(e) + r.climb * 0.55;
  const half = mixHex(r.under[0], r.under[1], 0.5);
  const fold = (a: string, b: string) => (i: number): [string, string] => (r.folds && i % 2 ? [mixHex(a, r.folds, 0.6), mixHex(b, r.folds, 0.6)] : [a, b]);
  // The floodlights below light it: it shines by itself, or it would read as empty sky.
  const soft = (paint: (i: number) => [string, string]) => (i: number): [string, string] => { const [a, b] = paint(i); return [dim(a, 0.62), dim(b, 0.62)]; };
  lit.band(edges, (e) => [back, y(e)], (e) => [outAt(e, 0.55), yMid(e)], soft(fold(r.under[0], half)));
  lit.band(edges, (e) => [outAt(e, 0.55), yMid(e)], (e) => [inner(e), yIn(e)], soft(fold(half, r.under[1])));
  if (r.truss) girder(m, edges, (e, up) => { const [x, z] = at(e, inner(e) + 0.5); const t = Math.abs(e.nx * e.nz) > 1e-3 ? 1 : e.nz ? e.x / CORE_X : e.z / CORE_Z; return [x, yIn(e) - 0.4 - (up ? -(r.truss!.bow ?? 0) * (1 - t * t) : r.truss!.high), z]; }, r.truss.color);
  m.band(edges, (e) => [back, y(e) + 0.3], (e) => [inner(e), yIn(e) + 0.3], dim(r.under[1], 0.8));
  const edge = g.extras.includes('glowEdge') ? glow : m;
  edge.band(edges, (e) => [inner(e), yIn(e) - 0.35], (e) => [inner(e), yIn(e) - 0.35 + (r.fascia ?? 0.85)], r.edge);
  if (r.lamps) {
    lit.band(edges, (e) => [inner(e) + 0.4, yIn(e) - 0.24], (e) => [inner(e) + 1.15, yIn(e) - 0.24 - (r.climb * 0.75) / r.reach], (k) => (g.extras.includes('glowEdge') || k % 2 ? '#fffbe9' : half));
    edges.forEach((e, i) => {
      if (i % 4 !== 2) return;
      const [x, z] = at(e, inner(e) + 0.8);
      lamps.push([x, yIn(e) - 0.5, z]);
    });
  }
  if (g.extras.includes('goldRing')) lit.band(edges, (e) => [inner(e) + 0.02, yIn(e) - 1.5], (e) => [inner(e) + 0.02, yIn(e) - 0.4], (k) => (k % 3 ? '#ffd877' : '#c98f1f'));
  if (g.extras.includes('ribs')) for (let i = 0; i < edges.length; i += 2) {
    const p = (out: number, yy: number): P3 => [at(edges[i], out)[0], yy, at(edges[i], out)[1]];
    m.beam(p(back - 0.2, top.y + 1), p(back - 0.2, y(edges[i])), 0.5, dim(g.concrete, 0.9), 0.7);
    m.beam(p(back, y(edges[i]) - 0.3), p(inner(edges[i]) + 1.4, yIn(edges[i]) - 0.2), 0.3, dim(g.concrete, 0.8), 0.6);
  }
  if (r.banks) for (let i = 0; i + 1 < edges.length; i += r.banks) {
    // Floodlights in rows on the front edge, turned down at the pitch.
    const [a, b] = [edgeAt(edges, (i + 0.12) / (edges.length - 1)), edgeAt(edges, (i + 0.88) / (edges.length - 1))];
    const [oa, ob, ya, yb] = [inner(a) - 0.05, inner(b) - 0.05, yIn(a), yIn(b)];
    lit.quad(point(a, oa + 0.5, ya - 1.25), point(b, ob + 0.5, yb - 1.25), point(b, ob, yb - 0.4), point(a, oa, ya - 0.4), '#fffdf2');
    if (i % 2 === 0) lamps.push(point(a, oa - 0.2, ya - 0.9));
  }
  if (!r.steel) return;
  const { color, at: where } = r.steel;
  if (where === 'grid') {
    grid(m, edges, (e, t, lift) => point(e, outAt(e, t), y(e) + r.climb * t + lift), color, r.deep ?? 1.6, r.every ?? 2);
    return;
  }
  const over = where === 'over';
  const h = over ? 3.8 : where === 'under' ? -1.5 : -0.16;
  for (let i = 0; i < edges.length; i += r.every ?? every) {
    const e = edges[i];
    const p = (t: number, lift: number): P3 => {
      const [x, z] = at(e, outAt(e, t));
      return [x, y(e) + r.climb * t + lift, z];
    };
    if (where === 'spokes') {
      m.beam(p(0, h), p(1, h), 0.16, color, 0.34);
      continue;
    }
    const n = 5;
    const rise = (t: number) => h * (over ? 0.5 + 0.3 * t : 0.6 - 0.2 * t);
    m.beam(p(0, rise(0)), p(1, rise(1)), over ? 0.3 : 0.2, color);
    for (let k = 0; k < n; k += 1) m.beam(p(k / n, k % 2 ? (over ? 0.3 : 0) : rise(k / n)), p((k + 1) / n, k % 2 ? rise((k + 1) / n) : over ? 0.3 : 0), 0.13, color);
  }
  // Long beams across them.
  if (where !== 'over') for (const t of [0.35, 0.7]) m.band(edges, (e) => [outAt(e, t), y(e) + r.climb * t - 0.12], (e) => [outAt(e, t) - 0.22, y(e) + r.climb * t - 0.12], dim(color, 0.85));
}

/** The top of a stand without a roof: a back wall and its rail. */
function rim(g: Ground, { m }: Molds, edges: Edge[], shape: StandShape) {
  const top = topOf(shape);
  m.strip(edges, [top.out + 0.5, 0], [top.out + 0.5, top.y + 1.5], [dim(g.concrete, 0.6), g.concrete]);
  m.strip(edges, [top.out + 0.42, top.y + 0.8], [top.out + 0.42, top.y + 1.5], g.band);
}


/** A flat wall of balconies, straight up: five floors under a thin flat roof. */
export const BALCONY = { floors: 5, floor: 3.05 };
function balconies(g: Ground, { m, lit, lamps }: Molds, edges: Edge[], shape: StandShape) {
  const top = topOf(shape);
  const wall = top.out + 0.7;
  const from = top.y + 1.6;
  m.strip(edges, [wall, top.y], [wall, from], '#1c3b8a');
  for (let f = 0; f < BALCONY.floors; f += 1) {
    const y = from + f * BALCONY.floor;
    m.strip(edges, [wall, y], [wall, y + 0.85], ['#a3a198', '#c4c1b7']);
    m.strip(edges, [wall, y + 1.02], [wall, y + 1.12], '#dcd9cf');
    m.strip(edges, [wall, y], [wall + 2.2, y], '#8a8576');
    m.strip(edges, [wall + 2.2, y], [wall + 2.2, y + BALCONY.floor], '#23272e');
    lit.strip(edges, [wall + 2.1, y + 1.1], [wall + 2.1, y + BALCONY.floor - 0.35], (k) => (noise(k * 7 + f * 13) < 0.24 ? dim(g.boxes!, 0.62) : k % 2 ? '#28303a' : '#343e4b'));
  }
  const roof = from + BALCONY.floors * BALCONY.floor;
  m.strip(edges, [wall - 2.6, roof], [wall + 2.4, roof], '#8f959b');
  m.strip(edges, [wall - 2.6, roof], [wall - 2.6, roof + 0.4], '#c2c6cc');
  for (let i = 0; i < edges.length; i += 2) m.cap(edges[i], wall - 0.1, wall + 2.2, 0, roof, '#b8b6ae');
  for (const e of [edges[0], edges.at(-1)!]) m.cap(e, wall, wall + 2.4, 0, roof, '#b8b6ae');
  m.strip(edges, [wall + 2.4, 0], [wall + 2.4, roof], g.concrete);
  // Small floodlights side by side along the lip.
  for (let i = 0; i < 40; i += 1) {
    const [a, b] = [edgeAt(edges, (i + 0.2) / 40), edgeAt(edges, (i + 0.8) / 40)];
    lit.quad(point(a, wall - 2.5, roof + 0.55), point(b, wall - 2.5, roof + 0.55), point(b, wall - 2.3, roof + 1.15), point(a, wall - 2.3, roof + 1.15), '#fffdf2');
    if (i % 5 === 2) lamps.push(point(a, wall - 2.7, roof + 0.9));
  }
}

/** Lamp towers behind the corners. */
function lampTowers(g: Ground, { m, lit, lamps }: Molds, corners: Corner[]) {
  const small = g.id === 'local';
  for (const corner of corners) {
    const shape = g.corners[corner];
    const e = cornerEdges(corner, 2)[1];
    const out = shape.length ? topOf(shape).out + 3 : small ? 9 : 14;
    const [x, z] = at(e, out);
    const high = small ? 13 : Math.max(25, topOf(shape).y + 9);
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, 1]] as const) m.beam([x + dx, 0, z + dz], [x + dx * 0.45, high, z + dz * 0.45], small ? 0.16 : 0.26, '#aeb8c2');
    for (let k = 1; k < high / 3; k += 1) m.beam([x - 0.8, k * 3 - 2, z], [x + 0.8, k * 3, z], 0.12, '#aeb8c2');
    const dir = new THREE.Vector3(-x, -high * 0.7, -z).normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
    const [cols, lines] = small ? [2, 2] : [5, 4];
    for (let i = 0; i < cols; i += 1) for (let j = 0; j < lines; j += 1) {
      const c = new THREE.Vector3(x, high + 0.6 + j * 1.25, z).addScaledVector(side, (i - (cols - 1) / 2) * 1.35).addScaledVector(dir, 0.4);
      const q = (a: number, b: number): P3 => [c.x + side.x * a * 0.52, c.y + b * 0.46, c.z + side.z * a * 0.52];
      lit.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), g.time === 'day' ? '#e8ecef' : '#fffbe9');
    }
    if (g.time !== 'day') lamps.push([x + dir.x, high + 2.2, z + dir.z]);
  }
}

/** Points of an arch from a to b, `peak` high, leaning out. */
const arch = (a: P3, b: P3, peak: number, n: number, lean: P3 = [0, 0, 0]): P3[] => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n;
  const h = 4 * t * (1 - t);
  return [a[0] + (b[0] - a[0]) * t + lean[0] * h, a[1] + (b[1] - a[1]) * t + peak * h, a[2] + (b[2] - a[2]) * t + lean[2] * h];
});

function extras(g: Ground, molds: Molds) {
  const { m, lit, glow } = molds;
  const has = (e: Ground['extras'][number]) => g.extras.includes(e);
  const farTop = topOf(g.sides.far);
  const roof = g.roofs.far;
  const roofTop = farTop.y + (roof ? roof.up + 1.2 + roof.climb : 1.5);
  if (has('balconies')) balconies(g, molds, edgesOf('far', 1, capsOf(g, 'far')), g.sides.far);
  if (has('lampTowers')) lampTowers(g, molds, CORNERS);
  if (has('arch')) {
    // One white lattice arch over the far stand.
    const z = -CORE_Z - farTop.out + 5;
    const [a, b] = [[-CORE_X - 14, roofTop - 4, z], [CORE_X + 14, roofTop - 4, z]] as [P3, P3];
    for (const [dy, dz] of [[0, 0], [1.5, 0.9], [1.5, -0.9]] as const) glow.path(arch([a[0], a[1] + dy, a[2] + dz], [b[0], b[1] + dy, b[2] + dz], 24, 34, [0, 0, 3]), 0.42, '#ffffff');
    const low = arch(a, b, 24, 34, [0, 0, 3]);
    const high = arch([a[0], a[1] + 1.5, a[2]], [b[0], b[1] + 1.5, b[2]], 24, 34, [0, 0, 3]);
    low.forEach((p, i) => { if (high[i + 1]) glow.beam(p, high[i + 1], 0.16, '#dfe7ef'); });
    for (let i = 5; i <= 29; i += 4) m.beam(low[i], [low[i][0] * 0.94, roofTop, z + 7], 0.07, '#d5dde4');
  }
  if (has('girders') && roof) {
    // Four round concrete towers with rows of portholes carry the roof at its corners.
    const y = roofY(roof, g.sides.far, edgesOf('far')[0])[0];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      // On the low side they stand where the top tier breaks off.
      const [x, z] = sz < 0 ? [sx * (CORE_X - 1.4), -CORE_Z - farTop.out - 4.6] : [sx * (CORE_X + topOf(g.sides.left).out * 0.78), CORE_Z + topOf(g.sides.near).out * 0.78];
      m.lathe(x, z, [[3.4, 0], [3.4, y - 1.8], [4, y - 1.2], [4, y]], 16, (k) => (k === 1 ? '#8b8f94' : '#a4a8ae'));
      for (let r = 0; r < 7; r += 1) for (let i = 0; i < 16; i += 1) {
        const a = ((i + (r % 2) * 0.5) / 16) * Math.PI * 2;
        const [c, sn, py] = [Math.cos(a), Math.sin(a), y - 3 - r * 1.5];
        const p = (s: number, h: number): P3 => [x + c * 3.46 - sn * s * 0.26, py + h * 0.3, z + sn * 3.46 + c * s * 0.26];
        m.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), '#2a2e33');
      }
    }
  }
  if (has('canopies')) {
    // A row of small curved shells on the back edge of the low stand.
    const y = farTop.y + 1.5;
    const n = 14;
    const line = edgesOf('far');
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [edgeAt(line, i / n), edgeAt(line, (i + 1) / n)];
      const arc = (e: Edge, t: number): P3 => point(e, farTop.out + 1.4 - 3.4 * t, y + 0.4 + 1.9 * Math.sin(0.35 + t * 1.7));
      for (let k = 0; k < 4; k += 1) m.quad(arc(edgeAt([a, b], 0.06), k / 4), arc(edgeAt([a, b], 0.94), k / 4), arc(edgeAt([a, b], 0.94), (k + 1) / 4), arc(edgeAt([a, b], 0.06), (k + 1) / 4), k % 2 ? '#c8ced4' : '#dde2e6');
    }
  }
  if (has('pylons')) {
    // Yellow pylons stand up through the roof, tied to it by cables.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [x, z] of [[sx * (CORE_X * 0.62), sz * (CORE_Z + farTop.out - 1)], [sx * (CORE_X + topOf(g.sides[sx < 0 ? 'left' : 'right']).out - 1), sz * CORE_Z * 0.7]]) {
      const topY = topOf(g.sides.left).y + 14;
      for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) m.beam([x + dx, 0, z + dz], [x + dx * 0.6, topY, z + dz * 0.6], 0.3, '#FFD400');
      for (let k = 2; k < topY / 2.2; k += 1) m.beam([x - 0.6, k * 2.2 - 2, z + 0.6], [x + 0.6, k * 2.2, z + 0.6], 0.14, '#e0ba00');
      for (const t of [0.3, 0.55]) m.beam([x, topY - 0.5, z], [x * (1 - t * 0.5), roofTop + 0.6, z * (1 - t * 0.62)], 0.1, '#d9b400');
    }
  }
  if (has('tiedArches')) {
    // Four white arches carry the roof, one over each stand.
    const side = topOf(g.sides.left);
    const y = roofTop - 1;
    const [x, z] = [CORE_X + side.out - 4, CORE_Z + farTop.out - 4];
    for (const s of [-1, 1]) {
      const far = arch([-CORE_X - 13, y - 5, s * z], [CORE_X + 13, y - 5, s * z], 14, 26);
      const end = arch([s * x, y - 5, -CORE_Z - 13], [s * x, y - 5, CORE_Z + 13], 12, 22);
      for (const line of [far, end]) {
        glow.path(line, 0.75, '#d9202b');
        line.forEach((p, i) => { if (i % 2 && p[1] > y + 1) m.beam(p, [p[0], y + 0.2, p[2]], 0.09, '#e8ecef'); });
      }
    }
  }
  if (has('cables') && roof) {
    // Cables from the roof's edge to a ring over the middle.
    const inner = farTop.out + 1.2 - roof.reach;
    const loop = loopEdges();
    const ring = (out: number, y: number) => loop.map((e) => point(e, out, y));
    const [a, b] = [ring(inner - 3.4, roofTop - 1.4), ring(inner, roofTop + 0.2)];
    a.forEach((p, i) => {
      if (i % 3 === 0) m.beam(b[i], p, 0.07, '#e9eef2');
      if (a[i + 1]) m.beam(p, a[i + 1], 0.13, '#ffffff');
    });
  }
  if (has('screenRing') && roof) lit.strip(loopEdges(), [farTop.out + 1.15 - roof.reach, roofTop - 0.5], [farTop.out + 1.15 - roof.reach, roofTop - 0.25], '#9cc4ff');
  if (has('posts')) for (const side of SIDES) {
    const r = g.roofs[side];
    if (!r) continue;
    const t = topOf(g.sides[side]);
    const edges = edgesOf(side, 1, capsOf(g, side));
    for (let i = 2; i < edges.length; i += 4) {
      const out = t.out + 1.2 - r.reach + 1.6;
      const row = rowsOf(g.sides[side]).findLast((q) => q.out <= out && !q.tier);
      m.beam(point(edges[i], out, row?.y ?? 0), point(edges[i], out, t.y + r.up + 1.2 + r.climb), 0.24, '#e8e6df');
    }
    // A white gable in the middle of the main roof, with a clock.
    if (side === 'far' && g.id === 'floodlit') {
      const [out, y] = [t.out + 1.2 - r.reach - 0.05, t.y + r.up + 1.2 + r.climb + 0.4];
      const p = (x: number, yy: number): P3 => [x, yy, -CORE_Z - out];
      m.quad(p(-4.4, y), p(4.4, y), p(0, y + 3.4), p(0, y + 3.4), '#f2efe8');
      m.quad(p(-3.4, y + 0.3), p(3.4, y + 0.3), p(0, y + 2.9), p(0, y + 2.9), '#7A1E2A');
    }
  }
  if (has('crisscross')) for (const side of ['far', 'near'] as Side[]) {
    // The old balcony: white steel crossing on the front of the upper deck.
    const r = rowsOf(g.sides[side]).find((q) => q.tier === 1)!;
    const edges = edgesOf(side, 1, capsOf(g, side));
    const line = (y: number) => edges.map((e) => point(e, r.out - 0.56, y));
    const [low, high] = [line(r.under + 0.05), line(r.y + 0.5)];
    m.path(low, 0.14, '#ffffff');
    m.path(high, 0.14, '#ffffff');
    for (let i = 0; i + 1 < low.length; i += 1) {
      m.beam(low[i], high[i + 1], 0.1, '#ffffff');
      m.beam(high[i], low[i + 1], 0.1, '#ffffff');
    }
  }
  if (has('rimFlags') && roof) {
    // Flags of many colours all the way round the roof's edge.
    const cloth = ['#0b7a48', '#ffffff', '#c8202c', '#F7D417', '#1F55B5', '#ffffff'];
    const inner = (r: Roof, shape: StandShape) => topOf(shape).out + 1.2 - r.reach;
    for (const part of [...SIDES, ...CORNERS]) {
      const edges = edgesOf(part);
      edges.slice(1).forEach((b, i) => {
        const [a, out] = [edges[i], inner(roof, g.sides.far) + 0.1];
        m.quad(point(a, out, roofTop + 0.5), point(edgeAt([a, b], 0.7), out, roofTop + 0.5), point(edgeAt([a, b], 0.7), out, roofTop + 1.5), point(a, out, roofTop + 1.5), cloth[(i * 5 + part.length) % cloth.length]);
      });
    }
  }
  if (has('rimBoards')) for (const sx of [-1, 1]) {
    // Small boards and a row of lamps on the open rim.
    const y = farTop.y + 1.4;
    const z = -CORE_Z - farTop.out - 0.6;
    for (let i = 0; i < 7; i += 1) {
      const x = sx * (2 + i * 3.4);
      m.beam([x, y, z], [x, y + 2.6, z], 0.12, '#c9ced4');
      lit.box(x, y + 2.7, z + 0.1, 2.9, 0.42, 0.34, '#f4f7ff');
    }
    m.beam([sx * 0.4, y + 2.3, z], [sx * 24, y + 2.3, z], 0.26, '#c8cdd4');
  }
  if (has('masts')) for (const side of ['far', 'near'] as Side[]) {
    // Lattice masts carry the roof from outside.
    const e = edgesOf(side);
    const t = topOf(g.sides[side]);
    for (let i = 2; i < e.length; i += 4) {
      const p = (out: number, y: number, s = 0): P3 => [e[i].x + e[i].nx * out + s, y, e[i].z + e[i].nz * out];
      for (const s of [-0.5, 0.5]) m.beam(p(t.out + 2.4, roofTop - 4, s), p(t.out - 3, roofTop + 7.6, 0), 0.34, '#d3202a');
      m.beam(p(t.out - 3, roofTop + 7.6), p(t.out + 1.2 - (roof?.reach ?? 12) + 0.6, roofTop + 0.4), 0.22, '#d3202a');
    }
  }
  if (has('glassTowers')) {
    // Office towers look in over one corner.
    for (const [x, z, w, h] of [[46, -62, 11, 60], [60, -56, 9, 50]]) {
      m.box(x, h / 2, z, w, h, w, '#2b3b4e');
      for (let f = 1; f < h / 2.6; f += 1) for (let k = 0; k < 5; k += 1) {
        const on = noise(f * 7 + k * 3 + x);
        const c = on > 0.86 ? '#e9d6a8' : on > 0.4 ? '#5a7590' : '#465d75';
        const [a, b] = [x - w / 2 + (k + 0.04) * (w / 5), x - w / 2 + (k + 0.96) * (w / 5)];
        lit.quad([a, f * 2.6, z + w / 2 + 0.06], [b, f * 2.6, z + w / 2 + 0.06], [b, f * 2.6 + 1.7, z + w / 2 + 0.06], [a, f * 2.6 + 1.7, z + w / 2 + 0.06], c);
        const [c0, c1] = [z - w / 2 + (k + 0.04) * (w / 5), z - w / 2 + (k + 0.96) * (w / 5)];
        lit.quad([x - w / 2 - 0.06, f * 2.6, c0], [x - w / 2 - 0.06, f * 2.6, c1], [x - w / 2 - 0.06, f * 2.6 + 1.7, c1], [x - w / 2 - 0.06, f * 2.6 + 1.7, c0], dim(c, 0.75));
      }
    }
  }
  if (has('huts')) {
    // A grass bank at one end, with a row of little painted huts on it, hired like boxes.
    for (let i = 0; i < 9; i += 1) m.quad([33 + i * 1.6, i * 0.42, -34], [33 + i * 1.6, i * 0.42, -13], [34.6 + i * 1.6, (i + 1) * 0.42, -13], [34.6 + i * 1.6, (i + 1) * 0.42, -34], i % 2 ? '#5c8a3e' : '#639344');
    const paint = ['#d8492f', '#f4f6f2', '#2b2e33', '#d8492f', '#f4f6f2'];
    paint.forEach((c, i) => {
      const [x, z, y] = [40, -31 + i * 3.6, 2];
      m.box(x, y + 1.2, z, 2.4, 2.4, 2.4, c);
      for (const s of [-1, 1]) m.quad([x - 1.5, y + 2.4, z + s * 1.5], [x + 1.5, y + 2.4, z + s * 1.5], [x + 1.5, y + 3.7, z], [x - 1.5, y + 3.7, z], '#3a3f47');
      m.quad([x - 1.22, y, z - 0.5], [x - 1.22, y, z + 0.5], [x - 1.22, y + 1.8, z + 0.5], [x - 1.22, y + 1.8, z - 0.5], c === '#2b2e33' ? '#f4f6f2' : '#2b2e33');
    });
  }
  if (has('cornerSlabs')) {
    // One open corner has the tall blue panel with a radio mast behind it, the other a slim grey shaft.
    const [x, z] = [CORE_X + 7.4, -CORE_Z - 10.4];
    m.box(-x, 11.5, z, 2.6, 23, 2.6, '#243e82');
    for (const s2 of [-1, 1]) m.box(-x + s2 * 1.36, 11.5, z + 1.3, 0.16, 23, 0.2, '#c2c6cc');
    for (let k = 0; k < 7; k += 1) m.box(-x, 5 + k * 2.4, z + 1.36, 1.2, 1.5, 0.08, k % 2 ? '#F6C21C' : '#f4f6f8');
    for (const [dx, dz] of [[-0.6, 0], [0.6, 0], [0, 0.8]]) m.beam([-x - 3 + dx, 0, z - 4 + dz], [-x - 3 + dx * 0.25, 37, z - 4 + dz * 0.25], 0.16, '#aeb8c2');
    for (let k = 1; k < 13; k += 1) m.beam([-x - 3.6 + k * 0.03, k * 2.8 - 2, z - 4], [-x - 2.4 - k * 0.03, k * 2.8, z - 4], 0.1, '#aeb8c2');
    m.box(x, 10, z, 2, 20, 2, '#9ba1a8');
    m.box(x, 20.3, z, 2.4, 0.6, 2.4, '#243e82');
  }
  if (has('lightArms')) for (const part of ['near', 'nearLeft', 'nearRight'] as Part[]) {
    // Lattice arms lean in from the rim with lamps on their ends.
    const top = topOf(part in g.sides ? g.sides[part as Side] : g.corners[part as Corner]);
    for (const u of part === 'near' ? [0.15, 0.5, 0.85] : [0.5]) {
      const e = edgeAt(edgesOf(part), u);
      const [a, b] = [point(e, top.out + 1, top.y + 0.5), point(e, top.out - 4.6, top.y + 6.6)];
      const [a2, b2] = [point(e, top.out + 1.8, top.y + 1.2), point(e, top.out - 4.2, top.y + 7.4)];
      m.beam(a, b, 0.16, '#c5ccd3');
      m.beam(a2, b2, 0.16, '#c5ccd3');
      for (let k = 0; k < 6; k += 1) m.beam([0, 1, 2].map((c) => a[c] + ((b[c] - a[c]) * k) / 6) as P3, [0, 1, 2].map((c) => a2[c] + ((b2[c] - a2[c]) * (k + 1)) / 6) as P3, 0.09, '#c5ccd3');
      for (const s2 of [-0.8, 0, 0.8]) lit.box(b[0] - e.nz * s2, b[1] - 0.2, b[2] + e.nx * s2, 0.6, 0.5, 0.6, '#fffbe9');
      molds.lamps.push(b);
    }
  }
  if (has('village')) village(g, molds);
  if (has('mountain')) mountain(molds);
}

/** Houses, trees and a church beyond a low ground. */
function village(g: Ground, { m, lit }: Molds) {
  const night = g.time !== 'day';
  const roofs = ['#8c4a3a', '#6e4436', '#5b616b', '#94543f'];
  const walls = ['#c9b79c', '#b5674f', '#d8d2c4', '#a8573f'];
  for (let i = 0; i < 46; i += 1) {
    const a = (i / 46) * Math.PI * 2 + noise(i) * 0.05;
    const r = (g.id === 'local' ? 50 : 62) + noise(i + 40) * 14;
    const [x, z] = [Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.86];
    if (i % 3 === 2) {
      m.lathe(x, z, [[0.4, 0], [0.4, 2.5], [3, 3.4], [2.6, 6.2], [0.2, 9.5]], 7, (k) => (k < 1 ? '#5b4632' : dim('#4f8a42', (night ? 0.4 : 1) * (0.85 + 0.1 * k))));
      continue;
    }
    const [w, h, d] = [6 + noise(i + 3) * 4, 5 + noise(i + 9) * 3, 6];
    const k = night ? 0.42 : 1;
    m.box(x, h / 2, z, w, h, d, dim(walls[i % 4], k));
    const [x0, x1, z0, z1] = [x - w / 2 - 0.4, x + w / 2 + 0.4, z - d / 2 - 0.4, z + d / 2 + 0.4];
    const c = dim(roofs[i % 4], k);
    m.quad([x0, h, z1], [x1, h, z1], [x1, h + 3, z], [x0, h + 3, z], c);
    m.quad([x1, h, z0], [x0, h, z0], [x0, h + 3, z], [x1, h + 3, z], c);
    m.quad([x0, h, z0], [x0, h, z1], [x0, h + 3, z], [x0, h + 3, z], dim(walls[i % 4], 0.85 * k));
    m.quad([x1, h, z1], [x1, h, z0], [x1, h + 3, z], [x1, h + 3, z], dim(walls[i % 4], 0.85 * k));
    for (const s of [-1, 1]) for (const f of [0.3, 0.7]) {
      const [wx, wy] = [x + s * w * 0.24, h * f];
      const zz = z + (z > 0 ? -1 : 1) * (d / 2 + 0.05);
      const glass = night ? (noise(i * 7 + f * 10 + s) > 0.35 ? '#ffd48a' : '#20242c') : '#5c6f80';
      lit.quad([wx - 0.55, wy - 0.6, zz], [wx + 0.55, wy - 0.6, zz], [wx + 0.55, wy + 0.6, zz], [wx - 0.55, wy + 0.6, zz], glass);
    }
  }
  if (g.id !== 'local') return;
  // A church behind the far side.
  m.box(30, 6, -52, 6, 12, 6, '#a9a294');
  m.lathe(30, -52, [[4.4, 12], [0.1, 24]], 4, () => '#6a6f78');
  m.box(39, 4, -52, 13, 8, 7, '#b4ad9f');
}

/** A long ridge with a TV tower on it, over the open ends. */
function mountain({ m, lit }: Molds) {
  const ridge = Array.from({ length: 41 }, (_, i) => {
    const a = -Math.PI + (i / 40) * Math.PI;
    const h = 30 + 13 * Math.sin(i * 0.42) + 5 * Math.sin(i * 1.7);
    return { x: Math.cos(a) * 112, z: Math.sin(a) * 100, h };
  });
  for (let i = 0; i + 1 < ridge.length; i += 1) {
    const [a, b] = [ridge[i], ridge[i + 1]];
    m.quad([a.x, 0, a.z], [b.x, 0, b.z], [b.x, b.h, b.z], [a.x, a.h, a.z], ['#2c3b3a', '#54616b']);
    for (let k = 0; k < 5; k += 1) if (noise(i * 5 + k) > 0.45) {
      const t = noise(i * 11 + k);
      const y = 4 + noise(i * 3 + k * 7) * (a.h - 12);
      const [x, z] = [(a.x + (b.x - a.x) * t) * 0.985, (a.z + (b.z - a.z) * t) * 0.985];
      lit.box(x, y, z, 0.5, 0.45, 0.5, '#ffd48a');
    }
  }
  const p = ridge[13];
  const [x, z, y] = [p.x * 0.98, p.z * 0.98, p.h - 1];
  m.lathe(x, z, [[2.2, y], [1.1, y + 12], [0.8, y + 24], [0.15, y + 36]], 6, (k) => (k % 2 ? '#f2f2f2' : '#d23b34'));
  m.lathe(x, z, [[1.2, y + 13], [3, y + 14.5], [3, y + 17], [1, y + 18]], 10, () => '#e9edf0');
  for (let k = 0; k < 7; k += 1) lit.box(x, y + 6 + k * 4.4, z, 1.1, 0.6, 1.1, k % 2 ? '#ff5b4a' : '#fff1c8');
}

export function buildGround(g: Ground): Built {
  const molds: Molds = { m: new Mold(), lit: new Mold(), glow: new Mold(), glass: new Mold(), lamps: [] };
  const one = (part: Part, shape: StandShape, roof: Roof | undefined, every: number) => {
    if (!shape.length) return;
    const edges = edgesOf(part, 1, capsOf(g, part));
    stand(g, molds, edges, shape, g.seatsAt?.[part] ?? g.seats, part);
    if (roof) roofOver(g, molds, edges, shape, roof, every);
    else if (!(part === 'far' && g.extras.includes('balconies'))) rim(g, molds, edges, shape);
  };
  for (const side of SIDES) one(side, g.sides[side], g.roofs[side as Side], 3);
  for (const corner of CORNERS) one(corner, g.corners[corner], g.cornerRoofs?.[corner] ?? g.cornerRoof, 5);
  extras(g, molds);
  buildPitchside(g, molds);
  // The ground between the boards and stands that stand further back.
  if (g.oval) molds.m.strip(loopEdges(), [2.6, -0.008], [FRONT, -0.008], g.track ?? g.side.strip.color);
  const bend = g.oval && bendOf(g.oval);
  if (bend) for (const l of molds.lamps) [l[0], l[2]] = bend(l[0], l[2]);
  const pieces = (m: Mold) => (m.empty ? [] : piecesOf(m.build(bend)));
  return { solid: pieces(molds.m), lit: pieces(molds.lit), glow: pieces(molds.glow), glass: pieces(molds.glass), lamps: molds.lamps };
}
export { sideEdges };
