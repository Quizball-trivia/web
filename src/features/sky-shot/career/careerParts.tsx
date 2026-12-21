"use client";

/**
 * Building blocks for Career Shot's grounds: the crowd (the app's own cartoon fans, one instanced draw per stand),
 * stepped stands with roofs, pitches from a garden lawn to a striped final pitch, goals, floodlights and boards.
 * Every stand is drawn in its own frame: x runs away from the pitch, y up, z along the stand; a stand is placed by
 * turning that frame to face the pitch.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { buildFanAtlas, FAN_ATLAS, FAN_VARIANTS } from "@/features/stadium/fanAtlas";

export function seeded(initial: number) {
  let state = initial >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/* ── the crowd ── */

let atlasPromise: Promise<THREE.Texture> | null = null;
function loadAtlas() {
  atlasPromise ??= buildFanAtlas().then((canvas) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  });
  return atlasPromise;
}

/** The fan sheet, once it has been drawn (null until then). */
export function useFanAtlas() {
  const [atlas, setAtlas] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let live = true;
    void loadAtlas().then((texture) => { if (live) setAtlas(texture); });
    return () => { live = false; };
  }, []);
  return atlas;
}

const FAN_W = 0.84;
const FAN_H = (FAN_W * FAN_ATLAS.cellH) / FAN_ATLAS.cellW;
const fanGeometry = new THREE.PlaneGeometry(FAN_W, FAN_H).translate(0, FAN_H / 2 - 0.12, 0);

/** Shared time for every crowd's bounce. */
export const crowdClock = { value: 0 };

export interface Seat { x: number; y: number; z: number; yaw: number }

/** Fans on their seats, each one cell of the sheet; `hype` is how hard they bounce. */
export function Crowd({ seats, atlas, hype, seed }: { seats: readonly Seat[]; atlas: THREE.Texture; hype: number; seed: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ map: atlas, alphaTest: 0.5, side: THREE.DoubleSide });
    const uHype = { value: hype };
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = crowdClock;
      shader.uniforms.uHype = uHype;
      const { cols, rows } = FAN_ATLAS;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aCell;\nattribute float aPhase;\nuniform float uTime;\nuniform float uHype;")
        .replace("#include <uv_vertex>", `#include <uv_vertex>
          #ifdef USE_MAP
            vMapUv = vec2((mod(aCell, ${cols}.0) + uv.x) / ${cols}.0, 1.0 - (floor(aCell / ${cols}.0) + 1.0 - uv.y) / ${rows}.0);
          #endif`)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.y += uHype * max(0.0, sin(uTime * (5.0 + fract(aPhase) * 3.0) + aPhase)) * 0.16;");
    };
    return m;
  }, [atlas, hype]);
  useEffect(() => () => material.dispose(), [material]);
  const geometry = useMemo(() => {
    const g = fanGeometry.clone();
    const random = seeded(seed);
    g.setAttribute("aCell", new THREE.InstancedBufferAttribute(Float32Array.from(seats, () => Math.floor(random() * FAN_VARIANTS)), 1));
    g.setAttribute("aPhase", new THREE.InstancedBufferAttribute(Float32Array.from(seats, () => random() * 40), 1));
    return g;
  }, [seats, seed]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const one = new THREE.Vector3(1, 1, 1);
    seats.forEach((seat, i) => instanced.setMatrixAt(i, m.compose(new THREE.Vector3(seat.x, seat.y, seat.z), q.setFromAxisAngle(up, seat.yaw), one)));
    instanced.instanceMatrix.needsUpdate = true;
    instanced.computeBoundingSphere();
  }, [seats]);
  if (seats.length === 0) return null;
  return <instancedMesh ref={mesh} args={[geometry, material, seats.length]} />;
}

/* ── stands ── */

export interface StandSpec {
  /** Along the pitch side. */
  width: number;
  rows: number;
  /** Row depth and rise. */
  d?: number;
  rise?: number;
  /** Height of the front row above the grass, and of the stand's underside (a tier hung over another). */
  base?: number;
  under?: number;
  /** Starts this far back from the stand's front line (an upper tier). */
  back?: number;
  color: string;
  /** "none": no back wall (a grass bank, people standing on the ground). */
  wall?: string;
  /** Share of seats taken. */
  fill: number;
  roof?: { color: string; lights?: boolean };
  seed: number;
}

