'use client';

/** The pitch of a ground: how it is mown, and the marks the games leave on it. Lies under the match's own lines. */

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { lowEndDevice } from '@/lib/lowEndDevice';
import type { Ground } from './grounds';
import { noise } from './shape';

/** World size of the painted grass: past the boards on every side. */
export const GRASS = { w: 60, h: 42, px: 24 };
const X = (x: number) => (x + GRASS.w / 2) * GRASS.px;
const Z = (z: number) => (z + GRASS.h / 2) * GRASS.px;

export type Mark = { kind: 'slide' | 'shot' | 'boots'; x: number; z: number; /** Direction (radians) and length. */ dir: number; len: number; seed: number; /** The slide after one of your goals. */ goal?: boolean };

function mow(ctx: CanvasRenderingContext2D, g: Ground) {
  const { light, dark, cut } = g.grass;
  const { px } = GRASS;
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, GRASS.w * px, GRASS.h * px);
  ctx.fillStyle = dark;
  // Counted from goal line to goal line, so the bands meet the lines as they do on the real pitch.
  const step = 50 / (g.grass.bands ?? 14);
  const deep = 30 / (g.grass.across ?? 8);
  if (cut === 'rings') {
    for (let r = 34; r > 0; r -= 2) {
      ctx.fillStyle = r % 4 ? light : dark;
      ctx.beginPath();
      ctx.arc(X(0), Z(0), r * px, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cut === 'diamonds') {
    ctx.save();
    ctx.translate(X(0), Z(0));
    ctx.rotate(Math.PI / 4);
    for (let i = -10; i < 10; i += 1) for (let j = -10; j < 10; j += 1) if ((i + j) % 2) ctx.fillRect(i * 4.4 * px, j * 4.4 * px, 4.4 * px, 4.4 * px);
    ctx.restore();
  } else {
    if (cut === 'stripes' || cut === 'checks') for (let x = -25 - 2 * step; x < 32; x += 2 * step) ctx.fillRect(X(x), 0, step * px, GRASS.h * px);
    if (cut === 'checks') ctx.globalAlpha = 0.7;
    if (cut === 'along' || cut === 'checks') for (let z = -15 - 2 * deep; z < 22; z += 2 * deep) ctx.fillRect(0, Z(z), GRASS.w * px, deep * px);
    ctx.globalAlpha = 1;
    // The mower's own lines: a thin pale edge where two bands meet.
    ctx.fillStyle = 'rgba(235,255,190,.07)';
    if (cut === 'stripes' || cut === 'checks') for (let x = -25 - 2 * step; x < 32; x += step) ctx.fillRect(X(x) - 1, 0, 2, GRASS.h * px);
    if (cut === 'along' || cut === 'checks') for (let z = -15 - 2 * deep; z < 22; z += deep) ctx.fillRect(0, Z(z) - 1, GRASS.w * px, 2);
  }
  // Blades and small patches: never a flat colour up close.
  ctx.fillStyle = ctx.createPattern(blades(), 'repeat')!;
  ctx.fillRect(0, 0, GRASS.w * px, GRASS.h * px);
}

/** One patch of blades, laid over the whole pitch. */
let patch: HTMLCanvasElement | null = null;
function blades(): HTMLCanvasElement {
  if (patch) return patch;
  patch = document.createElement('canvas');
  const size = (patch.width = patch.height = 320);
  const ctx = patch.getContext('2d')!;
  for (let i = 0; i < 2000; i += 1) {
    ctx.fillStyle = i % 2 ? 'rgba(210,235,140,.07)' : 'rgba(8,40,14,.09)';
    ctx.fillRect(noise(i) * size, noise(i + 0.5) * size, 1.6, 2 + noise(i + 0.2) * 5);
  }
  return patch;
}

/** Bare earth with ragged edges. */
function bald(ctx: CanvasRenderingContext2D, x: number, z: number, rx: number, rz: number, k: number, seed: number) {
  const n = Math.round(150 * k * Math.sqrt(rx * rz));
  for (let i = 0; i < n; i += 1) {
    const a = noise(seed + i) * Math.PI * 2;
    const d = Math.pow(noise(seed + i + 0.4), 0.7);
    ctx.globalAlpha = 0.1 + 0.32 * (1 - d) * k;
    ctx.fillStyle = noise(seed + i + 0.7) < 0.5 ? '#7d6236' : '#5d4727';
    ctx.beginPath();
    ctx.ellipse(X(x + Math.cos(a) * d * rx), Z(z + Math.sin(a) * d * rz), 4 + noise(i) * 9, 2 + noise(i + 3) * 5, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** A running track in the strip between the lines and the boards. */
function lanes(ctx: CanvasRenderingContext2D, color: string) {
  const { px } = GRASS;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.rect(0, 0, GRASS.w * px, GRASS.h * px);
  ctx.roundRect(X(-25.9), Z(-15.7), 51.8 * px, 31.4 * px, 1.2 * px);
  ctx.fill('evenodd');
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = 2;
  for (const d of [0.1, 0.9, 1.7, 2.5]) {
    ctx.beginPath();
    ctx.roundRect(X(-25.9 - d), Z(-15.7 - d), (51.8 + 2 * d) * px, (31.4 + 2 * d) * px, (1.2 + d) * px);
    ctx.stroke();
  }
}

/** What lies round the grass: a strip up to the wall, and the coaches' areas in front of the benches. */
function surround(ctx: CanvasRenderingContext2D, g: Ground) {
  const { px } = GRASS;
  const { strip, benches } = g.side;
  const [w, h] = [25 + strip.past[0], 15 + strip.past[1]];
  if (!g.track) {
    ctx.fillStyle = strip.color;
    ctx.beginPath();
    ctx.rect(0, 0, GRASS.w * px, GRASS.h * px);
    ctx.roundRect(X(-w), Z(-h), 2 * w * px, 2 * h * px, (strip.round ?? 0.4) * px);
    ctx.fill('evenodd');
    // Worn cloth, not one flat colour.
    ctx.save();
    ctx.clip('evenodd');
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = ctx.createPattern(blades(), 'repeat')!;
    ctx.fillRect(0, 0, GRASS.w * px, GRASS.h * px);
    ctx.restore();
    if (strip.line) {
      ctx.strokeStyle = strip.line;
      ctx.lineWidth = 0.14 * px;
      ctx.beginPath();
      ctx.roundRect(X(-w), Z(-h), 2 * w * px, 2 * h * px, (strip.round ?? 0.4) * px);
      ctx.stroke();
    }
  }
  if (g.side.mats) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    ctx.fillStyle = g.side.mats[sz > 0 ? 1 : 0];
    ctx.fillRect(X(sx * 26 - 0.6), Z(sz * 6.6 - 1.5), 1.2 * px, 3 * px);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fillRect(X(sx * 26 - 0.22), Z(sz * 6.6 - 1), 0.44 * px, 2 * px);
  }
  if (!benches || benches.side !== 'far') return;
  ctx.strokeStyle = 'rgba(255,255,255,.7)';
  ctx.lineWidth = 2;
  ctx.setLineDash([9, 7]);
  const half = (benches.half ?? 3) + 0.4;
  for (const s of [-1, 1]) ctx.strokeRect(X(s * benches.x - half), Z(-17.6), half * 2 * px, 2.1 * px);
  ctx.setLineDash([]);
}

export function drawMark(ctx: CanvasRenderingContext2D, m: Mark) {
  const [dx, dz] = [Math.cos(m.dir), Math.sin(m.dir)];
  const knees = m.kind === 'slide' ? [-0.22, 0.22] : m.kind === 'boots' ? [-0.1] : [0];
  ctx.lineCap = 'round';
  for (const off of knees) {
    const parts = 16;
    for (let i = 0; i < parts; i += 1) {
      const t = i / parts;
      const wob = (noise(m.seed + i) - 0.5) * 0.07;
      const [x, z] = [m.x + dx * m.len * t - dz * (off + wob), m.z + dz * m.len * t + dx * (off + wob)];
      ctx.strokeStyle = noise(m.seed + i + 0.3) < 0.55 ? '#5a4122' : '#7b5d30';
      ctx.globalAlpha = 0.8 - 0.35 * t;
      ctx.lineWidth = (m.kind === 'shot' ? 7 : 5.4) * (1 - 0.45 * t) * (0.8 + noise(m.seed + i + 0.6) * 0.5);
      ctx.beginPath();
      ctx.moveTo(X(x), Z(z));
      ctx.lineTo(X(x + (dx * m.len) / parts), Z(z + (dz * m.len) / parts));
      ctx.stroke();
      // Turf thrown up beside the mark.
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = i % 3 ? '#2f7a33' : '#4a3519';
      const side = i % 2 ? 1 : -1;
      ctx.fillRect(X(x - dz * side * (0.16 + noise(m.seed + i) * 0.16)), Z(z + dx * side * (0.16 + noise(m.seed + i) * 0.16)), 3, 3);
    }
  }
  if (m.kind === 'shot') bald(ctx, m.x, m.z, 0.42, 0.3, 0.9, m.seed);
  ctx.globalAlpha = 1;
}

/** `wear` 0 (fresh) to 1 (end of the season): goalmouths and the middle go first, then the wings. */
export function drawGrass(canvas: HTMLCanvasElement, g: Ground, wear: number, marks: Mark[]) {
  const ctx = canvas.getContext('2d')!;
  const fine = canvas.width / (GRASS.w * GRASS.px);
  ctx.setTransform(fine, 0, 0, fine, 0, 0);
  mow(ctx, g);
  if (wear > 0) {
    for (const s of [-1, 1]) {
      bald(ctx, s * 23.6, 0, 1.9, 4.4, wear, 11 + s);
      bald(ctx, s * 19.4, 0, 1.1, 1.1, wear * 0.8, 31 + s);
    }
    bald(ctx, 0, 0, 2.6, 2, wear * 0.75, 51);
    for (let i = 0; i < 9; i += 1) bald(ctx, (noise(i + 60) - 0.5) * 42, (noise(i + 70) - 0.5) * 24, 1.6, 0.9, wear * 0.45, 80 + i);
    for (let i = 0; i < Math.round(26 * wear); i += 1) drawMark(ctx, { kind: 'boots', x: (noise(i + 90) - 0.5) * 46, z: (noise(i + 95) - 0.5) * 26, dir: noise(i + 99) * 6.3, len: 0.7 + noise(i) * 0.9, seed: i * 13 });
  }
  for (const m of marks) drawMark(ctx, m);
  if (g.track) lanes(ctx, g.track);
  surround(ctx, g);
}

/** `fine`: how sharp (a phone's screen shows no more than 0.75). */
export function grassCanvas(fine = 1): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = GRASS.w * GRASS.px * fine;
  c.height = GRASS.h * GRASS.px * fine;
  return c;
}
const fineness = () => (window.matchMedia?.('(pointer: coarse)').matches || lowEndDevice() ? 0.75 : 1);

export function GroundGrass({ ground, wear = 0, marks = NONE, y = -0.012, tone = 1 }: { ground: Ground; wear?: number; marks?: Mark[]; y?: number; /** Under stronger lights than its own: how much of them it takes. */ tone?: number }) {
  // Sized once: a texture that has been sent to the graphics card cannot change size.
  const canvas = useMemo(() => grassCanvas(fineness()), []);
  const map = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [canvas]);
  /** What is on the canvas now, so a new mark is drawn over it and the rest left alone. */
  const on = useRef<{ canvas: HTMLCanvasElement; ground: Ground; wear: number; marks: Mark[] } | null>(null);
  const live = useRef(map);
  useEffect(() => {
    live.current = map;
    const was = on.current;
    const more = was && was.canvas === canvas && was.ground === ground && was.wear === wear && was.marks.every((m, i) => m === marks[i]) ? marks.slice(was.marks.length) : null;
    if (more) more.forEach((m) => drawMark(canvas.getContext('2d')!, m));
    else drawGrass(canvas, ground, wear, marks);
    on.current = { canvas, ground, wear, marks };
    live.current.needsUpdate = true;
  }, [canvas, map, ground, wear, marks]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
      <planeGeometry args={[GRASS.w, GRASS.h]} />
      <meshLambertMaterial map={map} color={new THREE.Color(tone, tone, tone)} />
    </mesh>
  );
}
const NONE: Mark[] = [];
