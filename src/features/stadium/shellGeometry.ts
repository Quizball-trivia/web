/**
 * A ground's theme as geometry, built once per theme (never per frame): the roof, the outer skin and the signature
 * pieces, merged into three meshes: solid (lit, vertex colours), glow (unlit: lamps, screens, windows at night) and
 * the façade (one small canvas texture). Low-poly on purpose: a few thousand triangles for the whole shell.
 */

import * as THREE from 'three';
import { TERRACE, TRACK_W, isOpenEnd, terracePoint, trackEdge, type TerraceProfile } from './stadium3d.layout';
import type { FacadeKind, StadiumTheme, ThemeDetail } from './theme';

type V3 = [number, number, number];

/** Roof geometry shared with the night exterior (its lamps hang on the same lip). */
const ROOF_OVER = 3.2;
const ROOF_RISE = 1.4;
const WALL = 3.2;
/** Seats facing the camera's side (+z) that the match leaves out. */
const NEAR_NZ = 0.45;
const REACH: Record<StadiumTheme['roof']['kind'], number> = { none: 0, ring: 9, closed: 14, membrane: 11, wave: 10, canopyFar: 10 };
/** Far landmarks sit this far out, inside the match camera's sky (radius 125). */
const LANDMARK_R = 96;

class Builder {
  pos: number[] = [];
  col: number[] = [];
  private c = new THREE.Color();

  tri(a: V3, b: V3, c: V3, color: string) {
    this.c.set(color);
    this.pos.push(...a, ...b, ...c);
    for (let k = 0; k < 3; k += 1) this.col.push(this.c.r, this.c.g, this.c.b);
  }

  quad(a: V3, b: V3, c: V3, d: V3, color: string) {
    this.tri(a, b, c, color);
    this.tri(a, c, d, color);
  }

  /** A tapered tube from p0 to p1 (`sides` faces), its end caps closed. */
  prism(p0: V3, p1: V3, r0: number, r1: number, sides: number, color: string, phase = Math.PI / 4) {
    const axis = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize();
    const ref = Math.abs(axis.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const u = new THREE.Vector3().crossVectors(axis, ref).normalize();
    const v = new THREE.Vector3().crossVectors(axis, u).normalize();
    const ring = (p: V3, r: number) =>
      Array.from({ length: sides }, (_, i) => {
        const a = phase + (i / sides) * Math.PI * 2;
        return [p[0] + (u.x * Math.cos(a) + v.x * Math.sin(a)) * r, p[1] + (u.y * Math.cos(a) + v.y * Math.sin(a)) * r, p[2] + (u.z * Math.cos(a) + v.z * Math.sin(a)) * r] as V3;
      });
    const a = ring(p0, r0);
    const b = ring(p1, r1);
    for (let i = 0; i < sides; i += 1) {
      const j = (i + 1) % sides;
      this.quad(a[i], a[j], b[j], b[i], color);
      if (r1 > 0.05) this.tri(p1, b[i], b[j], color);
      this.tri(p0, a[j], a[i], color);
    }
  }

  /** A box centred on `c`, turned `yaw` round y. */
  box(c: V3, size: V3, yaw: number, color: string) {
    const [w, h, d] = size.map((s) => s / 2);
    const cs = Math.cos(yaw);
    const sn = Math.sin(yaw);
    const p = (x: number, y: number, z: number): V3 => [c[0] + x * cs + z * sn, c[1] + y, c[2] - x * sn + z * cs];
    const v = [p(-w, -h, -d), p(w, -h, -d), p(w, h, -d), p(-w, h, -d), p(-w, -h, d), p(w, -h, d), p(w, h, d), p(-w, h, d)];
    const f = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]];
    for (const [a, b, cc, dd] of f) this.quad(v[a], v[b], v[cc], v[dd], color);
  }

  /** A turned solid at (x, z) from [radius, height] pairs, bottom to top. */
  lathe(x: number, z: number, profile: [number, number][], sides: number, color: string, y0 = 0) {
    for (let k = 0; k + 1 < profile.length; k += 1) {
      const [r0, h0] = profile[k];
      const [r1, h1] = profile[k + 1];
      for (let i = 0; i < sides; i += 1) {
        const a0 = (i / sides) * Math.PI * 2;
        const a1 = ((i + 1) / sides) * Math.PI * 2;
        const P = (r: number, h: number, a: number): V3 => [x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r];
        this.quad(P(r0, h0, a0), P(r0, h0, a1), P(r1, h1, a1), P(r1, h1, a0), color);
      }
    }
  }

  build(): THREE.BufferGeometry | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}

