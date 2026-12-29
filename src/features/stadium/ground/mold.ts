/** Builds one mesh out of many flat pieces: steps, walls, roofs and beams follow the pitch's edge. */

import * as THREE from 'three';
import { at, type Bend, type Edge } from './shape';

export type P3 = [number, number, number];
/** One colour, or one for the start (a, b) and one for the end (c, d) of a piece: soft shade. */
export type Paint = string | [string, string];

export class Mold {
  private pos: number[] = [];
  private col: number[] = [];
  private c = new THREE.Color();
  private c2 = new THREE.Color();

  quad(a: P3, b: P3, c: P3, d: P3, paint: Paint) {
    this.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    const [from, to] = typeof paint === 'string' ? [paint, paint] : paint;
    this.c.set(from);
    this.c2.set(to);
    for (const k of [this.c, this.c, this.c2, this.c, this.c2, this.c2]) this.col.push(k.r, k.g, k.b);
  }

  /** A strip along the edge from one line (distance out, height) to another. */
  strip(edges: Edge[], from: [number, number], to: [number, number], paint: Paint | ((i: number) => Paint)) {
    this.band(edges, () => from, () => to, paint);
  }

  /** The same where the lines move along the stand (a wavy roof). */
  band(edges: Edge[], from: (e: Edge) => [number, number], to: (e: Edge) => [number, number], paint: Paint | ((i: number) => Paint)) {
    const p = (e: Edge, [out, y]: [number, number]): P3 => {
      const [x, z] = at(e, out);
      return [x, y, z];
    };
    for (let i = 0; i < edges.length - 1; i += 1) {
      const [a, b] = [edges[i], edges[i + 1]];
      this.quad(p(a, from(a)), p(b, from(b)), p(b, to(b)), p(a, to(a)), typeof paint === 'function' ? paint(i) : paint);
    }
  }

  /** The side of a step, seen where a stand ends. */
  cap(e: Edge, out0: number, out1: number, y0: number, y1: number, color: string) {
    const [ax, az] = at(e, out0);
    const [bx, bz] = at(e, out1);
    this.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], color);
  }

  beam(a: P3, b: P3, t: number, color: string, tall = t) {
    const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const side = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(side, dir);
    const k = ([x, y, z]: P3, s: number, u: number): P3 => [x + (side.x * s * t + up.x * u * tall) / 2, y + (side.y * s * t + up.y * u * tall) / 2, z + (side.z * s * t + up.z * u * tall) / 2];
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
    ring.forEach(([s, u], i) => {
      const [s2, u2] = ring[(i + 1) % 4];
      this.quad(k(a, s, u), k(a, s2, u2), k(b, s2, u2), k(b, s, u), color);
    });
  }

  /** Beams from point to point. */
  path(points: P3[], t: number, color: string) {
    for (let i = 0; i + 1 < points.length; i += 1) this.beam(points[i], points[i + 1], t, color);
  }

  /** A flat triangle grid between two lines of points: a steel girder seen from the side. */
  lattice(low: P3[], high: P3[], t: number, color: string) {
    this.path(low, t * 1.5, color);
    this.path(high, t * 1.5, color);
    for (let i = 0; i < low.length; i += 1) {
      this.beam(low[i], high[i], t, color);
      if (i + 1 < low.length) this.beam(i % 2 ? low[i] : high[i], i % 2 ? high[i + 1] : low[i + 1], t, color);
    }
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
    const [x0, x1, y0, y1, z0, z1] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2];
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], color);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color);
  }

  /** An upright round tower from [radius, height] pairs. */
  lathe(x: number, z: number, profile: [number, number][], sides: number, paint: (k: number) => string) {
    for (let k = 0; k + 1 < profile.length; k += 1) {
      for (let i = 0; i < sides; i += 1) {
        const p = ([r, h]: [number, number], j: number): P3 => [x + Math.cos((j / sides) * Math.PI * 2) * r, h, z + Math.sin((j / sides) * Math.PI * 2) * r];
        this.quad(p(profile[k], i), p(profile[k], i + 1), p(profile[k + 1], i + 1), p(profile[k + 1], i), paint(k));
      }
    }
  }

  get empty() {
    return !this.pos.length;
  }

  build(bend?: Bend): THREE.BufferGeometry {
    if (bend) for (let i = 0; i < this.pos.length; i += 3) [this.pos[i], this.pos[i + 2]] = bend(this.pos[i], this.pos[i + 2]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}

/** A flat band round the pitch for moving pictures: u runs in world units, v from bottom to top. */
export function bandOf(edges: Edge[], outer: number | ((e: Edge) => number), y0: number | ((e: Edge) => number), y1: number, bend?: Bend): THREE.BufferGeometry {
  const out = typeof outer === 'number' ? () => outer : outer;
  const low = typeof y0 === 'number' ? () => y0 : y0;
  const pos: number[] = [];
  const uv: number[] = [];
  let u = 0;
  for (let i = 0; i < edges.length - 1; i += 1) {
    const [a, b] = [at(edges[i], out(edges[i])), at(edges[i + 1], out(edges[i + 1]))];
    const [[ax, az], [bx, bz]] = bend ? [bend(...a), bend(...b)] : [a, b];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 1e-4) continue;
    const [ya, yb] = [low(edges[i]), low(edges[i + 1])];
    pos.push(ax, ya, az, bx, yb, bz, bx, y1, bz, ax, ya, az, bx, y1, bz, ax, y1, az);
    uv.push(u, 0, u + len, 0, u + len, 1, u, 0, u + len, 1, u, 1);
    u += len;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.userData.length = u;
  return g;
}
export const mixHex = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
export const dim = (hex: string, k: number) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
