'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GALLERY_FRAMES, SHIRT_FRAME, TROPHY_CASES } from './roomWalls';

/**
 * What hangs on (or stands in front of) the gallery and trophy walls: separate pieces, drawn at a much higher
 * resolution than the wall itself. Kits are colour patterns only — no crests, no sponsors, no names.
 */
type Pattern = 'plain' | 'stripes' | 'thin' | 'hoops' | 'sash' | 'halves' | 'band' | 'centre' | 'chest' | 'checks' | 'sleeves';
type Kit = { body: string; second: string; third?: string; pattern: Pattern; trim: string; number: string; edge?: string; no: number };

const KITS: Kit[] = [
  { body: '#f6f6f2', second: '#d0112b', pattern: 'sash', trim: '#d0112b', number: '#111111', no: 9 },
  { body: '#f6f6f2', second: '#75aadb', pattern: 'stripes', trim: '#111111', number: '#111111', no: 10 },
  { body: '#a50044', second: '#004d98', pattern: 'stripes', trim: '#edbb00', number: '#edbb00', no: 14 },
  { body: '#f6f6f2', second: '#111111', pattern: 'stripes', trim: '#111111', number: '#111111', edge: '#f6f6f2', no: 10 },
  { body: '#d0112b', second: '#111111', pattern: 'stripes', trim: '#111111', number: '#f6f6f2', no: 3 },
  { body: '#0068a8', second: '#111111', pattern: 'stripes', trim: '#111111', number: '#f6f6f2', no: 10 },
  { body: '#f6f6f2', second: '#00843d', pattern: 'hoops', trim: '#00843d', number: '#00843d', edge: '#f6f6f2', no: 7 },
  { body: '#103f91', second: '#fcc30b', pattern: 'chest', trim: '#fcc30b', number: '#fcc30b', no: 10 },
  { body: '#f6f6f2', second: '#d0112b', pattern: 'band', trim: '#d0112b', number: '#111111', edge: '#f6f6f2', no: 14 },
  { body: '#0b1f4b', second: '#f6f6f2', third: '#d0112b', pattern: 'centre', trim: '#d0112b', number: '#f6f6f2', no: 10 },
  { body: '#f6f6f2', second: '#e1061b', pattern: 'checks', trim: '#0b1f6b', number: '#0b1f6b', edge: '#f6f6f2', no: 10 },
  { body: '#db0007', second: '#f6f6f2', pattern: 'sleeves', trim: '#f6f6f2', number: '#f6f6f2', no: 14 },
  { body: '#fedd00', second: '#fedd00', pattern: 'plain', trim: '#009c3b', number: '#009c3b', edge: '#002776', no: 10 },
  { body: '#f36c21', second: '#f36c21', pattern: 'plain', trim: '#111111', number: '#111111', no: 14 },
  { body: '#fde100', second: '#fde100', pattern: 'plain', trim: '#111111', number: '#111111', no: 9 },
  { body: '#f6f6f2', second: '#f6f6f2', pattern: 'plain', trim: '#c9a04a', number: '#1d1d3a', edge: '#c9a04a', no: 7 },
  { body: '#c8102e', second: '#c8102e', pattern: 'plain', trim: '#f6f6f2', number: '#f6f6f2', no: 8 },
  { body: '#6cabdd', second: '#6cabdd', pattern: 'plain', trim: '#f6f6f2', number: '#f6f6f2', edge: '#1c2c5b', no: 17 },
  { body: '#1f5fbf', second: '#1f5fbf', pattern: 'plain', trim: '#f6f6f2', number: '#f6f6f2', no: 10 },
  { body: '#f6f6f2', second: '#f6f6f2', pattern: 'plain', trim: '#111111', number: '#111111', no: 13 },
  { body: '#006847', second: '#006847', pattern: 'plain', trim: '#ce1126', number: '#f6f6f2', no: 4 },
  { body: '#f6f6f2', second: '#cb3524', pattern: 'thin', trim: '#272e61', number: '#272e61', edge: '#f6f6f2', no: 9 },
  { body: '#f6f6f2', second: '#1d5ba4', pattern: 'hoops', trim: '#1d5ba4', number: '#d0112b', edge: '#f6f6f2', no: 10 },
  { body: '#f6f6f2', second: '#009ee0', pattern: 'halves', trim: '#111111', number: '#d0112b', edge: '#f6f6f2', no: 9 },
  { body: '#8a1538', second: '#8a1538', pattern: 'plain', trim: '#00843d', number: '#e6c35c', no: 7 },
  { body: '#21304f', second: '#21304f', pattern: 'plain', trim: '#d0112b', number: '#f6f6f2', no: 10 },
  { body: '#dc052d', second: '#dc052d', pattern: 'plain', trim: '#f6f6f2', number: '#f6f6f2', no: 9 },
  { body: '#f6f6f2', second: '#e30613', pattern: 'chest', trim: '#e30613', number: '#e30613', edge: '#f6f6f2', no: 5 },
];