function terraceShape(rows: number, d: number, rise: number, base: number, under: number) {
  const shape = new THREE.Shape();
  shape.moveTo(0, under);
  shape.lineTo(0, base);
  for (let r = 0; r < rows; r += 1) {
    shape.lineTo((r + 1) * d, base + r * rise);
    shape.lineTo((r + 1) * d, base + (r + 1) * rise);
  }
  shape.lineTo(rows * d + 0.3, base + rows * rise);
  shape.lineTo(rows * d + 0.3, under);
  shape.lineTo(0, under);
  return shape;
}

export const standTop = (s: StandSpec) => (s.base ?? 0.4) + s.rows * (s.rise ?? 0.45);
export const standDepth = (s: StandSpec) => (s.back ?? 0) + s.rows * (s.d ?? 0.9) + 0.3;

/** One stand: stepped terrace, back wall, an optional roof on columns, and its fans. */
export function Stand({ spec, atlas, hype }: { spec: StandSpec; atlas: THREE.Texture | null; hype: number }) {
  const { width, rows, color, fill, roof, seed } = spec;
  const d = spec.d ?? 0.9;
  const rise = spec.rise ?? 0.45;
  const base = spec.base ?? 0.4;
  const under = spec.under ?? 0;
  const back = spec.back ?? 0;
  const top = base + rows * rise;
  const geometry = useMemo(() => new THREE.ExtrudeGeometry(terraceShape(rows, d, rise, base, under), { depth: width, bevelEnabled: false }).translate(0, 0, -width / 2), [rows, d, rise, base, under, width]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const seats = useMemo(() => {
    const random = seeded(seed);
    const out: Seat[] = [];
    const spacing = 0.78;
    const per = Math.floor((width - 0.6) / spacing);
    for (let r = 0; r < rows; r += 1) {
      for (let k = 0; k < per; k += 1) {
        if (random() > fill) continue;
        out.push({ x: back + r * d + d * 0.5 + (random() - 0.5) * 0.12, y: base + r * rise, z: -width / 2 + 0.3 + (k + 0.5) * spacing + (random() - 0.5) * 0.18, yaw: -Math.PI / 2 });
      }
    }
    return out;
  }, [seed, width, rows, fill, back, d, base, rise]);
  const roofY = top + 2.6;
  const columns = useMemo(() => {
    const n = Math.max(2, Math.round(width / 9) + 1);
    return Array.from({ length: n }, (_, i) => -width / 2 + 0.4 + (i * (width - 0.8)) / (n - 1));
  }, [width]);
  const roofDepth = rows * d + 2.2;
  return (
    <group>
      <group position={[back, 0, 0]}>
        <mesh geometry={geometry} receiveShadow>
          <meshStandardMaterial color={color} roughness={0.85} flatShading />
        </mesh>
      </group>
      {/* The back wall, a little above the last row. */}
      {spec.wall !== "none" && <mesh position={[back + rows * d + 0.45, (under + top + 0.9) / 2, 0]}>
        <boxGeometry args={[0.3, top + 0.9 - under, width]} />
        <meshStandardMaterial color={spec.wall ?? "#6b7280"} roughness={0.9} />
      </mesh>}
      {roof && (
        <group>
          <mesh position={[back + roofDepth / 2 - 1.6, roofY, 0]} rotation={[0, 0, -0.06]}>
            <boxGeometry args={[roofDepth, 0.22, width + 0.4]} />
            <meshStandardMaterial color={roof.color} roughness={0.6} metalness={0.2} />
          </mesh>
          {roof.lights && (
            <mesh position={[back - 1.6, roofY - 0.18, 0]}>
              <boxGeometry args={[0.2, 0.12, width]} />
              <meshBasicMaterial color="#f4f8ff" toneMapped={false} />
            </mesh>
          )}
          {columns.map((z) => (
            <mesh key={z} position={[back + rows * d + 0.6, (top + roofY) / 2 + 0.2, z]}>
              <cylinderGeometry args={[0.09, 0.09, roofY - top + 1.4, 6]} />
              <meshStandardMaterial color="#9aa1ad" metalness={0.4} roughness={0.5} />
            </mesh>
          ))}
        </group>
      )}
      {atlas && <Crowd seats={seats} atlas={atlas} hype={hype} seed={seed} />}
    </group>
  );
}

/** A stand facing the pitch from one side: `side` is where it sits (+x, -x, +z: near end, -z: far end). */
export function SideStand({ side, at, spec, atlas, hype }: { side: "+x" | "-x" | "+z" | "-z"; at: number; spec: StandSpec; atlas: THREE.Texture | null; hype: number }) {
  const yaw = side === "+x" ? 0 : side === "-x" ? Math.PI : side === "-z" ? Math.PI / 2 : -Math.PI / 2;
  const position: [number, number, number] = side === "+x" ? [at, 0, 0] : side === "-x" ? [-at, 0, 0] : side === "-z" ? [0, 0, -at] : [0, 0, at];
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <Stand spec={spec} atlas={atlas} hype={hype} />
    </group>
  );
}

