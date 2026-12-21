"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** Where and how fast the die left the hand, in stage units (the stage is the board's middle, HALF × 2 wide). */
export interface DiceThrow { x: number; z: number; vx: number; vz: number; at: number }

const HALF = 2;
const SIZE = 0.8;
const DT = 1 / 120;
const GRAVITY = 30;
const HELD_Y = 1.1;
/** The tumble ends by then; the rest of the engine's dice time the die lies still, showing the number. */
const MAX_FLIGHT_S = 1.3;
const SETTLE_S = 0.22;

// BoxGeometry's material groups, in order: +x, −x, +y, −y, +z, −z.
const AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1)];
const UP = new THREE.Vector3(0, 1, 0);
const CORNERS = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => new THREE.Vector3(x, y, z).multiplyScalar(SIZE / 2))));
const PIPS: Record<number, Array<[number, number]>> = {
  1: [[0.5, 0.5]], 2: [[0.27, 0.27], [0.73, 0.73]], 3: [[0.27, 0.27], [0.5, 0.5], [0.73, 0.73]],
  4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]], 5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
  6: [[0.27, 0.25], [0.73, 0.25], [0.27, 0.5], [0.73, 0.5], [0.27, 0.75], [0.73, 0.75]],
};

const brand = (name: string, fallback: string) => {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? `hsl(${v})` : fallback;
};