const PX = 240;
const CW = Math.round(SHIRT_FRAME.width * PX);
const CH = Math.round(SHIRT_FRAME.height * PX);
const CX = CW / 2;
const CY = CH * 0.47;
const U = CW * 0.36;

type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];

const at = ([x, y]: Pt): Pt => [CX + x * U, CY + y * U];

/** The shirt seen from the back, in units where the sleeves reach about ±1. */
function outline(ctx: Ctx) {
  const m = (p: Pt) => ctx.moveTo(...at(p));
  const l = (p: Pt) => ctx.lineTo(...at(p));
  const q = (c: Pt, p: Pt) => ctx.quadraticCurveTo(...at(c), ...at(p));
  ctx.beginPath();
  m([-0.24, -0.8]);
  q([0, -0.73], [0.24, -0.8]);
  l([0.62, -0.7]);
  q([0.82, -0.62], [0.99, -0.25]);
  l([0.78, -0.09]);
  l([0.6, -0.27]);
  q([0.55, 0.3], [0.59, 0.86]);
  q([0, 0.95], [-0.59, 0.86]);
  q([-0.55, 0.3], [-0.6, -0.27]);
  l([-0.78, -0.09]);
  l([-0.99, -0.25]);
  q([-0.82, -0.62], [-0.62, -0.7]);
  ctx.closePath();
}

function sleeve(ctx: Ctx, side: 1 | -1) {
  const p = (x: number, y: number) => at([x * side, y]);
  ctx.beginPath();
  ctx.moveTo(...p(0.56, -0.715));
  ctx.lineTo(...p(0.62, -0.7));
  ctx.quadraticCurveTo(...p(0.82, -0.62), ...p(0.99, -0.25));
  ctx.lineTo(...p(0.78, -0.09));
  ctx.lineTo(...p(0.6, -0.27));
  ctx.quadraticCurveTo(...p(0.54, -0.5), ...p(0.56, -0.715));
  ctx.closePath();
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const [left, topY] = at([x, y]);
  ctx.fillRect(left, topY, w * U, h * U);
}

