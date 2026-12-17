/**
 * The sets' shared effects: confetti and sparks, shock rings, soft glows. Each is one mesh with a fixed pool, stepped
 * by the scene that owns it; nothing is allocated while a game plays.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { stageBurst } from '../stageExtras';

export const FX = { gold: '#FFE500', green: '#58CC02', blue: '#1CB0F6', red: '#FF4B4B', white: '#FFFFFF' } as const;
export const PARTY = [FX.gold, FX.blue, FX.red, FX.green, FX.white] as const;

export interface BurstOptions {
  count?: number;
  speed?: number;
  /** Extra push upwards. */
  up?: number;
  life?: number;
  size?: number;
  gravity?: number;
  colors?: readonly string[];
}

/** Paper and sparks: an instanced quad per piece. */
export class Confetti {
  readonly mesh: THREE.InstancedMesh;
  private readonly p: Float32Array;
  private readonly v: Float32Array;
  private readonly life: Float32Array;
  private readonly born: Float32Array;
  private readonly size: Float32Array;
  private readonly g: Float32Array;
  private next = 0;
  private until = 0;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly at = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly c = new THREE.Color();

  constructor(private readonly max = 220) {
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1.5), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), max);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.p = new Float32Array(max * 3);
    this.v = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.born = new Float32Array(max).fill(-100);
    this.size = new Float32Array(max);
    this.g = new Float32Array(max);
    for (let i = 0; i < max; i += 1) this.mesh.setColorAt(i, this.c.set('#ffffff'));
  }

  fire(now: number, x: number, y: number, z: number, o: BurstOptions = {}) {
    const { count = 60, speed = 6, up = 3, life = 1.8, size = 0.16, gravity = 7, colors = PARTY } = o;
    for (let n = 0; n < Math.min(count, this.max); n += 1) {
      const i = this.next;
      this.next = (this.next + 1) % this.max;
      const a = Math.random() * Math.PI * 2;
      const tilt = Math.acos(2 * Math.random() - 1);
      const k = speed * (0.35 + Math.random() * 0.65);
      this.p.set([x, y, z], i * 3);
      this.v.set([Math.sin(tilt) * Math.cos(a) * k, Math.cos(tilt) * k * 0.8 + up, Math.sin(tilt) * Math.sin(a) * k * 0.7 + k * 0.2], i * 3);
      this.life[i] = life * (0.6 + Math.random() * 0.4);
      this.born[i] = now;
      this.size[i] = size * (0.6 + Math.random() * 0.8);
      this.g[i] = gravity;
      this.mesh.setColorAt(i, this.c.set(colors[n % colors.length]));
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.until = Math.max(this.until, now + life);
    stageBurst(life + 0.1);
  }

  step(now: number) {
    const on = now < this.until;
    if (!on && !this.mesh.visible) return;
    this.mesh.visible = on;
    for (let i = 0; i < this.max; i += 1) {
      const t = now - this.born[i];
      if (t < 0 || t > this.life[i]) {
        this.m.makeScale(0, 0, 0);
      } else {
        const drag = 1 / (1 + t * 0.7);
        const j = i * 3;
        this.at.set(this.p[j] + this.v[j] * t * drag, Math.max(0.03, this.p[j + 1] + this.v[j + 1] * t * drag - 0.5 * this.g[i] * t * t * drag), this.p[j + 2] + this.v[j + 2] * t * drag);
        this.q.setFromEuler(this.e.set(t * (4 + (i % 5)), t * (3 + (i % 7)), i));
        const fade = Math.min(1, (this.life[i] - t) * 4);
        this.s.setScalar(this.size[i] * fade);
        this.m.compose(this.at, this.q, this.s);
      }
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}

/** Rings that open out from a hit: flat on the grass, or facing the camera. */
export class Rings {
  readonly group = new THREE.Group();
  private readonly geo = new THREE.RingGeometry(0.82, 1, 56);
  private readonly items: { mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; t0: number; life: number; size: number }[] = [];
  private next = 0;

  constructor(max = 8) {
    for (let i = 0; i < max; i += 1) {
      const mesh = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      mesh.visible = false;
      this.group.add(mesh);
      this.items.push({ mesh, t0: -100, life: 1, size: 1 });
    }
  }

  fire(now: number, x: number, y: number, z: number, color: string, size = 3, life = 0.7, flat = false) {
    const r = this.items[this.next];
    this.next = (this.next + 1) % this.items.length;
    r.mesh.position.set(x, y, z);
    r.mesh.rotation.set(flat ? -Math.PI / 2 : 0, 0, 0);
    r.mesh.material.color.set(color);
    r.t0 = now;
    r.life = life;
    r.size = size;
    stageBurst(life + 0.1);
  }

  step(now: number) {
    for (const r of this.items) {
      const k = (now - r.t0) / r.life;
      const on = k >= 0 && k < 1;
      r.mesh.visible = on;
      if (!on) continue;
      r.mesh.scale.setScalar(Math.max(0.01, r.size * (1 - (1 - k) ** 3)));
      r.mesh.material.opacity = (1 - k) ** 1.5;
    }
  }

  dispose() {
    this.geo.dispose();
    this.items.forEach((r) => r.mesh.material.dispose());
  }
}

/** A soft round glow (white, tinted by its material). */
export function glowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

/** A spotlight's beam: bright at the lamp, gone at the ground. */
export function beamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0.75)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 128);
    // Soft sides, and narrow at the lamp.
    const px = g.getImageData(0, 0, 64, 128);
    for (let y = 0; y < 128; y += 1) {
      const half = 7 + 25 * (y / 127);
      for (let x = 0; x < 64; x += 1) px.data[(y * 64 + x) * 4 + 3] *= Math.max(0, 1 - (Math.abs(x - 31.5) / half) ** 2);
    }
    g.putImageData(px, 0, 0);
  }
  return new THREE.CanvasTexture(canvas);
}

/** A slab with rounded corners, its middle on the origin. */
export function slab(w: number, h: number, depth: number, r: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 8 });
  return geo.translate(0, 0, -depth / 2);
}

/** A strip of LED dots, repeated round a band and scrolled to make them chase. */
export function ledTexture(dots = 48): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = dots * 16;
  canvas.height = 16;
  const g = canvas.getContext('2d');
  if (g) {
    for (let i = 0; i < dots; i += 1) {
      const lit = 0.25 + 0.75 * Math.pow(Math.max(0, Math.cos((i / dots) * Math.PI * 6)), 2);
      const grad = g.createRadialGradient(i * 16 + 8, 8, 0, i * 16 + 8, 8, 7);
      grad.addColorStop(0, `rgba(255,255,255,${lit})`);
      grad.addColorStop(0.6, `rgba(255,255,255,${lit * 0.55})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(i * 16, 0, 16, 16);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

/** Static parts that share a material as one geometry: one draw call instead of one per part (old phones feel each). */
export function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // Every part is a three.js primitive: indexed, with position, normal and uv.
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('mergeParts: parts do not share attributes');
  return merged;
}