/** A point round the bowl's top row: where the back wall stands and which way is out. */
interface RimSample {
  a: number;
  nx: number;
  nz: number;
  /** The back of the top row (feet of the back wall). */
  top: V3;
  /** Distance from the track's edge to the back of the top row. */
  out: number;
}

function rim(rows: number, profile: TerraceProfile, n: number): RimSample[] {
  const step = TERRACE.row / TERRACE.gain;
  const d = (rows + 1) * step;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const e = trackEdge(Math.cos(a) * 200, Math.sin(a) * 200);
    return { a, nx: e.nx, nz: e.nz, top: terracePoint(e.ex, e.ez, e.nx, e.nz, d, profile), out: TERRACE.setback + d * TERRACE.gain };
  });
}

const add = (p: V3, nx: number, nz: number, k: number, dy = 0): V3 => [p[0] + nx * k, p[1] + dy, p[2] + nz * k];

/** Points along a quadratic arc from p0 over `peak` height to p1, leaning out by `lean` per unit of height (x/z). */
function arcPoints(p0: V3, p1: V3, peak: number, segments: number, lean: [number, number] = [0, 0]): V3[] {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    const h = 4 * peak * t * (1 - t);
    return [p0[0] + (p1[0] - p0[0]) * t + lean[0] * h, p0[1] + (p1[1] - p0[1]) * t + h, p0[2] + (p1[2] - p0[2]) * t + lean[1] * h];
  });
}

function tube(b: Builder, pts: V3[], r: number, color: string, sides = 4) {
  for (let i = 0; i + 1 < pts.length; i += 1) b.prism(pts[i], pts[i + 1], r, r, sides, color);
}

export interface ShellParts {
  solid: THREE.BufferGeometry | null;
  glow: THREE.BufferGeometry | null;
  facade: THREE.BufferGeometry | null;
  /** Floodlight heads to put a halo on at night (world positions). */
  lamps: V3[];
  /** The highest point of the stands' back wall (signature pieces are sized from it). */
  wallTop: number;
}

export interface ShellInput {
  theme: StadiumTheme;
  detail: ThemeDetail;
  rows: number;
  profile: TerraceProfile;
  night: boolean;
  hideNear: boolean;
}