const textures = new Map<number, THREE.CanvasTexture>();
function faceTexture(n: number): THREE.CanvasTexture {
  const hit = textures.get(n);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "white";
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = n === 1 ? brand("--brand-red", "red") : brand("--surface-page", "black");
  for (const [x, y] of PIPS[n]) {
    g.beginPath();
    g.arc(x * 256, y * 256, n === 1 ? 34 : 24, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  textures.set(n, t);
  return t;
}

/** Numbers per face so that `value` is on face `top` and opposite faces add up to 7, like a real die. */
function faceValues(value: number, top: number): number[] {
  const out = new Array<number>(6);
  out[top] = value;
  out[top ^ 1] = 7 - value;
  const rest = [1, 2, 3, 4, 5, 6].filter((n) => n !== value && n !== 7 - value);
  const pairs = [rest[0], rest.find((n) => n !== rest[0] && n !== 7 - rest[0])!];
  const free = [0, 2, 4].filter((i) => i !== (top & ~1));
  free.forEach((i, k) => { out[i] = pairs[k]; out[i + 1] = 7 - pairs[k]; });
  return out;
}

const materialsFor = (values: number[]) => values.map((n) => new THREE.MeshStandardMaterial({ map: faceTexture(n), roughness: 0.35, metalness: 0 }));

interface Frame { p: THREE.Vector3; q: THREE.Quaternion }

/** Gravity, bounces off the pitch and the stage's edges, rolling friction; then the die settles flat. Returns the frames and the face on top. */
function simulate(from: { x: number; y: number; z: number; vx: number; vz: number }, q0: THREE.Quaternion, random: () => number): { frames: Frame[]; top: number } {
  const p = new THREE.Vector3(from.x, from.y, from.z);
  const v = new THREE.Vector3(from.vx, 3 + random() * 2, from.vz);
  const q = q0.clone();
  const spin = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize().multiplyScalar(10 + random() * 8);
  const w = new THREE.Vector3().crossVectors(UP, v).multiplyScalar(1.6).add(spin);
  const frames: Frame[] = [];
  const dq = new THREE.Quaternion();
  const corner = new THREE.Vector3();
  const wall = HALF - SIZE * 0.62;
  let t = 0;
  for (; t < MAX_FLIGHT_S; t += DT) {
    v.y -= GRAVITY * DT;
    p.addScaledVector(v, DT);
    const speed = w.length();
    if (speed > 1e-6) q.premultiply(dq.setFromAxisAngle(corner.copy(w).divideScalar(speed), speed * DT));
    let low = Infinity;
    for (const c of CORNERS) low = Math.min(low, corner.copy(c).applyQuaternion(q).y);
    const ground = p.y + low <= 0.001;
    if (p.y + low < 0) {
      p.y -= p.y + low;
      if (v.y < -1.5) {
        v.y = -v.y * 0.3;
        w.multiplyScalar(0.7).add(new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(4));
      } else if (v.y < 0) v.y = 0;
    }
    if (ground) {
      v.x *= 0.975;
      v.z *= 0.975;
      // On the pitch the spin turns into rolling along the direction of travel.
      w.lerp(new THREE.Vector3().crossVectors(UP, v).divideScalar(SIZE / 2), 0.06).multiplyScalar(0.985);
    }
    for (const axis of ["x", "z"] as const) {
      if (Math.abs(p[axis]) > wall) {
        p[axis] = Math.sign(p[axis]) * wall;
        v[axis] = -v[axis] * 0.45;
        w.multiplyScalar(0.9);
      }
    }
    frames.push({ p: p.clone(), q: q.clone() });
    if (t > 0.65 && ground && v.length() < 0.6 && w.length() < 3) break;
  }
  let top = 0;
  let best = -Infinity;
  AXES.forEach((a, i) => { const d = corner.copy(a).applyQuaternion(q).dot(UP); if (d > best) { best = d; top = i; } });
  const flat = new THREE.Quaternion().setFromUnitVectors(corner.copy(AXES[top]).applyQuaternion(q), UP).multiply(q);
  const start = q.clone();
  const y0 = p.y;
  for (let s = DT; s <= SETTLE_S; s += DT) {
    const k = 1 - (1 - s / SETTLE_S) ** 3;
    p.x += v.x * DT * (1 - k);
    p.z += v.z * DT * (1 - k);
    frames.push({ p: new THREE.Vector3(p.x, y0 + (SIZE / 2 - y0) * k, p.z), q: start.clone().slerp(flat, k) });
  }
  frames.push({ p: new THREE.Vector3(p.x, SIZE / 2, p.z), q: flat });
  return { frames, top };
}

/** Flicked from where it lies, across the pitch. */
function flickFrom(p: THREE.Vector3, random: () => number): { x: number; y: number; z: number; vx: number; vz: number } {
  const aim = new THREE.Vector2(-p.x + (random() - 0.5), -p.z + (random() - 0.5)).normalize().multiplyScalar(7 + random() * 2.5);
  return { x: p.x, y: SIZE / 2, z: p.z, vx: aim.x, vz: aim.y };
}

/** A throw by someone else (or a tap): from a random side of the pitch towards its middle. */
function throwFromSide(random: () => number): { x: number; y: number; z: number; vx: number; vz: number } {
  const side = Math.floor(random() * 4);
  const along = (random() - 0.5) * HALF;
  const edge = HALF * 0.75;
  const [x, z] = side === 0 ? [-edge, along] : side === 1 ? [edge, along] : side === 2 ? [along, -edge] : [along, edge];
  const speed = 6 + random() * 3;
  const aim = new THREE.Vector2(-x + (random() - 0.5), -z + (random() - 0.5)).normalize().multiplyScalar(speed);
  return { x, y: HELD_Y, z, vx: aim.x, vz: aim.y };
}

interface DieProps {
  value: number;
  rollKey: number | null;
  canThrow: boolean;
  reduced: boolean;
  thrown: React.MutableRefObject<DiceThrow | null>;
  onThrow: () => void;
  /** The die slides here (stage units) and waits for its roller, whose roll then flicks it from there. */
  offer?: { x: number; z: number } | null;
}

function Die({ value, rollKey, canThrow, reduced, thrown, onThrow, offer = null }: DieProps) {
  const mesh = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new RoundedBoxGeometry(SIZE, SIZE, SIZE, 4, SIZE * 0.14), []);
  const [values, setValues] = useState(() => faceValues(value, 2));
  const materials = useMemo(() => materialsFor(values), [values]);
  const play = useRef<{ frames: Frame[]; t0: number } | null>(null);
  const drag = useRef<{ samples: Array<{ t: number; x: number; z: number }>; target: THREE.Vector3; startX: number; startZ: number } | null>(null);
  const holding = useRef<THREE.Vector3 | null>(null);
  const rest = useRef(new THREE.Vector3(0, SIZE / 2, 0));
  const seed = useRef(1);
  const random = () => { seed.current = (seed.current * 1664525 + 1013904223) >>> 0; return seed.current / 4294967296; };
  const lastKey = useRef(rollKey);

  // A new roll: replay the hand's throw if it is fresh, else a throw from a side; the number on top is the engine's.
  useEffect(() => {
    if (rollKey === null || rollKey === lastKey.current) return;
    lastKey.current = rollKey;
    seed.current = (rollKey * 2654435761) >>> 0;
    const m = mesh.current;
    const hand = thrown.current && Date.now() - thrown.current.at < 4000 ? thrown.current : null;
    thrown.current = null;
    holding.current = null;
    if (reduced || !m) {
      setValues(faceValues(value, 2));
      play.current = null;
      if (m) m.quaternion.identity();
      return;
    }
    const from = hand ? { x: hand.x, y: HELD_Y, z: hand.z, vx: hand.vx, vz: hand.vz } : offer ? flickFrom(m.position, random) : throwFromSide(random);
    const sim = simulate(from, m.quaternion, random);
    setValues(faceValues(value, sim.top));
    play.current = { frames: sim.frames, t0: performance.now() };
    // Every rollKey is a new throw; value and the refs are read at that moment only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey]);

  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    if (drag.current) {
      m.position.lerp(drag.current.target, 0.35);
      m.rotation.x += delta * 6;
      m.rotation.z += delta * 4;
      return;
    }
    if (holding.current) {
      m.position.lerp(holding.current, 0.3);
      m.rotation.y += delta * 8;
      return;
    }
    if (play.current) {
      const { frames, t0 } = play.current;
      const i = Math.min(frames.length - 1, Math.floor((performance.now() - t0) / 1000 / DT));
      m.position.copy(frames[i].p);
      m.quaternion.copy(frames[i].q);
      if (i === frames.length - 1) {
        rest.current.copy(frames[i].p);
        play.current = null;
      }
      return;
    }
    if (offer) {
      const k = Math.min(1, delta * 9);
      rest.current.x += (offer.x - rest.current.x) * k;
      rest.current.z += (offer.z - rest.current.z) * k;
    }
    const bob = canThrow ? Math.sin(performance.now() / 260) * 0.06 + 0.08 : 0;
    m.position.set(rest.current.x, SIZE / 2 + bob, rest.current.z);
  });

  const point = (e: ThreeEvent<PointerEvent>) => ({ x: THREE.MathUtils.clamp(e.point.x, -HALF * 0.8, HALF * 0.8), z: THREE.MathUtils.clamp(e.point.z, -HALF * 0.8, HALF * 0.8) });
  const down = (e: ThreeEvent<PointerEvent>) => {
    if (!canThrow || play.current || holding.current) return;
    e.stopPropagation();
    (e.target as unknown as Element).setPointerCapture?.(e.pointerId);
    const { x, z } = point(e);
    drag.current = { samples: [{ t: performance.now(), x, z }], target: new THREE.Vector3(x, HELD_Y, z), startX: x, startZ: z };
  };
  const move = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current;
    if (!d) return;
    const { x, z } = point(e);
    d.target.set(x, HELD_Y, z);
    d.samples.push({ t: performance.now(), x, z });
    if (d.samples.length > 12) d.samples.shift();
  };
  const up = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const now = performance.now();
    const recent = d.samples.filter((s) => now - s.t < 90);
    const a = recent[0] ?? d.samples[0];
    const b = d.samples[d.samples.length - 1];
    const span = Math.max(16, b.t - a.t) / 1000;
    let vx = (b.x - a.x) / span;
    let vz = (b.z - a.z) / span;
    const moved = Math.hypot(b.x - d.startX, b.z - d.startZ);
    const speed = Math.hypot(vx, vz);
    if (moved < 0.15 || speed < 1) {
      // A tap, or a drag let go without a flick: a gentle throw towards the middle.
      const aim = new THREE.Vector2(-b.x || 0.3, -b.z || -0.6).normalize().multiplyScalar(5);
      vx = aim.x;
      vz = aim.y;
    } else if (speed > 14) {
      vx *= 14 / speed;
      vz *= 14 / speed;
    }
    thrown.current = { x: b.x, z: b.z, vx, vz, at: Date.now() };
    holding.current = new THREE.Vector3(b.x, HELD_Y, b.z);
    onThrow();
  };

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={0} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <planeGeometry args={[HALF * 2.4, HALF * 2.4]} />
        <shadowMaterial transparent opacity={0.32} />
      </mesh>
      <mesh ref={mesh} geometry={geometry} material={materials} castShadow position={[0, SIZE / 2, 0]} onPointerDown={down} />
    </>
  );
}

/** Where the stage is seen from. */
export interface DiceView { position: readonly [number, number, number]; fov: number; lookZ: number }
const BOARD_VIEW: DiceView = { position: [0, 9, 3.6], fov: 28, lookZ: 0.15 };

/** The board's middle as a pitch for the die: drag it, let go, and it is thrown; others' rolls are thrown from a side. */
export default function DiceStage({ view = BOARD_VIEW, ...props }: Omit<DieProps, "thrown" | "reduced"> & { className?: string; view?: DiceView }) {
  const thrown = useRef<DiceThrow | null>(null);
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, []);
  return (
    <div className={props.className} style={{ touchAction: props.canThrow ? "none" : "auto", pointerEvents: props.canThrow ? "auto" : "none", cursor: props.canThrow ? "grab" : undefined }}>
      <Canvas dpr={[1, 2]} shadows="percentage" camera={{ position: [view.position[0], view.position[1], view.position[2]], fov: view.fov }} gl={{ alpha: true, antialias: true }} onCreated={({ camera }) => camera.lookAt(0, 0, view.lookZ)}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[2.5, 8, 3]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} />
        <Die {...props} thrown={thrown} reduced={reduced} />
      </Canvas>
    </div>
  );
}