function pattern(ctx: Ctx, kit: Kit) {
  ctx.fillStyle = kit.second;
  switch (kit.pattern) {
    case 'stripes':
    case 'thin': {
      const w = kit.pattern === 'thin' ? 0.12 : 0.2;
      for (let x = -w / 2 - w * 2 * 6; x < 1.2; x += w * 2) rect(ctx, x + w, -1, w, 2.1);
      break;
    }
    case 'hoops':
      for (let y = -0.86; y < 1; y += 0.36) rect(ctx, -1.2, y, 2.4, 0.18);
      break;
    case 'halves':
      rect(ctx, 0, -1, 1.2, 2.1);
      break;
    case 'band':
      rect(ctx, -0.24, -1, 0.48, 2.1);
      break;
    case 'centre':
      rect(ctx, -0.2, -1, 0.4, 2.1);
      ctx.fillStyle = kit.third ?? kit.second;
      rect(ctx, -0.13, -1, 0.26, 2.1);
      break;
    case 'chest':
      rect(ctx, -1.2, -0.34, 2.4, 0.3);
      break;
    case 'checks':
      for (let i = -6; i < 6; i++) for (let j = -5; j < 6; j++) if ((i + j) % 2 === 0) rect(ctx, i * 0.19, j * 0.19, 0.19, 0.19);
      break;
    case 'sash': {
      const from: Pt = [-0.55, -0.85];
      const to: Pt = [0.66, 0.95];
      const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const n: Pt = [(-(to[1] - from[1]) / len) * 0.15, ((to[0] - from[0]) / len) * 0.15];
      ctx.beginPath();
      ctx.moveTo(...at([from[0] + n[0], from[1] + n[1]]));
      ctx.lineTo(...at([to[0] + n[0], to[1] + n[1]]));
      ctx.lineTo(...at([to[0] - n[0], to[1] - n[1]]));
      ctx.lineTo(...at([from[0] - n[0], from[1] - n[1]]));
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'sleeves':
      sleeve(ctx, 1);
      ctx.fill();
      sleeve(ctx, -1);
      ctx.fill();
      break;
    case 'plain':
      break;
  }
}

/** Soft light and shade over the cloth, so it reads as a shirt and not a flat cut-out. */
function shade(ctx: Ctx) {
  const across = ctx.createLinearGradient(CX - U, 0, CX + U, 0);
  across.addColorStop(0, 'rgba(0,0,0,0.38)');
  across.addColorStop(0.22, 'rgba(0,0,0,0.12)');
  across.addColorStop(0.45, 'rgba(255,255,255,0.07)');
  across.addColorStop(0.6, 'rgba(0,0,0,0)');
  across.addColorStop(0.8, 'rgba(0,0,0,0.14)');
  across.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, CW, CH);
  const down = ctx.createLinearGradient(0, CY - U, 0, CY + U);
  down.addColorStop(0, 'rgba(255,255,255,0.16)');
  down.addColorStop(0.3, 'rgba(255,255,255,0)');
  down.addColorStop(0.75, 'rgba(0,0,0,0.05)');
  down.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = down;
  ctx.fillRect(0, 0, CW, CH);
  // Folds where the shirt hangs from the hanger.
  for (const [x, y, r, angle, alpha] of [
    [-0.3, 0.45, 0.5, 0.35, 0.16],
    [0.34, 0.5, 0.45, -0.3, 0.14],
    [0.05, 0.75, 0.4, 0, 0.1],
  ] as const) {
    ctx.save();
    ctx.translate(...at([x, y]));
    ctx.rotate(angle);
    ctx.scale(0.22, 1);
    const fold = ctx.createRadialGradient(0, 0, 0, 0, 0, r * U);
    fold.addColorStop(0, `rgba(0,0,0,${alpha})`);
    fold.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fold;
    ctx.fillRect(-r * U, -r * U, r * U * 2, r * U * 2);
    ctx.restore();
  }
  // Mesh weave.
  ctx.fillStyle = 'rgba(0,0,0,0.07)';
  for (let y = 0; y < CH; y += 3) for (let x = (y / 3) % 2 ? 1.5 : 0; x < CW; x += 3) ctx.fillRect(x, y, 1, 1);
}