/* ── pitch ── */

export type PitchStyle = "lawn" | "worn" | "stripes" | "final" | "street";

function pitchTexture(style: PitchStyle, hl: number, hw: number) {
  const H = 1024;
  const W = Math.round((H * hw) / hl);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const random = seeded(style.length * 977 + Math.round(hl));
  if (style === "street") {
    // A cage pitch on the estate: patched asphalt, faded paint, a chalked goal on the far wall.
    ctx.fillStyle = "#3d4048";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 1400; i += 1) {
      const g = 48 + Math.floor(random() * 40);
      ctx.fillStyle = `rgba(${g},${g},${g + 6},0.55)`;
      ctx.fillRect(random() * W, random() * H, 2 + random() * 3, 2 + random() * 3);
    }
    for (let i = 0; i < 14; i += 1) {
      ctx.fillStyle = random() > 0.5 ? "rgba(30,32,38,0.6)" : "rgba(84,88,96,0.45)";
      ctx.fillRect(random() * W, random() * H, 30 + random() * 90, 20 + random() * 60);
    }
    ctx.strokeStyle = "rgba(240,236,220,0.7)";
    ctx.lineWidth = 6;
    ctx.setLineDash([60, 14]);
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.beginPath();
    ctx.moveTo(20, H / 2);
    ctx.lineTo(W - 20, H / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W * 0.16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,214,64,0.75)";
    for (const y of [20, H - 20]) {
      ctx.beginPath();
      ctx.arc(W / 2, y, W * 0.22, y < H / 2 ? 0 : Math.PI, y < H / 2 ? Math.PI : Math.PI * 2);
      ctx.stroke();
    }
  } else if (style === "lawn") {
    ctx.fillStyle = "#5c9a3c";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i += 1) {
      ctx.fillStyle = random() > 0.5 ? "rgba(120,170,70,0.35)" : "rgba(60,110,40,0.3)";
      ctx.beginPath();
      ctx.ellipse(random() * W, random() * H, 12 + random() * 40, 8 + random() * 26, random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 18; i += 1) {
      ctx.fillStyle = "rgba(140,110,60,0.45)";
      ctx.beginPath();
      ctx.ellipse(random() * W, random() * H, 8 + random() * 22, 6 + random() * 14, random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const bands = 14;
    const [a, b] = style === "worn" ? ["#5f9440", "#679c47"] : style === "final" ? ["#2f9a46", "#39ab52"] : ["#33933f", "#3ca449"];
    for (let i = 0; i < bands; i += 1) {
      ctx.fillStyle = i % 2 ? a : b;
      ctx.fillRect(0, (i * H) / bands, W, H / bands + 1);
    }
    if (style === "worn") {
      // Bare earth where the work happens: both goalmouths and the centre circle.
      for (const [cx, cy, r] of [[W / 2, 40, 110], [W / 2, H - 40, 110], [W / 2, H / 2, 70]] as const) {
        for (let i = 0; i < 40; i += 1) {
          ctx.fillStyle = "rgba(128,96,58,0.35)";
          ctx.beginPath();
          ctx.ellipse(cx + (random() - 0.5) * r * 1.6, cy + (random() - 0.5) * r, 10 + random() * 30, 8 + random() * 22, random() * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    const m = 18;
    ctx.strokeStyle = style === "worn" ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.92)";
    ctx.lineWidth = style === "worn" ? 4 : 5;
    ctx.strokeRect(m, m, W - 2 * m, H - 2 * m);
    ctx.beginPath();
    ctx.moveTo(m, H / 2);
    ctx.lineTo(W - m, H / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W * 0.14, 0, Math.PI * 2);
    ctx.stroke();
    const boxW = W * 0.6;
    const boxH = H * 0.16;
    ctx.strokeRect((W - boxW) / 2, m, boxW, boxH);
    ctx.strokeRect((W - boxW) / 2, H - m - boxH, boxW, boxH);
    ctx.strokeRect((W - boxW * 0.45) / 2, m, boxW * 0.45, boxH * 0.4);
    ctx.strokeRect((W - boxW * 0.45) / 2, H - m - boxH * 0.4, boxW * 0.45, boxH * 0.4);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The playing surface, with a margin of plainer grass round it. */
export function Pitch({ hl, hw, style, margin = 2, surround = "#3c7a37" }: { hl: number; hw: number; style: PitchStyle; margin?: number; surround?: string }) {
  const texture = useMemo(() => pitchTexture(style, hl, hw), [style, hl, hw]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[2 * (hw + margin), 2 * (hl + margin)]} />
        <meshStandardMaterial color={surround} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[2 * hw, 2 * hl]} />
        <meshStandardMaterial map={texture} roughness={0.95} />
      </mesh>
    </group>
  );
}

/* ── goals ── */

let netTexture: THREE.Texture | null = null;
function getNet() {
  if (netTexture) return netTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  for (let i = 0; i <= 64; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(64, i); ctx.stroke();
  }
  netTexture = new THREE.CanvasTexture(canvas);
  netTexture.wrapS = netTexture.wrapT = THREE.RepeatWrapping;
  return netTexture;
}

/** A goal on the line at `z`, its mouth facing `facing` (+1: toward +z). */
export function Goal({ z, facing, w = 6.4, h = 2.2, depth = 1.6, color = "#f4f6fa", net = true, post = 0.07 }: { z: number; facing: 1 | -1; w?: number; h?: number; depth?: number; color?: string; net?: boolean; post?: number }) {
  const tex = useMemo(() => {
    if (!net) return null;
    const t = getNet().clone();
    t.repeat.set(w * 2.5, h * 2.5);
    t.needsUpdate = true;
    return t;
  }, [net, w, h]);
  useEffect(() => () => tex?.dispose(), [tex]);
  const back = -facing * depth;
  return (
    <group position={[0, 0, z]}>
      {[-w / 2, w / 2].map((x) => (
        <mesh key={x} position={[x, h / 2, 0]} castShadow>
          <cylinderGeometry args={[post, post, h, 10]} />
          <meshStandardMaterial color={color} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, h, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[post, post, w + post * 2, 10]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      {tex && (
        <group>
          <mesh position={[0, h * 0.5, back]}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial map={tex} transparent depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, h, back / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[w, depth]} />
            <meshBasicMaterial map={tex} transparent depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          {[-w / 2, w / 2].map((x) => (
            <mesh key={x} position={[x, h * 0.5, back / 2]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[depth, h]} />
              <meshBasicMaterial map={tex} transparent depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

/* ── light ── */

let glowTexture: THREE.Texture | null = null;
export function getGlow() {
  if (glowTexture) return glowTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.2, "rgba(255,250,230,0.75)");
  g.addColorStop(1, "rgba(255,240,200,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(canvas);
  return glowTexture;
}

/** How dark it is (0 day, 1 night): floodlight glows brighten with it. Written each frame by the scene. */
export const nightness = { value: 0 };

/** A floodlight glow that shows more as night falls. */
export function Glow({ position, size, color = "#fff6dc" }: { position: [number, number, number]; size: number; color?: string }) {
  const sprite = useRef<THREE.Sprite>(null);
  const material = useMemo(() => new THREE.SpriteMaterial({ map: getGlow(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), [color]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => { if (sprite.current) sprite.current.material.opacity = 0.15 + nightness.value * 0.85; });
  return <sprite ref={sprite} material={material} position={position} scale={[size, size, 1]} />;
}

/** A floodlight mast at a corner, leaning its lamp head toward the centre spot. */
export function Mast({ x, z, height, head = 2.2 }: { x: number; z: number; height: number; head?: number }) {
  const yaw = Math.atan2(-x, -z);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.12, 0.22, height, 8]} />
        <meshStandardMaterial color="#8d95a3" metalness={0.5} roughness={0.45} />
      </mesh>
      <group position={[0, height, 0]} rotation={[0, yaw, 0]}>
        <group rotation={[0.45, 0, 0]}>
          <mesh>
            <boxGeometry args={[head, head * 0.6, 0.25]} />
            <meshStandardMaterial color="#3a404b" metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.13]}>
            <planeGeometry args={[head * 0.9, head * 0.5]} />
            <meshBasicMaterial color="#fffbe8" toneMapped={false} />
          </mesh>
        </group>
      </group>
      <Glow position={[0, height, 0]} size={head * 4.5} />
    </group>
  );
}

/* ── boards ── */

function boardTexture(kind: "plywood" | "led", seed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const random = seeded(seed);
  if (kind === "plywood") {
    const ads = [["#f2e4c4", "#8a2c1c", "BAKERY · FRESH BREAD"], ["#1f4f8a", "#ffffff", "MOTORS & TYRES"], ["#f6d44a", "#1b1b1b", "CORNER SHOP"], ["#2f7a3a", "#ffffff", "BUILDERS LTD"]];
    for (let i = 0; i < 4; i += 1) {
      const [bg, fg, text] = ads[(i + Math.floor(random() * 4)) % 4];
      ctx.fillStyle = bg;
      ctx.fillRect(i * 256, 0, 254, 64);
      ctx.fillStyle = fg;
      ctx.font = "bold 26px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(text, i * 256 + 128, 42);
    }
  } else {
    ctx.fillStyle = "#0b1230";
    ctx.fillRect(0, 0, 1024, 64);
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = i % 2 ? "#ff7a1a" : "#2f6fe0";
      ctx.fillRect(i * 256 + 4, 6, 248, 52);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 34px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("QUIZBALL", i * 256 + 128, 45);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

/** Advertising boards round the pitch: hand-painted plywood at a small ground, glowing LED at a big one. */
export function Boards({ hl, hw, kind, gap = 1.4, ends = true }: { hl: number; hw: number; kind: "plywood" | "led"; gap?: number; ends?: boolean }) {
  const h = 0.55;
  const runs = useMemo(() => {
    const textures = [0, 1].map((k) => boardTexture(kind, 11 + k * 7));
    const list: Array<{ p: [number, number, number]; yaw: number; len: number; t: number }> = [
      { p: [hw + gap, h / 2, 0], yaw: -Math.PI / 2, len: 2 * hl, t: 0 },
      { p: [-(hw + gap), h / 2, 0], yaw: Math.PI / 2, len: 2 * hl, t: 1 },
    ];
    if (ends) list.push({ p: [0, h / 2, -(hl + gap)], yaw: 0, len: 2 * hw, t: 0 });
    const out = list.map((run) => {
      const map = textures[run.t].clone();
      map.repeat.set(run.len / 16, 1);
      map.needsUpdate = true;
      return { ...run, map };
    });
    textures.forEach((t) => t.dispose());
    return out;
  }, [kind, hl, hw, gap, ends]);
  useEffect(() => () => runs.forEach((r) => r.map.dispose()), [runs]);
  return (
    <group>
      {runs.map(({ p, yaw, len, map }) => (
        <mesh key={`${p[0]}:${p[2]}`} position={p} rotation={[0, yaw, 0]}>
          <boxGeometry args={[len, h, 0.08]} />
          {kind === "led" ? <meshBasicMaterial map={map} toneMapped={false} /> : <meshStandardMaterial map={map} roughness={0.9} />}
        </mesh>
      ))}
    </group>
  );
}