export function buildShell({ theme, detail, rows, profile, night, hideNear }: ShellInput): ShellParts {
  const solid = new Builder();
  const glow = new Builder();
  const N = 96;
  const ring = rim(rows, profile, N);
  const skip = (s: RimSample) => (hideNear && s.nz > NEAR_NZ) || isOpenEnd(profile, s.nx);
  const wallTop = Math.max(...ring.map((s) => s.top[1])) + WALL;
  const { hx, hz } = TRACK_W;
  const outMax = ring[0].out;
  const land = night ? '#16213a' : '#6f8aa0';
  const dark = (hex: string, k: number) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
  const lamps: V3[] = [];

  /* Roof */
  const kind = theme.roof.kind;
  const reach = theme.roof.reach ?? REACH[kind];
  if (kind !== 'none') {
    const roofColor = theme.roof.color;
    const fascia = dark(roofColor, 0.72);
    for (let i = 0; i < N; i += 1) {
      const s0 = ring[i];
      const s1 = ring[(i + 1) % N];
      if (skip(s0) || skip(s1)) continue;
      if (kind === 'canopyFar' && (s0.nz > -0.3 || s1.nz > -0.3)) continue;
      const lift = (s: RimSample) => (kind === 'wave' ? 4.5 * (0.5 - 0.5 * Math.cos(2 * s.a)) : kind === 'membrane' ? 1.2 : 0);
      const back = (s: RimSample) => add(s.top, -s.nx, -s.nz, 0.08, ROOF_OVER);
      const lip = (s: RimSample) => add(s.top, -s.nx, -s.nz, reach, ROOF_OVER + ROOF_RISE + lift(s));
      const drop = (p: V3, k: number): V3 => [p[0], p[1] - k, p[2]];
      solid.quad(back(s0), back(s1), lip(s1), lip(s0), roofColor);
      solid.quad(lip(s0), lip(s1), drop(lip(s1), kind === 'membrane' ? 0.25 : 0.8), drop(lip(s0), kind === 'membrane' ? 0.25 : 0.8), fascia);
      // The 360° screen under the closing roof's lip.
      if (theme.signature.includes('screenRing') && detail === 'full') {
        glow.quad(drop(lip(s0), 0.8), drop(lip(s1), 0.8), drop(lip(s1), 2.6), drop(lip(s0), 2.6), night ? (i % 6 < 3 ? '#4f8dff' : '#cfe0ff') : '#1b2334');
      }
    }
  }

  /* Façade: the outer skin from the ground to the roof, bulging for cushions, widening upwards for a lantern. */
  const bulge: Record<FacadeKind, [number, number, number]> = { plain: [0, 0, 0], ribbon: [0, 0.5, 0], cushion: [0.2, 3, 0.6], lantern: [-2.4, 0.6, 2.6], brick: [0, 0, 0], panels: [0, 0, 0] };
  const fpos: number[] = [];
  const fuv: number[] = [];
  const [b0, b1, b2] = bulge[theme.facade.kind];
  let along = 0;
  const skinTop = wallTop + (kind === 'none' ? 0 : ROOF_RISE);
  for (let i = 0; i < N; i += 1) {
    const s0 = ring[i];
    const s1 = ring[(i + 1) % N];
    const seg = Math.hypot(s1.top[0] - s0.top[0], s1.top[2] - s0.top[2]);
    const u0 = along / 10;
    along += seg;
    const u1 = along / 10;
    if (skip(s0) || skip(s1)) continue;
    const level = (s: RimSample, v: number, off: number): V3 => [s.top[0] + s.nx * (0.2 + off), skinTop * v, s.top[2] + s.nz * (0.2 + off)];
    const bands: [number, number][] = [[0, b0], [0.5, b1], [1, b2]];
    for (let k = 0; k < 2; k += 1) {
      const [va, oa] = bands[k];
      const [vb, ob] = bands[k + 1];
      const p = [level(s0, va, oa), level(s1, va, oa), level(s1, vb, ob), level(s0, vb, ob)];
      fpos.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
      fuv.push(u0, va, u1, va, u1, vb, u0, va, u1, vb, u0, vb);
    }
    // The skin's lid, closing the gap between it and the roof / back wall.
    solid.quad(level(s0, 1, b2), level(s1, 1, b2), [s1.top[0], skinTop, s1.top[2]], [s0.top[0], skinTop, s0.top[2]], dark(theme.facade.color, 0.85));
  }
  let facade: THREE.BufferGeometry | null = null;
  if (fpos.length) {
    facade = new THREE.BufferGeometry();
    facade.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3));
    facade.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2));
  }

  /* Floodlights on four corner masts (the old-ground style). */
  const corner = (sx: number, sz: number, push: number): V3 => {
    const e = trackEdge(sx * 200, sz * 200 * (hz / hx));
    const s = ring.reduce((best, r) => (Math.hypot(r.nx - e.nx, r.nz - e.nz) < Math.hypot(best.nx - e.nx, best.nz - e.nz) ? r : best), ring[0]);
    return add([s.top[0], 0, s.top[2]], s.nx, s.nz, push);
  };
  const corners: [number, number][] = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  if (theme.floodlights === 'masts') {
    for (const [sx, sz] of corners) {
      if (hideNear && sz > 0) continue;
      if (profile.openEnd && sx > 0 && sz > 0) continue;
      const base = corner(sx, sz, 4);
      const top: V3 = [base[0], wallTop + 20, base[2]];
      solid.prism(base, top, 0.9, 0.35, 4, night ? '#3a4560' : '#b9c2cb');
      const yaw = Math.atan2(-base[0], -base[2]);
      const head: V3 = [top[0] - Math.sin(yaw) * 0.6, top[1] + 1.6, top[2] - Math.cos(yaw) * 0.6];
      solid.box([top[0], top[1] + 1.6, top[2]], [6, 3.6, 0.5], yaw, '#2a3142');
      glow.box(head, [5.4, 3, 0.2], yaw, night ? '#fff4cf' : '#dfe6ec');
      lamps.push(head);
    }
  }

  if (detail !== 'full') return { solid: solid.build(), glow: glow.build(), facade, lamps, wallTop };

  /* Signature pieces */
  const accent = theme.accent;
  const sig = new Set(theme.signature);
  const roofY = wallTop + ROOF_RISE;
  const farZ = -(hz + outMax);

  if (sig.has('arch')) {
    // One lattice arch over the far stand, leaning out over it.
    const pts = arcPoints([-(hx + outMax + 4), 0, farZ + 2], [hx + outMax + 4, 0, farZ + 2], wallTop + 30, 26, [0, -0.32]);
    tube(solid, pts, 0.75, accent, 6);
    for (let i = 5; i <= 21; i += 4) {
      const p = pts[i];
      solid.prism(p, [p[0], roofY, farZ + reach], 0.08, 0.08, 3, '#9aa6b3');
    }
  }

  if (sig.has('spiralTowers')) {
    const band = (x: number, z: number, r: number, h: number) => {
      const bands = Math.round(h / 2.2);
      for (let k = 0; k < bands; k += 1) solid.lathe(x, z, [[r, (k * h) / bands], [r, ((k + 1) * h) / bands]], 12, k % 2 ? '#8e877a' : '#d6d0c4');
      solid.lathe(x, z, [[r, h], [r * 0.6, h + 0.6], [0, h + 0.7]], 12, '#c9c3b6');
    };
    const towerTop = wallTop + 7;
    const cs = corners.filter(([, sz]) => !(hideNear && sz > 0)).map(([sx, sz]) => ({ sx, sz, p: corner(sx, sz, 2.5) }));
    for (const { p } of cs) band(p[0], p[2], 3.2, towerTop);
    for (const x of [-0.45, 0, 0.45]) {
      for (const sz of [-1, 1]) {
        if (hideNear && sz > 0) continue;
        band(x * (hx + outMax), sz * (hz + outMax + 3), 2.3, wallTop - 2);
      }
    }
    // The red girders on the corner towers, round the roof's rim and past it.
    const gy = towerTop + 0.4;
    const at = (sx: number, sz: number) => cs.find((c) => c.sx === sx && c.sz === sz)?.p;
    const girder = (p: V3 | undefined, q: V3 | undefined) => p && q && solid.prism([p[0], gy, p[2]], [q[0], gy, q[2]], 1.1, 1.1, 4, accent);
    girder(at(-1, -1), at(1, -1));
    girder(at(-1, 1), at(1, 1));
    girder(at(-1, -1), at(-1, 1));
    girder(at(1, -1), at(1, 1));
  }

  if (sig.has('pylons')) {
    for (const sz of [-1, 1]) {
      if (hideNear && sz > 0) continue;
      for (const k of [-0.78, -0.27, 0.27, 0.78]) {
        const x = k * (hx + outMax);
        const z = sz * (hz + outMax + 4);
        const top: V3 = [x, wallTop + 24, z];
        solid.prism([x, 0, z], top, 1.2, 0.45, 4, accent);
        // Cables down to the roof's lip.
        for (const dx of [-7, 7]) solid.prism(top, [x + dx, roofY, sz * (hz + outMax - reach + 2)], 0.07, 0.07, 3, '#2a2f38');
      }
    }
  }

  if (sig.has('redArches')) {
    const cx = hx + outMax * 0.55;
    const cz = hz + outMax * 0.55;
    const arches: [V3, V3, number][] = [
      [[-cx, roofY, -cz], [cx, roofY, -cz], 16],
      [[-cx, roofY, -cz], [-cx, roofY, cz], 11],
      [[cx, roofY, -cz], [cx, roofY, cz], 11],
    ];
    if (!hideNear) arches.push([[-cx, roofY, cz], [cx, roofY, cz], 16]);
    for (const [p, q, h] of arches) tube(solid, arcPoints(p, q, h, 22), 0.7, accent, 6);
    for (const [sx, sz] of corners) if (!(hideNear && sz > 0)) solid.box([sx * cx, roofY - 1.5, sz * cz], [2.4, 3, 2.4], 0, '#c9c4ba');
  }

  if (sig.has('boxes')) {
    // The flat side: a near-vertical stack of glass boxes over the far stand.
    const w = 2 * (hx + 3);
    const zBack = farZ + 1.2;
    for (let k = 0; k < 3; k += 1) {
      const y = wallTop + 1.4 + k * 3.1;
      solid.box([0, y, zBack + 1.5 * k], [w, 2.9, 3], 0, theme.facade.color);
      glow.quad([-w / 2 + 1, y - 0.9, zBack + 1.5 * k + 1.55], [w / 2 - 1, y - 0.9, zBack + 1.5 * k + 1.55], [w / 2 - 1, y + 0.9, zBack + 1.5 * k + 1.55], [-w / 2 + 1, y + 0.9, zBack + 1.5 * k + 1.55], night ? '#ffd98a' : '#1a2438');
      solid.box([0, y + 1.55, zBack + 1.5 * k + 0.2], [w + 0.4, 0.3, 3.4], 0, theme.facade.accent ?? '#f6c21c');
    }
    solid.box([0, wallTop + 11, zBack + 2.4], [w + 2, 0.6, 7], 0, '#e8edf2');
  }

  if (sig.has('ribs')) {
    // A crown of concrete ribs round the outside, higher along the sides than at the ends.
    for (let i = 0; i < N; i += 2) {
      const s = ring[i];
      if (skip(s)) continue;
      const foot = add([s.top[0], 0, s.top[2]], s.nx, s.nz, 1.4);
      const head = add([s.top[0], wallTop + 2.5 + 3.5 * Math.abs(s.nz), s.top[2]], s.nx, s.nz, 3.6);
      solid.prism(foot, head, 0.5, 0.8, 4, '#d9d6cf', Math.atan2(s.nz, s.nx));
    }
  }

  /* Far landmarks behind the far stand (on the match camera's skyline). */
  const L = (x: number, z: number): [number, number] => {
    const k = LANDMARK_R / Math.hypot(x, z);
    return [x * k, z * k];
  };
  if (sig.has('tvTower') || sig.has('fortress')) {
    const [x, z] = L(-0.6, -1);
    solid.lathe(x, z, [[34, 0], [26, 7], [14, 14], [4, 17], [0, 17.5]], 14, land);
    if (sig.has('tvTower')) {
      solid.prism([x, 17, z], [x, 52, z], 2.6, 0.5, 4, night ? '#3b4660' : '#eef0f2');
      solid.prism([x, 52, z], [x, 64, z], 0.5, 0.15, 4, '#e0413a');
      for (const y of [32, 42]) solid.lathe(x, z, [[0, 0], [2.6, 0], [2.6, 1.6], [0, 1.6]], 8, y === 42 ? '#e0413a' : night ? '#4a5573' : '#ffffff', y);
      if (night) glow.box([x, 64.5, z], [0.8, 0.8, 0.8], 0, '#ff5a4a');
    }
    if (sig.has('fortress')) {
      const [fx, fz] = L(-1, -0.7);
      solid.lathe(fx, fz, [[26, 0], [20, 6], [10, 11], [0, 12]], 12, land);
      for (let k = -2; k <= 2; k += 1) solid.box([fx + k * 4.2, 12 + (k % 2 ? 1.5 : 3), fz + 1], [3.4, k % 2 ? 3 : 6, 3.4], 0, night ? '#2f3b5c' : '#c9b48f');
    }
  }
  if (sig.has('volcano')) {
    const [x, z] = L(0.55, -1);
    solid.lathe(x, z, [[48, 0], [32, 14], [14, 30], [8, 33], [0, 33.5]], 16, land);
    solid.lathe(x, z, [[16.5, 27.5], [8.3, 33.1], [0, 33.7]], 16, night ? '#9aa8c4' : '#ffffff');
  }
  if (sig.has('sugarloaf')) {
    const [x, z] = L(-0.62, -1);
    solid.lathe(x, z, [[17, 0], [17, 9], [15, 22], [11, 31], [5, 36], [0, 37]], 14, land);
    const [x2, z2] = L(-0.85, -1);
    solid.lathe(x2, z2, [[13, 0], [11, 8], [6, 13], [0, 14]], 12, land);
    solid.prism([x2, 13.5, z2], [x, 36.5, z], 0.08, 0.08, 3, night ? '#7a8cb0' : '#38546a');
  }
  if (sig.has('cranes')) {
    for (const k of [0.45, 0.7]) {
      const [x, z] = L(k, -1);
      const c = night ? '#5a6b8c' : '#8c98a6';
      for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) solid.prism([x + dx, 0, z + dz], [x + dx * 0.4, 22, z + dz * 0.4], 0.5, 0.4, 4, c);
      solid.prism([x - 16, 22, z], [x + 16, 22, z], 0.7, 0.7, 4, c);
      solid.prism([x, 22, z], [x, 30, z], 0.4, 0.3, 4, c);
    }
  }
  if (sig.has('minarets')) {
    const [x, z] = L(-0.5, -1);
    const stone = night ? '#2a3550' : '#b9c4cf';
    solid.box([x, 4, z], [26, 8, 20], 0, stone);
    solid.lathe(x, z, [[9, 0], [8.4, 3], [6.4, 6], [3.4, 8], [0, 8.6]], 14, stone, 8);
    for (const [dx, dz] of [[-15, -12], [15, -12], [-15, 12], [15, 12]]) {
      solid.prism([x + dx, 0, z + dz], [x + dx, 30, z + dz], 0.8, 0.8, 8, stone);
      solid.prism([x + dx, 30, z + dz], [x + dx, 35, z + dz], 0.9, 0.05, 8, stone);
    }
  }
  if (sig.has('basilica')) {
    const [x, z] = L(0.5, -1);
    const stone = night ? '#3a4560' : '#ede6d6';
    solid.lathe(x, z, [[30, 0], [22, 10], [10, 16], [0, 17]], 14, land);
    solid.box([x, 19.5, z], [16, 6, 7], 0, stone);
    solid.box([x + 3, 25, z], [4, 17, 4], 0, stone);
    solid.prism([x + 3, 33.5, z], [x + 3, 37.5, z], 0.9, 0.5, 6, '#f2c230');
  }
  if (sig.has('palms')) {
    for (const [k, w] of [[-0.9, -0.5], [-0.75, -1], [0.75, -1], [0.95, -0.4], [-1, 0.1], [1, 0.15]] as [number, number][]) {
      const r = Math.hypot(hx + outMax + 10, hz + outMax + 10);
      const len = Math.hypot(k, w);
      const x = (k / len) * r;
      const z = (w / len) * r;
      if (hideNear && z > 0) continue;
      const top: V3 = [x, 10, z];
      solid.prism([x, 0, z], top, 0.45, 0.3, 5, night ? '#2a2a3a' : '#7a5a3a');
      for (let f = 0; f < 6; f += 1) {
        const a = (f / 6) * Math.PI * 2;
        solid.prism(top, [x + Math.cos(a) * 4.5, 8.4, z + Math.sin(a) * 4.5], 0.6, 0.1, 3, night ? '#1d3a2a' : '#3f7a4a');
      }
    }
  }

  return { solid: solid.build(), glow: glow.build(), facade, lamps, wallTop };
}