function framed(kit: Kit): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = CW;
  el.height = CH;
  const ctx = el.getContext('2d') as Ctx;
  // Gilt frame.
  const gilt = ctx.createLinearGradient(0, 0, CW, CH);
  gilt.addColorStop(0, '#f5dc8a');
  gilt.addColorStop(0.3, '#b8862f');
  gilt.addColorStop(0.55, '#ecc867');
  gilt.addColorStop(1, '#7d5a1c');
  ctx.fillStyle = gilt;
  ctx.fillRect(0, 0, CW, CH);
  const b = 20;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(b - 3, b - 3, CW - 2 * b + 6, CH - 2 * b + 6);
  const mat = ctx.createLinearGradient(0, b, 0, CH - b);
  mat.addColorStop(0, '#13246b');
  mat.addColorStop(1, '#060d2b');
  ctx.fillStyle = mat;
  ctx.fillRect(b, b, CW - 2 * b, CH - 2 * b);
  // The shirt, with its shadow on the mount.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  outline(ctx);
  ctx.fillStyle = kit.body;
  ctx.fill();
  ctx.restore();
  ctx.save();
  outline(ctx);
  ctx.clip();
  pattern(ctx, kit);
  // Collar and cuffs.
  ctx.strokeStyle = kit.trim;
  ctx.lineCap = 'butt';
  ctx.lineWidth = 0.09 * U;
  ctx.beginPath();
  ctx.moveTo(...at([-0.25, -0.79]));
  ctx.quadraticCurveTo(...at([0, -0.72]), ...at([0.25, -0.79]));
  ctx.stroke();
  for (const side of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(...at([0.97 * side, -0.24]));
    ctx.lineTo(...at([0.77 * side, -0.08]));
    ctx.stroke();
  }
  // Seams.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.5;
  for (const side of [1, -1] as const) {
    ctx.beginPath();
    ctx.moveTo(...at([0.56 * side, -0.715]));
    ctx.quadraticCurveTo(...at([0.54 * side, -0.5]), ...at([0.6 * side, -0.27]));
    ctx.stroke();
  }
  ctx.font = `900 ${Math.round(0.7 * U)}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const [nx, ny] = at([0, 0.12]);
  if (kit.edge) {
    ctx.strokeStyle = kit.edge;
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.strokeText(String(kit.no), nx, ny);
  }
  ctx.fillStyle = kit.number;
  ctx.fillText(String(kit.no), nx, ny);
  shade(ctx);
  ctx.restore();
  // Brass plaque.
  const [px, py] = [CX - 0.36 * U, CH - b - 0.24 * U];
  const brass = ctx.createLinearGradient(0, py, 0, py + 0.14 * U);
  brass.addColorStop(0, '#f0d48a');
  brass.addColorStop(1, '#9c7428');
  ctx.fillStyle = brass;
  ctx.fillRect(px, py, 0.72 * U, 0.14 * U);
  ctx.fillStyle = 'rgba(60,40,10,0.55)';
  ctx.fillRect(px + 0.1 * U, py + 0.04 * U, 0.52 * U, 2);
  ctx.fillRect(px + 0.18 * U, py + 0.09 * U, 0.36 * U, 2);
  // The picture lamp's pool of light, and the glass.
  const lamp = ctx.createRadialGradient(CX, b, 0, CX, b, CH * 0.75);
  lamp.addColorStop(0, 'rgba(255,236,190,0.22)');
  lamp.addColorStop(1, 'rgba(255,236,190,0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(b, b, CW - 2 * b, CH - 2 * b);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.beginPath();
  ctx.moveTo(b + CW * 0.1, b);
  ctx.lineTo(b + CW * 0.32, b);
  ctx.lineTo(b + CW * 0.02, CH - b);
  ctx.lineTo(b, CH - b);
  ctx.lineTo(b, CH * 0.55);
  ctx.closePath();
  ctx.fill();
  return el;
}

function shirtTextures(): THREE.CanvasTexture[] {
  return KITS.map((kit) => {
    const texture = new THREE.CanvasTexture(framed(kit));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  });
}

/** The frames a camera actually sees (beside the board, or the middle of the row over it): these are the ones that change. */
const SHOWCASE = GALLERY_FRAMES.map(([x, y], index) => ((y < 6 && Math.abs(x) < 9.5) || Math.abs(x) < 3 ? index : -1)).filter((index) => index >= 0);
const FLIP_SECONDS = 0.8;

function shuffled(count: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** Framed shirts. Every few seconds one turns round on its hook and comes back as a different shirt. */
export function ShirtFrames({ level, stillWithin = 0 }: { level?: RefObject<number>; /** Frames this near the middle stay put: something hangs in front of them, and a turning frame would come through it. */ stillWithin?: number }) {
  const textures = useMemo(() => shirtTextures(), []);
  useEffect(() => () => { for (const texture of textures) texture.dispose(); }, [textures]);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const faces = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const [initial] = useState(() => {
    const order = shuffled(KITS.length);
    return GALLERY_FRAMES.map((_, i) => order[i % order.length]);
  });
  const live = useRef({
    showing: [...initial],
    flip: null as null | { frame: number; kit: number; start: number; swapped: boolean },
    next: 2.5,
  });
  const dim = useMemo(() => new THREE.Color('#9a9a9a'), []);
  const white = useMemo(() => new THREE.Color('#ffffff'), []);
  useFrame(({ clock }) => {
    const state = live.current;
    const now = clock.elapsedTime;
    const k = level ? level.current : 1;
    for (const face of faces.current) face?.color.lerpColors(dim, white, k);
    if (!state.flip && now >= state.next) {
      const turning = SHOWCASE.filter((index) => Math.abs(GALLERY_FRAMES[index][0]) >= stillWithin);
      const frame = turning[Math.floor(Math.random() * turning.length)];
      const free = KITS.map((_, i) => i).filter((i) => !state.showing.includes(i));
      const kit = free[Math.floor(Math.random() * free.length)] ?? (state.showing[frame] + 1) % KITS.length;
      state.flip = { frame, kit, start: now, swapped: false };
    }
    const flip = state.flip;
    if (!flip) return;
    const group = groups.current[flip.frame];
    const p = Math.min((now - flip.start) / FLIP_SECONDS, 1);
    if (p >= 0.5 && !flip.swapped) {
      flip.swapped = true;
      state.showing[flip.frame] = flip.kit;
      const face = faces.current[flip.frame];
      if (face) {
        face.map = textures[flip.kit];
        face.needsUpdate = true;
      }
    }
    const half = p < 0.5 ? p * 2 : (1 - p) * 2;
    if (group) group.rotation.y = (p < 0.5 ? 1 : -1) * (Math.PI / 2) * half * half;
    if (p >= 1) {
      if (group) group.rotation.y = 0;
      state.flip = null;
      state.next = now + 3 + Math.random() * 3;
    }
  });
  return (
    <>
      {GALLERY_FRAMES.map(([x, y], index) => (
        <group key={index} position={[x, y, -4.36]} ref={(el) => void (groups.current[index] = el)}>
          <mesh position={[0, 0, -0.035]}>
            <boxGeometry args={[SHIRT_FRAME.width, SHIRT_FRAME.height, 0.06]} />
            <meshBasicMaterial color="#5a3f14" />
          </mesh>
          <mesh>
            <planeGeometry args={[SHIRT_FRAME.width, SHIRT_FRAME.height]} />
            <meshBasicMaterial ref={(el) => void (faces.current[index] = el)} map={textures[initial[index]]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Trophy shapes, all made of turned profiles (base at y = 0, about one unit tall) and ring handles. */
type Shape = { metal: THREE.BufferGeometry; extra?: THREE.BufferGeometry; height: number; width: number };

function lathe(points: [number, number][]): THREE.BufferGeometry {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    40,
  );
}

function handle(radius: number, tube: number, x: number, y: number, arc: number, tilt = 0): THREE.BufferGeometry {
  const g = new THREE.TorusGeometry(radius, tube, 10, 28, arc);
  g.rotateZ(x > 0 ? -arc / 2 + tilt : Math.PI - arc / 2 - tilt);
  g.translate(x, y, 0);
  return g;
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));
  for (const part of parts) part.dispose();
  return merged;
}

function shapes(): { silver: Shape[]; gold: Shape[] } {
  // The big-eared cup.
  const ears = merge([
    lathe([[0, 0], [0.24, 0], [0.24, 0.09], [0.15, 0.11], [0.11, 0.14], [0.055, 0.32], [0.05, 0.44], [0.09, 0.48], [0.2, 0.58], [0.27, 0.73], [0.29, 0.88], [0.27, 0.9], [0, 0.9]]),
    handle(0.21, 0.022, 0.36, 0.68, Math.PI * 1.25, 0.25),
    handle(0.21, 0.022, -0.36, 0.68, Math.PI * 1.25, 0.25),
  ]);
  // A lidded cup with small handles.
  const lidded = merge([
    lathe([[0, 0], [0.19, 0], [0.19, 0.07], [0.11, 0.09], [0.05, 0.2], [0.05, 0.3], [0.15, 0.36], [0.2, 0.5], [0.2, 0.62], [0.16, 0.66], [0.18, 0.68], [0.12, 0.75], [0.04, 0.82], [0.06, 0.87], [0.03, 0.92], [0, 0.93]]),
    handle(0.09, 0.016, 0.24, 0.53, Math.PI * 1.2),
    handle(0.09, 0.016, -0.24, 0.53, Math.PI * 1.2),
  ]);
  // A tall slender cup.
  const tall = merge([
    lathe([[0, 0], [0.15, 0], [0.15, 0.07], [0.07, 0.1], [0.04, 0.32], [0.09, 0.48], [0.13, 0.72], [0.15, 1.0], [0.17, 1.03], [0, 1.03]]),
    handle(0.14, 0.014, 0.2, 0.68, Math.PI * 0.9, -0.2),
    handle(0.14, 0.014, -0.2, 0.68, Math.PI * 0.9, -0.2),
  ]);
  // A small cup on a wooden plinth.
  const small = lathe([[0, 0], [0.13, 0], [0.13, 0.06], [0.06, 0.09], [0.035, 0.22], [0.12, 0.3], [0.17, 0.45], [0.18, 0.55], [0, 0.55]]);
  const smallBase = new THREE.BoxGeometry(0.3, 0.12, 0.3).translate(0, 0.06, 0);
  // A plate on a stand.
  const plate = new THREE.CylinderGeometry(0.33, 0.33, 0.03, 48).rotateX(Math.PI / 2).translate(0, 0.44, 0);
  const plateRing = new THREE.TorusGeometry(0.2, 0.014, 8, 48).translate(0, 0.44, 0.02);
  const stand = new THREE.BoxGeometry(0.34, 0.1, 0.16).translate(0, 0.05, 0);
  // The globe trophy, with two dark green bands at its foot.
  const globe = merge([
    lathe([[0, 0], [0.17, 0], [0.17, 0.05], [0.15, 0.06], [0.15, 0.2], [0.13, 0.22], [0.1, 0.35], [0.07, 0.5], [0.08, 0.6], [0.12, 0.66], [0.15, 0.72], [0, 0.72]]),
    new THREE.SphereGeometry(0.15, 32, 20).translate(0, 0.82, 0),
  ]);
  const bands = merge([new THREE.TorusGeometry(0.155, 0.028, 10, 40).rotateX(Math.PI / 2).translate(0, 0.095, 0), new THREE.TorusGeometry(0.155, 0.028, 10, 40).rotateX(Math.PI / 2).translate(0, 0.165, 0)]);
  // The golden ball on a black foot.
  const ball = new THREE.SphereGeometry(0.17, 32, 20).translate(0, 0.36, 0);
  const foot = lathe([[0, 0], [0.15, 0], [0.15, 0.1], [0.08, 0.13], [0.06, 0.21], [0, 0.21]]);
  return {
    silver: [
      { metal: ears, height: 0.9, width: 1.0 },
      { metal: lidded, height: 0.93, width: 0.7 },
      { metal: tall, height: 1.03, width: 0.7 },
      { metal: small, extra: smallBase, height: 0.55, width: 0.4 },
      { metal: merge([plate, stand]), extra: plateRing, height: 0.77, width: 0.7 },
    ],
    gold: [
      { metal: globe, extra: bands, height: 0.97, width: 0.4 },
      { metal: ball, extra: foot, height: 0.53, width: 0.4 },
    ],
  };
}

type Placed = { metal: 'silver' | 'gold'; shape: number; x: number; y: number; scale: number; turn: number };

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return s / 0x100000000;
  };
}

/** Where every trophy stands: three to a shelf, the big ones in the middle, nothing behind the board. */
function layout(): Placed[] {
  const next = seeded(11);
  const { width, shelves, top } = TROPHY_CASES;
  const placed: Placed[] = [];
  for (let cx = -width * 3; cx <= width * 3; cx += width) {
    for (const shelf of shelves) {
      for (const slot of [-1, 0, 1]) {
        const gold = next() < 0.28;
        const shape = gold ? Math.floor(next() * 2) : slot === 0 ? Math.floor(next() * 3) : 1 + Math.floor(next() * 4);
        const height = gold ? [0.97, 0.53][shape] : [0.9, 0.93, 1.03, 0.55, 0.77][shape];
        const scale = slot === 0 ? 1.05 : 0.82;
        const x = cx + slot * 1.0;
        const y = shelf + 0.02;
        if (y + height * scale > top - 0.1) continue;
        // Keep clear of the board on either screen shape.
        if (Math.abs(x) < 3.75 && y < 7.7 && y + height * scale > 3.15) continue;
        placed.push({ metal: gold ? 'gold' : 'silver', shape, x, y, scale, turn: (next() - 0.5) * 0.5 });
      }
    }
  }
  return placed;
}

function Instances({ geometry, material, items }: { geometry: THREE.BufferGeometry; material: THREE.Material; items: Placed[] }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const target = mesh.current;
    if (!target) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    items.forEach((item, i) => {
      q.setFromEuler(e.set(0, item.turn, 0));
      m.compose(new THREE.Vector3(item.x, item.y, -4.05), q, new THREE.Vector3(item.scale, item.scale, item.scale));
      target.setMatrixAt(i, m);
    });
    target.instanceMatrix.needsUpdate = true;
    target.computeBoundingSphere();
  }, [items]);
  if (items.length === 0) return null;
  return <instancedMesh ref={mesh} args={[geometry, material, items.length]} />;
}

/** The trophy room's silverware, lit by its own reflections (so it shines even with the house lights down). */
export function TrophyCases() {
  const gl = useThree((three) => three.gl);
  const built = useMemo(() => {
    const materials = {
      silver: new THREE.MeshStandardMaterial({ color: '#dfe4ee', metalness: 1, roughness: 0.2, envMapIntensity: 1.25 }),
      gold: new THREE.MeshStandardMaterial({ color: '#f0be4d', metalness: 1, roughness: 0.26, envMapIntensity: 1.3 }),
      green: new THREE.MeshStandardMaterial({ color: '#0d5c3c', metalness: 0.3, roughness: 0.3 }),
      dark: new THREE.MeshStandardMaterial({ color: '#17171f', metalness: 0.4, roughness: 0.35 }),
      wood: new THREE.MeshStandardMaterial({ color: '#4a2a17', metalness: 0.1, roughness: 0.5 }),
    };
    const { width, shelves, top } = TROPHY_CASES;
    const glass = merge(
      Array.from({ length: 7 }, (_, i) => (i - 3) * width).flatMap((cx) =>
        shelves.filter((shelf) => shelf + 0.2 < top).map((shelf) => new THREE.BoxGeometry(width - 0.2, 0.03, 0.75).translate(cx, shelf, -4.06)),
      ),
    );
    const shelf = new THREE.MeshStandardMaterial({ color: '#9fb4ff', metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.35 });
    return { materials, shapes: shapes(), placed: layout(), glass, shelf };
  }, []);
  // The reflections are rendered on the GPU, so they are made and released together, in one effect.
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const scene = new RoomEnvironment();
    const target = pmrem.fromScene(scene, 0.04);
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        (object.material as THREE.Material).dispose();
      }
    });
    pmrem.dispose();
    const lit = [...Object.values(built.materials), built.shelf];
    for (const material of lit) {
      material.envMap = target.texture;
      material.needsUpdate = true;
    }
    return () => {
      for (const material of lit) {
        material.envMap = null;
        material.needsUpdate = true;
      }
      target.dispose();
    };
  }, [gl, built]);
  useEffect(
    () => () => {
      for (const material of Object.values(built.materials)) material.dispose();
      built.glass.dispose();
      built.shelf.dispose();
      for (const shape of [...built.shapes.silver, ...built.shapes.gold]) {
        shape.metal.dispose();
        shape.extra?.dispose();
      }
    },
    [built],
  );
  const { materials, placed } = built;
  const extraMaterial = (metal: 'silver' | 'gold', shape: number) =>
    metal === 'gold' ? (shape === 0 ? materials.green : materials.dark) : shape === 3 ? materials.wood : materials.gold;
  return (
    <>
      <mesh geometry={built.glass} material={built.shelf} />
      {(['silver', 'gold'] as const).flatMap((metal) =>
        built.shapes[metal].map((shape, index) => {
          const items = placed.filter((item) => item.metal === metal && item.shape === index);
          return (
            <group key={`${metal}-${index}`}>
              <Instances geometry={shape.metal} material={materials[metal]} items={items} />
              {shape.extra && <Instances geometry={shape.extra} material={extraMaterial(metal, index)} items={items} />}
            </group>
          );
        }),
      )}
    </>
  );
}