/** The façade's texture: one small repeating tile per kind, drawn for day or night. */
export function facadeTexture(theme: StadiumTheme, night: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const base = theme.facade.color;
  const accent = theme.facade.accent ?? '#ffffff';
  const fill = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 256, 128);
  };
  const shade = (hex: string, k: number) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
  switch (theme.facade.kind) {
    case 'ribbon': {
      fill(night ? '#1c2438' : base);
      ctx.lineWidth = 5;
      for (let k = 0; k < 9; k += 1) {
        ctx.strokeStyle = night ? '#bcd6ff' : '#ffffff';
        ctx.beginPath();
        for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, 10 + k * 13 + Math.sin((x / 256) * Math.PI * 2 + k) * 3);
        ctx.stroke();
      }
      break;
    }
    case 'cushion': {
      fill(night ? accent : base);
      ctx.strokeStyle = night ? shade(accent, 1.4) : '#93a2b1';
      ctx.lineWidth = 2;
      for (let y = 0; y < 128; y += 16) {
        for (let x = 0; x < 256; x += 22) {
          ctx.beginPath();
          ctx.moveTo(x + 11, y);
          ctx.lineTo(x + 22, y + 8);
          ctx.lineTo(x + 11, y + 16);
          ctx.lineTo(x, y + 8);
          ctx.closePath();
          ctx.stroke();
        }
      }
      break;
    }
    case 'lantern': {
      const g = ctx.createLinearGradient(0, 0, 256, 0);
      g.addColorStop(0, shade(base, night ? 1.15 : 0.8));
      g.addColorStop(0.5, night ? '#ffd36b' : base);
      g.addColorStop(1, shade(base, night ? 1.15 : 0.8));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = night ? '#fff0c2' : '#7a5214';
      ctx.lineWidth = 1.6;
      for (let y = 0; y < 128; y += 16) {
        for (let x = 0; x < 256; x += 16) {
          ctx.beginPath();
          ctx.moveTo(x + 8, y + 1);
          ctx.lineTo(x + 15, y + 8);
          ctx.lineTo(x + 8, y + 15);
          ctx.lineTo(x + 1, y + 8);
          ctx.closePath();
          ctx.stroke();
        }
      }
      // The triangular openings in the shell's lower band.
      ctx.fillStyle = night ? '#fff2c8' : '#3a2a10';
      for (let x = 0; x < 256; x += 21) {
        ctx.beginPath();
        ctx.moveTo(x + 2, 128);
        ctx.lineTo(x + 10, 104);
        ctx.lineTo(x + 18, 128);
        ctx.fill();
      }
      break;
    }
    case 'brick': {
      fill(night ? shade(base, 0.45) : base);
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      for (let y = 0; y < 128; y += 8) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
        for (let x = (y / 8) % 2 ? 0 : 8; x < 256; x += 16) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 8);
          ctx.stroke();
        }
      }
      ctx.fillStyle = night ? '#ffe3a0' : accent;
      ctx.fillRect(0, 10, 256, 12);
      break;
    }
    case 'panels': {
      fill(night ? '#1e0a10' : shade(base, 0.7));
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = night ? shade(base, 0.55) : base;
        ctx.fillRect(x + 2, 0, 12, 128);
      }
      ctx.fillStyle = night ? '#ffe3a0' : accent;
      ctx.fillRect(0, 18, 256, 6);
      break;
    }
    default: {
      fill(night ? shade(base, 0.3) : base);
      ctx.fillStyle = night ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.14)';
      for (let x = 0; x < 256; x += 16) ctx.fillRect(x, 0, 3, 128);
      ctx.fillStyle = night ? '#ffd99a' : shade(base, 0.6);
      for (let x = 4; x < 256; x += 16) ctx.fillRect(x + 2, 30, 8, 10);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 4, 256, 5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
