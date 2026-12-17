"use client";
/* eslint-disable react-hooks/immutability -- scene objects (fog, sky, lights, materials) are written every frame, outside React */

/**
 * Career Shot's seven grounds, the town between them, fireworks over the final and the trophy. Each ground is drawn
 * round its own centre spot (placed at its road position by the scene); its far end faces -z, the way the ball goes.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Boards, Crowd, Glow, Goal, Mast, nightness, Pitch, seeded, SideStand, standDepth, standTop, type Seat, type StandSpec } from "./careerParts";
import { GOAL_Z, VENUES, type Venue } from "./careerShot.logic";

type Atlas = THREE.Texture | null;
type Side = "+x" | "-x" | "+z" | "-z";

/** Tiers stacked on one side: each sits back over the one below it, with a gap for the fascia. */
function Tiered({ side, at, width, tiers, atlas, hype }: { side: Side; at: number; width: number; tiers: Array<Omit<StandSpec, "width" | "base" | "under" | "back">>; atlas: Atlas; hype: number }) {
  const specs = useMemo(() => {
    const out: StandSpec[] = [];
    tiers.forEach((tier, i) => {
      const prev = out[i - 1];
      if (!prev) { out.push({ ...tier, width, base: 0.6 }); return; }
      const top = standTop(prev);
      out.push({ ...tier, width, back: (prev.back ?? 0) + (standDepth(prev) - (prev.back ?? 0)) * 0.55, base: top + 2.4, under: top + 1.3 });
    });
    return out;
  }, [tiers, width]);
  return <>{specs.map((spec, i) => <SideStand key={i} side={side} at={at} spec={spec} atlas={atlas} hype={hype} />)}</>;
}

/** A corner stand closing the bowl between two sides. */
function Corner({ x, z, spec, atlas, hype }: { x: number; z: number; spec: StandSpec; atlas: Atlas; hype: number }) {
  const yaw = Math.atan2(-Math.sign(z), Math.sign(x));
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <SideStand side="+x" at={0} spec={spec} atlas={atlas} hype={hype} />
    </group>
  );
}

/** A roof ring over a bowl, with its lights. */
function RoofRing({ hl, hw, reach, y, color, light = "#f4f8ff" }: { hl: number; hw: number; reach: number; y: number; color: string; light?: string }) {
  const geometry = useMemo(() => {
    const outer = new THREE.Shape();
    const ox = hw + reach + 6;
    const oz = hl + reach + 6;
    outer.moveTo(-ox, -oz); outer.lineTo(ox, -oz); outer.lineTo(ox, oz); outer.lineTo(-ox, oz); outer.lineTo(-ox, -oz);
    const inner = new THREE.Path();
    const ix = hw + 2.5;
    const iz = hl + 2.5;
    inner.moveTo(-ix, -iz); inner.lineTo(-ix, iz); inner.lineTo(ix, iz); inner.lineTo(ix, -iz); inner.lineTo(-ix, -iz);
    outer.holes.push(inner);
    return new THREE.ExtrudeGeometry(outer, { depth: 0.5, bevelEnabled: false }).rotateX(Math.PI / 2);
  }, [hl, hw, reach]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.3} side={THREE.DoubleSide} />
      </mesh>
      {/* The inner edge's lights, all the way round. */}
      {([[0, -(hl + 2.5), 2 * hw + 5, 0], [0, hl + 2.5, 2 * hw + 5, 0], [hw + 2.5, 0, 2 * hl + 5, Math.PI / 2], [-(hw + 2.5), 0, 2 * hl + 5, Math.PI / 2]] as const).map(([x, z, len, yaw]) => (
        <mesh key={`${x}:${z}`} position={[x, -0.55, z]} rotation={[0, yaw, 0]}>
          <boxGeometry args={[len, 0.16, 0.25]} />
          <meshBasicMaterial color={light} toneMapped={false} />
        </mesh>
      ))}
      {[-1, 0, 1].flatMap((k) => [[k * hw * 0.8, -(hl + 2.5)], [k * hw * 0.8, hl + 2.5], [hw + 2.5, k * hl * 0.8], [-(hw + 2.5), k * hl * 0.8]]).map(([x, z], i) => (
        <Glow key={i} position={[x, -0.8, z]} size={9} />
      ))}
    </group>
  );
}

/* ── 1. the backyard ── */

function Fence({ from, to, height = 1.8, color = "#a87a4d" }: { from: [number, number]; to: [number, number]; height?: number; color?: string }) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const yaw = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
  const planks = Math.floor(length / 0.32);
  return (
    <group position={[from[0], 0, from[1]]} rotation={[0, yaw, 0]}>
      {Array.from({ length: planks }, (_, i) => (
        <mesh key={i} position={[(i + 0.5) * (length / planks), height / 2 + (i % 3 === 0 ? 0.04 : 0), 0]}>
          <boxGeometry args={[length / planks - 0.03, height + (i % 3 === 0 ? 0.08 : 0), 0.06]} />
          <meshStandardMaterial color={i % 2 ? color : "#b88a5a"} roughness={0.95} />
        </mesh>
      ))}
      {[0.35, height - 0.3].map((y) => (
        <mesh key={y} position={[length / 2, y, -0.06]}>
          <boxGeometry args={[length, 0.1, 0.05]} />
          <meshStandardMaterial color="#7d5634" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Tree({ x, z, scale = 1, color = "#3f8a3a" }: { x: number; z: number; scale?: number; color?: string }) {
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.16, 0.24, 2.2, 7]} />
        <meshStandardMaterial color="#6b4a2c" roughness={1} />
      </mesh>
      {[[0, 2.7, 0, 1.3], [0.7, 2.3, 0.2, 0.9], [-0.6, 2.4, -0.3, 0.95], [0.1, 3.4, 0.1, 0.9]].map(([px, py, pz, r]) => (
        <mesh key={`${px}:${py}`} position={[px, py, pz]}>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={color} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
}

const SHIRTS = ["#e63946", "#2f6fe0", "#ffd24a", "#ffffff", "#2a9d8f"];

function WashingLine() {
  const shirts = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    shirts.current?.children.forEach((shirt, i) => { shirt.rotation.x = Math.sin(clock.elapsedTime * 1.6 + i) * 0.18; });
  });
  return (
    <group position={[-2.6, 0, -0.5]} rotation={[0, Math.PI / 2, 0]}>
      {[-3.6, 3.6].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.25, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 2.5, 6]} />
            <meshStandardMaterial color="#c9ced6" metalness={0.5} roughness={0.4} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.4, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.01, 0.01, 7.2, 4]} />
        <meshBasicMaterial color="#e8e8e8" />
      </mesh>
      <group ref={shirts}>
        {SHIRTS.map((color, i) => (
          <group key={color + i} position={[-2.6 + i * 1.3, 2.4, 0]}>
            <mesh position={[0, -0.38, 0]}>
              <planeGeometry args={[0.62, 0.72]} />
              <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.12, 0]}>
              <planeGeometry args={[0.95, 0.22]} />
              <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Neighbours (and family) watching: fans standing on the ground. */
function Watchers({ seats, atlas, seed, hype = 0.3 }: { seats: Seat[]; atlas: Atlas; seed: number; hype?: number }) {
  if (!atlas) return null;
  return <Crowd seats={seats} atlas={atlas} hype={hype} seed={seed} />;
}

function Backyard({ v, atlas }: { v: Venue; atlas: Atlas }) {
  const { hl, hw, depth } = v;
  const wallX = -(hw + 1.2);
  const watchers = useMemo<Seat[]>(() => [
    { x: hw + 1.55, y: 0.75, z: -3.5, yaw: -Math.PI / 2 },
    { x: hw + 1.55, y: 0.75, z: -2.6, yaw: -Math.PI / 2 },
    { x: wallX + 1.0, y: 0, z: 3.6, yaw: Math.PI / 2 },
  ], [hw, wallX]);
  return (
    <group>
      <Pitch hl={hl} hw={hw} style="lawn" margin={1.4} surround="#4f8a35" />
      {/* The house along the left: a pale wall with windows and the back door. */}
      <group position={[wallX - 1.2, 0, 0]}>
        <mesh position={[0, 2.8, 0]}>
          <boxGeometry args={[2.4, 5.6, 2 * hl + 6]} />
          <meshStandardMaterial color="#eadcc0" roughness={0.95} />
        </mesh>
        <mesh position={[0.2, 6, 0]} rotation={[0, 0, 0.5]}>
          <boxGeometry args={[3.2, 0.25, 2 * hl + 6.4]} />
          <meshStandardMaterial color="#9c4a32" roughness={0.9} />
        </mesh>
        {[-5, -1.5, 2, 5.5].map((z) => (
          <group key={z} position={[1.22, 0, z]}>
            <mesh position={[0, 3.6, 0]}>
              <boxGeometry args={[0.06, 1.2, 1.1]} />
              <meshStandardMaterial color="#9fc6e8" roughness={0.2} metalness={0.3} emissive="#ffd9a0" emissiveIntensity={0.15} />
            </mesh>
            <mesh position={[0, 3.6, 0]}>
              <boxGeometry args={[0.08, 1.35, 1.25]} />
              <meshStandardMaterial color="#ffffff" roughness={0.6} />
            </mesh>
          </group>
        ))}
        <mesh position={[1.22, 1.05, 3.6]}>
          <boxGeometry args={[0.08, 2.1, 1.0]} />
          <meshStandardMaterial color="#4a6b8a" roughness={0.7} />
        </mesh>
      </group>
      {/* Fences: the neighbour's side and the far end the ball has to clear. */}
      <Fence from={[hw + 1.2, hl + depth]} to={[hw + 1.2, -(hl + depth)]} />
      <Fence from={[wallX, -(hl + depth)]} to={[hw + 1.2, -(hl + depth)]} />
      <Goal z={-hl + 0.6} facing={1} w={2.4} h={1.25} depth={0.9} post={0.05} />
      <WashingLine />
      {/* The shed and the tree in the far corners, bushes along the fence. */}
      <group position={[hw - 0.6, 0, -hl - 0.6]}>
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[2.2, 2.2, 2]} />
          <meshStandardMaterial color="#7b5a3a" roughness={1} />
        </mesh>
        <mesh position={[0, 2.5, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[1.75, 0.9, 4]} />
          <meshStandardMaterial color="#5a3d26" roughness={1} />
        </mesh>
        <mesh position={[-1.11, 0.9, 0.2]}>
          <boxGeometry args={[0.04, 1.7, 0.8]} />
          <meshStandardMaterial color="#5a3d26" roughness={1} />
        </mesh>
      </group>
      <Tree x={wallX + 1.6} z={-hl - 0.4} scale={1.1} />
      {[-4, -1, 2, 5].map((z) => (
        <mesh key={z} position={[hw + 0.6, 0.4, z]}>
          <icosahedronGeometry args={[0.55, 1]} />
          <meshStandardMaterial color="#3d7d34" roughness={0.9} flatShading />
        </mesh>
      ))}
      <Watchers seats={watchers} atlas={atlas} seed={3} />
    </group>
  );
}

/* ── 2. the park pitch ── */

function Railing({ hl, hw, gap = 1.6 }: { hl: number; hw: number; gap?: number }) {
  const posts = useMemo(() => {
    const out: Array<[number, number]> = [];
    for (let z = -hl - gap; z <= hl + gap; z += 3) { out.push([hw + gap, z]); out.push([-(hw + gap), z]); }
    for (let x = -hw - gap; x <= hw + gap; x += 3) { out.push([x, -(hl + gap)]); }
    return out;
  }, [hl, hw, gap]);
  return (
    <group>
      {posts.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.5, z]}>
          <cylinderGeometry args={[0.04, 0.04, 1, 5]} />
          <meshStandardMaterial color="#5f6b5a" metalness={0.4} roughness={0.6} />
        </mesh>
      ))}
      {([[hw + gap, 0, 2 * (hl + gap), Math.PI / 2], [-(hw + gap), 0, 2 * (hl + gap), Math.PI / 2], [0, -(hl + gap), 2 * (hw + gap), 0]] as const).map(([x, z, len, yaw]) => (
        <mesh key={`${x}:${z}`} position={[x, 0.98, z]} rotation={[0, yaw, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, len, 5]} />
          <meshStandardMaterial color="#6f7b6a" metalness={0.4} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function Hut({ position, w, d, h, color, roof }: { position: [number, number, number]; w: number; d: number; h: number; color: string; roof: string }) {
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      <mesh position={[0, h + 0.12, 0]}>
        <boxGeometry args={[w + 0.5, 0.24, d + 0.5]} />
        <meshStandardMaterial color={roof} roughness={0.9} />
      </mesh>
      <mesh position={[w / 2 + 0.01, h * 0.45, 0]}>
        <boxGeometry args={[0.04, h * 0.7, 0.9]} />
        <meshStandardMaterial color="#3d4a5a" roughness={0.7} />
      </mesh>
      <mesh position={[w / 2 + 0.01, h * 0.6, d * 0.28]}>
        <boxGeometry args={[0.04, 0.6, 0.9]} />
        <meshStandardMaterial color="#a9cde8" roughness={0.2} />
      </mesh>
    </group>
  );
}

function Park({ v, atlas }: { v: Venue; atlas: Atlas }) {
  const { hl, hw } = v;
  return (
    <group>
      <Pitch hl={hl} hw={hw} style="worn" margin={2.5} surround="#4c8a3a" />
      <Goal z={-hl} facing={1} color="#d9d4c8" net={false} post={0.06} />
      <Goal z={hl} facing={-1} color="#d9d4c8" net={false} post={0.06} />
      <Railing hl={hl} hw={hw} />
      <SideStand side="+x" at={hw + 2.4} spec={{ width: 12, rows: 3, d: 0.8, rise: 0.42, base: 0.3, color: "#8b6a43", wall: "#6d5233", fill: 0.6, seed: 21 }} atlas={atlas} hype={0.35} />
      <SideStand side="-x" at={hw + 2.1} spec={{ width: 22, rows: 1, d: 0.9, rise: 0, base: 0, color: "#4c8a3a", wall: "none", fill: 0.3, seed: 22 }} atlas={atlas} hype={0.25} />
      <Hut position={[-(hw + 6), 0, -hl * 0.45]} w={3} d={6} h={2.6} color="#c9b48a" roof="#5b5f66" />
      {[[-(hw + 8), -hl - 3], [hw + 7, -hl - 2], [hw + 9, hl * 0.3], [-(hw + 9), hl * 0.5], [hw + 6, -hl * 0.6], [-(hw + 4), -hl - 3.5], [3, -hl - 4], [-6, -hl - 4.2], [9, -hl - 3.6]].map(([x, z], i) => (
        <Tree key={i} x={x} z={z} scale={1.1 + (i % 3) * 0.25} color={i % 2 ? "#3f8a3a" : "#4f9a3f"} />
      ))}
    </group>
  );
}

/* ── 3. the town ground ── */

function Town({ v, atlas }: { v: Venue; atlas: Atlas }) {
  const { hl, hw } = v;
  return (
    <group>
      <Pitch hl={hl} hw={hw} style="stripes" margin={2.5} surround="#3f7f3a" />
      <Goal z={-hl} facing={1} />
      <Goal z={hl} facing={-1} />
      <Boards hl={hl} hw={hw} kind="plywood" />
      <SideStand side="+x" at={hw + 2.6} spec={{ width: 22, rows: 6, base: 0.6, color: "#2a5ca8", wall: "#5a4a3a", fill: 0.72, roof: { color: "#7a8794" }, seed: 31 }} atlas={atlas} hype={0.45} />
      <SideStand side="-x" at={hw + 2.4} spec={{ width: 30, rows: 5, d: 0.95, rise: 0.32, base: 0.1, color: "#4a7a35", wall: "none", fill: 0.55, seed: 32 }} atlas={atlas} hype={0.45} />
      <SideStand side="-z" at={hl + 2.4} spec={{ width: 18, rows: 3, base: 0.3, color: "#9aa0a8", wall: "#7d848f", fill: 0.45, seed: 33 }} atlas={atlas} hype={0.45} />
      {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => <Mast key={`${sx}:${sz}`} x={sx * (hw + 4)} z={sz * (hl + 3)} height={11} head={1.5} />)}
      {/* The old scoreboard behind the far terrace. */}
      <group position={[hw * 0.55, 0, -(hl + 6.5)]}>
        {[-1.6, 1.6].map((x) => (
          <mesh key={x} position={[x, 2, 0]}>
            <boxGeometry args={[0.2, 4, 0.2]} />
            <meshStandardMaterial color="#5a5f68" />
          </mesh>
        ))}
        <mesh position={[0, 4.6, 0]}>
          <boxGeometry args={[4.4, 1.8, 0.3]} />
          <meshStandardMaterial color="#1d2a22" roughness={0.8} />
        </mesh>
      </group>
      <Hut position={[-(hw + 9), 0, hl * 0.2]} w={4} d={8} h={3} color="#b7a27c" roof="#4b4f57" />
    </group>
  );
}

/* ── 4. the local stadium ── */

function Local({ v, atlas }: { v: Venue; atlas: Atlas }) {
  const { hl, hw } = v;
  const seat = "#c8102e";
  return (
    <group>
      <Pitch hl={hl} hw={hw} style="stripes" margin={2.5} surround="#3a7a38" />
      <Goal z={-hl} facing={1} />
      <Goal z={hl} facing={-1} />
      <Boards hl={hl} hw={hw} kind="led" />
      <SideStand side="+x" at={hw + 2.6} spec={{ width: 2 * hl, rows: 9, base: 0.6, color: seat, wall: "#4b5563", fill: 0.8, roof: { color: "#dfe3ea", lights: true }, seed: 41 }} atlas={atlas} hype={0.55} />
      <SideStand side="-x" at={hw + 2.6} spec={{ width: 2 * hl, rows: 8, base: 0.6, color: seat, wall: "#4b5563", fill: 0.75, seed: 42 }} atlas={atlas} hype={0.55} />
      <SideStand side="-z" at={hl + 2.6} spec={{ width: 2 * hw + 2, rows: 7, base: 0.6, color: "#ffffff", wall: "#4b5563", fill: 0.7, seed: 43 }} atlas={atlas} hype={0.55} />
      <SideStand side="+z" at={hl + 2.6} spec={{ width: 2 * hw + 2, rows: 6, base: 0.6, color: "#ffffff", wall: "#4b5563", fill: 0.6, seed: 44 }} atlas={atlas} hype={0.55} />
      {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => <Mast key={`${sx}:${sz}`} x={sx * (hw + 9)} z={sz * (hl + 8)} height={22} head={2.6} />)}
    </group>
  );
}

/* ── 5–7. the bowls ── */

interface BowlLook { seat: string; end: string; wall: string; roof: string; light?: string; fill: number; hype: number }

function Bowl({ v, atlas, look, sides, ends, seed }: { v: Venue; atlas: Atlas; look: BowlLook; sides: number[]; ends: number[]; seed: number }) {
  const { hl, hw } = v;
  const sideTiers = useMemo(() => sides.map((rows, i) => ({ rows, color: i % 2 ? look.end : look.seat, wall: look.wall, fill: look.fill, seed: seed + i, roof: i === sides.length - 1 ? { color: look.roof, lights: true } : undefined })), [sides, look, seed]);
  const endTiers = useMemo(() => ends.map((rows, i) => ({ rows, color: i % 2 ? look.seat : look.end, wall: look.wall, fill: look.fill, seed: seed + 10 + i, roof: i === ends.length - 1 ? { color: look.roof, lights: true } : undefined })), [ends, look, seed]);
  const endTiersFar = useMemo(() => endTiers.map((t) => ({ ...t, seed: t.seed + 20 })), [endTiers]);
  const sideDepth = sides.reduce((sum, rows) => sum + rows * 0.9 * 0.55, 0) + 4;
  const top = sides.reduce((sum, rows) => sum + rows * 0.45 + 2.4, 0) + 3;
  const cornerSpec = useMemo<StandSpec>(() => ({ width: 7, rows: sides[0] + 2, base: 0.6, color: look.seat, wall: look.wall, fill: look.fill, seed: seed + 40 }), [sides, look, seed]);
  return (
    <group>
      <Tiered side="+x" at={hw + 2.6} width={2 * hl + 2} tiers={sideTiers} atlas={atlas} hype={look.hype} />
      <Tiered side="-x" at={hw + 2.6} width={2 * hl + 2} tiers={sideTiers} atlas={atlas} hype={look.hype} />
      <Tiered side="-z" at={hl + 2.6} width={2 * hw + 2} tiers={endTiersFar} atlas={atlas} hype={look.hype} />
      <Tiered side="+z" at={hl + 2.6} width={2 * hw + 2} tiers={endTiers} atlas={atlas} hype={look.hype} />
      {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => <Corner key={`${sx}:${sz}`} x={sx * (hw + 3.6)} z={sz * (hl + 3.6)} spec={cornerSpec} atlas={atlas} hype={look.hype} />)}
      <RoofRing hl={hl} hw={hw} reach={sideDepth} y={top} color={look.roof} light={look.light} />
    </group>
  );
}

const LEAGUE: BowlLook = { seat: "#1f4fb8", end: "#2a63d0", wall: "#3b4252", roof: "#e6e9ef", fill: 0.9, hype: 0.75 };
const CHAMPIONS: BowlLook = { seat: "#1a2350", end: "#24306a", wall: "#1a1f33", roof: "#2a3158", light: "#cfd8ff", fill: 0.95, hype: 0.9 };
const FINAL_LOOK: BowlLook = { seat: "#7a1426", end: "#8e1a2e", wall: "#2a1a1e", roof: "#2c2430", light: "#ffd77a", fill: 0.97, hype: 1 };

/** Searchlights sweeping the night sky over a big game. */
function Searchlights({ hl, hw, color, count = 6, height }: { hl: number; hw: number; color: string; count?: number; height: number }) {
  const group = useRef<THREE.Group>(null);
  const beam = useMemo(() => new THREE.ConeGeometry(2.2, 60, 16, 1, true).translate(0, -30, 0).rotateX(Math.PI), []);
  useEffect(() => () => beam.dispose(), [beam]);
  useFrame(({ clock }) => {
    group.current?.children.forEach((light, i) => {
      light.rotation.z = Math.sin(clock.elapsedTime * 0.35 + i * 1.3) * 0.5;
      light.rotation.x = -0.25 + Math.cos(clock.elapsedTime * 0.27 + i) * 0.25;
      const material = (light as THREE.Mesh).material;
      if (material instanceof THREE.MeshBasicMaterial) material.opacity = 0.09 * nightness.value;
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        return (
          <mesh key={i} geometry={beam} position={[Math.cos(a) * (hw + 10), height, Math.sin(a) * (hl + 10)]}>
            <meshBasicMaterial color={color} transparent opacity={0.09} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
}

/** A tifo across the far end's lower tier: the big-night banner. */
function Tifo({ hl, hw, lines, colors }: { hl: number; hw: number; lines: [string, string]; colors: [string, string, string] }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 320;
    const ctx = canvas.getContext("2d")!;
    for (let i = 0; i < 16; i += 1) {
      ctx.fillStyle = i % 2 ? colors[0] : colors[1];
      ctx.fillRect(i * 64, 0, 64, 320);
    }
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(0, 90, 1024, 150);
    ctx.fillStyle = colors[2];
    ctx.textAlign = "center";
    ctx.font = "900 88px sans-serif";
    ctx.fillText(lines[0], 512, 180);
    ctx.font = "800 44px sans-serif";
    ctx.fillText(lines[1], 512, 232);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [lines, colors]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[0, 3.4, -(hl + 2.7 + 3.2)]} rotation={[-0.46, 0, 0]}>
      <planeGeometry args={[2 * hw, 6.2]} />
      <meshBasicMaterial map={texture} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

function League({ v, atlas }: { v: Venue; atlas: Atlas }) {
  return (
    <group>
      <Pitch hl={v.hl} hw={v.hw} style="stripes" margin={2.6} surround="#357a36" />
      <Goal z={-v.hl} facing={1} />
      <Goal z={v.hl} facing={-1} />
      <Boards hl={v.hl} hw={v.hw} kind="led" />
      <Bowl v={v} atlas={atlas} look={LEAGUE} sides={[10, 9]} ends={[13]} seed={51} />
    </group>
  );
}

function Champions({ v, atlas }: { v: Venue; atlas: Atlas }) {
  return (
    <group>
      <Pitch hl={v.hl} hw={v.hw} style="final" margin={2.6} surround="#2f7535" />
      <Goal z={-v.hl} facing={1} />
      <Goal z={v.hl} facing={-1} />
      <Boards hl={v.hl} hw={v.hw} kind="led" />
      <Bowl v={v} atlas={atlas} look={CHAMPIONS} sides={[10, 9, 7]} ends={[12, 9]} seed={61} />
      <Tifo hl={v.hl} hw={v.hw} lines={["OUR NIGHT", "ONE MORE STEP"]} colors={["#16207a", "#f4f6ff", "#ffd24a"]} />
      <Searchlights hl={v.hl} hw={v.hw} color="#9fb6ff" height={30} />
    </group>
  );
}

/* ── the final: fireworks and the trophy ── */

const BURSTS = 7;
const SPARKS = 90;
function Fireworks({ hl, hw, height, boost }: { hl: number; hw: number; height: number; boost: boolean }) {
  const points = useRef<THREE.Points>(null);
  const data = useMemo(() => {
    const random = seeded(77);
    const dirs = new Float32Array(BURSTS * SPARKS * 3);
    for (let i = 0; i < BURSTS * SPARKS; i += 1) {
      const u = random() * 2 - 1;
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      const speed = 0.75 + random() * 0.25;
      dirs.set([Math.cos(a) * r * speed, u * speed, Math.sin(a) * r * speed], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(BURSTS * SPARKS * 3), 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(BURSTS * SPARKS * 3), 3));
    const bursts = Array.from({ length: BURSTS }, (_, k) => ({ start: -k * 0.55, origin: new THREE.Vector3(), color: new THREE.Color() }));
    return { dirs, geometry, bursts, random };
  }, []);
  useEffect(() => () => data.geometry.dispose(), [data]);
  const palette = useMemo(() => ["#ffd24a", "#ff5d4a", "#7df0ff", "#ffffff", "#b38bff", "#7dff9a"].map((c) => new THREE.Color(c)), []);
  useFrame(({ clock }) => {
    const now = clock.elapsedTime;
    const life = 2.2;
    const position = data.geometry.getAttribute("position") as THREE.BufferAttribute;
    const color = data.geometry.getAttribute("color") as THREE.BufferAttribute;
    data.bursts.forEach((burst, b) => {
      if (now - burst.start > life + (boost ? 0 : 0.6)) {
        burst.start = now + b * 0.01;
        burst.origin.set((data.random() - 0.5) * hw * 2.4, height + 8 + data.random() * 14, (data.random() - 0.5) * hl * 2);
        burst.color.copy(palette[Math.floor(data.random() * palette.length)]);
      }
      const t = Math.max(0, now - burst.start);
      const fade = t <= 0 ? 0 : Math.max(0, 1 - t / life) ** 1.4;
      const spread = 9 * (1 - Math.exp(-t * 2.4));
      for (let s = 0; s < SPARKS; s += 1) {
        const i = b * SPARKS + s;
        position.setXYZ(i, burst.origin.x + data.dirs[i * 3] * spread, burst.origin.y + data.dirs[i * 3 + 1] * spread - 1.6 * t * t, burst.origin.z + data.dirs[i * 3 + 2] * spread);
        color.setXYZ(i, burst.color.r * fade, burst.color.g * fade, burst.color.b * fade);
      }
    });
    position.needsUpdate = true;
    color.needsUpdate = true;
  });
  return (
    <points ref={points} geometry={data.geometry} frustumCulled={false}>
      <pointsMaterial size={0.55} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
}

const CUP = [[0, 0], [0.62, 0], [0.62, 0.22], [0.4, 0.3], [0.24, 0.42], [0.16, 0.7], [0.14, 1.0], [0.22, 1.12], [0.46, 1.3], [0.62, 1.6], [0.66, 1.95], [0.6, 2.1], [0.56, 2.06], [0.58, 1.92], [0.52, 1.62], [0.38, 1.38], [0, 1.3]]
  .map(([x, y]) => new THREE.Vector2(x, y));

/** The cup on its plinth, rising and turning once the run is won. */
const GOLD = "#ffcf4a";
const GOLD_GLOW = "#b87a12";

export function Trophy({ z, won }: { z: number; won: boolean }) {
  const group = useRef<THREE.Group>(null);
  const cup = useMemo(() => new THREE.LatheGeometry(CUP, 40), []);
  useEffect(() => () => cup.dispose(), [cup]);
  const risen = useRef(0);
  useFrame(({ clock }, dt) => {
    risen.current = THREE.MathUtils.damp(risen.current, won ? 1 : 0, 2.2, Math.min(dt, 0.1));
    if (group.current) {
      group.current.position.y = -2.6 + risen.current * 2.6;
      group.current.rotation.y = clock.elapsedTime * 0.8;
      group.current.visible = risen.current > 0.01;
    }
  });
  return (
    <group position={[-3.2, 0, z]}>
      <group ref={group}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.7, 0.8, 0.9, 24]} />
          <meshStandardMaterial color="#20243a" roughness={0.35} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.88, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 0.06, 24]} />
          <meshStandardMaterial color={GOLD} emissive={GOLD_GLOW} emissiveIntensity={0.9} metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh geometry={cup} position={[0, 1, 0]}>
          <meshStandardMaterial color={GOLD} emissive={GOLD_GLOW} emissiveIntensity={0.9} metalness={0.5} roughness={0.3} />
        </mesh>
        <pointLight position={[1.6, 2.6, 2]} intensity={14} distance={7} color="#fff1c4" />
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.68, 2.55, 0]} rotation={[0, 0, side * 0.2]}>
            <torusGeometry args={[0.3, 0.06, 10, 24, Math.PI * 1.3]} />
            <meshStandardMaterial color={GOLD} emissive={GOLD_GLOW} emissiveIntensity={0.9} metalness={0.5} roughness={0.3} />
          </mesh>
        ))}
        <Glow position={[0, 2.4, 0]} size={5} color="#ffe08a" />
      </group>
    </group>
  );
}

/** Gold and white confetti falling over the winner. */
export function Confetti({ at, on }: { at: number; on: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const count = 260;
  const seeds = useMemo(() => {
    const random = seeded(5);
    return Array.from({ length: count }, () => ({ x: (random() - 0.5) * 16, z: (random() - 0.5) * 12, y: random() * 14, speed: 1 + random() * 1.4, spin: random() * 6, gold: random() > 0.4 }));
  }, []);
  useLayoutEffect(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    const gold = new THREE.Color("#ffd24a");
    const white = new THREE.Color("#ffffff");
    seeds.forEach((s, i) => instanced.setColorAt(i, s.gold ? gold : white));
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  }, [seeds]);
  const scratch = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1) }), []);
  useFrame(({ clock }) => {
    const instanced = mesh.current;
    if (!instanced) return;
    instanced.visible = on;
    if (!on) return;
    const t = clock.elapsedTime;
    seeds.forEach((s, i) => {
      const y = 14 - ((s.y + t * s.speed) % 14);
      scratch.p.set(s.x + Math.sin(t + s.spin) * 0.4, y, at + s.z);
      scratch.q.setFromEuler(scratch.e.set(t * s.spin, t * 1.3, 0));
      instanced.setMatrixAt(i, scratch.m.compose(scratch.p, scratch.q, scratch.s));
    });
    instanced.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} visible={false}>
      <planeGeometry args={[0.16, 0.1]} />
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  );
}

function Final({ v, atlas, won }: { v: Venue; atlas: Atlas; won: boolean }) {
  return (
    <group>
      <Pitch hl={v.hl} hw={v.hw} style="final" margin={2.6} surround="#2e7334" />
      <Goal z={-v.hl} facing={1} color="#ffffff" />
      <Goal z={v.hl} facing={-1} color="#ffffff" />
      <Boards hl={v.hl} hw={v.hw} kind="led" />
      <Bowl v={v} atlas={atlas} look={FINAL_LOOK} sides={[11, 9, 8]} ends={[12, 10, 7]} seed={71} />
      <Tifo hl={v.hl} hw={v.hw} lines={["THE FINAL", "WRITE YOUR NAME"]} colors={["#7a1426", "#d4a63a", "#ffffff"]} />
      <Searchlights hl={v.hl} hw={v.hw} color="#ffe2a0" count={8} height={36} />
      <Fireworks hl={v.hl} hw={v.hw} height={30} boost={won} />
    </group>
  );
}

/* ── the town between the grounds ── */

let windowTexture: THREE.Texture | null = null;
function getWindows() {
  if (windowTexture) return windowTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, 64, 64);
  const random = seeded(9);
  for (let x = 0; x < 4; x += 1) for (let y = 0; y < 4; y += 1) {
    ctx.fillStyle = random() > 0.45 ? "#ffd58a" : "#1a1a1a";
    ctx.fillRect(x * 16 + 4, y * 16 + 4, 8, 9);
  }
  windowTexture = new THREE.CanvasTexture(canvas);
  windowTexture.colorSpace = THREE.SRGBColorSpace;
  windowTexture.wrapS = windowTexture.wrapT = THREE.RepeatWrapping;
  return windowTexture;
}

interface Building { x: number; z: number; w: number; d: number; h: number; color: string; roof: boolean }

/** Houses near the backyard, flats in the middle, towers by the big grounds: the road from home to the world stage. */
function buildTown(): { buildings: Building[]; trees: Array<[number, number, number]> } {
  const random = seeded(123);
  const buildings: Building[] = [];
  const trees: Array<[number, number, number]> = [];
  const houseColors = ["#e9dcc2", "#d8c3a0", "#f0e6d2", "#c9b79a", "#e2c9b4"];
  const flatColors = ["#b9b2a8", "#a8a39b", "#c4bcb0", "#9aa1ab"];
  const towerColors = ["#5b6678", "#4a5468", "#6d7889", "#3e4757"];
  VENUES.forEach((venue, i) => {
    const near = venue.z + venue.hl + venue.depth - 1;
    const far = venue.z - venue.hl - venue.depth + 1;
    for (const side of [-1, 1]) {
      const inner = venue.hw + venue.depth + 7;
      for (let z = near; z > far; z -= 7 + random() * 5) {
        for (let row = 0; row < 3; row += 1) {
          const x = side * (inner + row * 16 + random() * 6);
          const kind = i <= 1 ? "house" : i <= 3 ? (random() > 0.5 ? "house" : "flat") : i <= 4 ? "flat" : "tower";
          if (kind === "house") buildings.push({ x, z, w: 5 + random() * 2, d: 5 + random() * 2, h: 3 + random() * 1.5, color: houseColors[Math.floor(random() * houseColors.length)], roof: true });
          else if (kind === "flat") buildings.push({ x, z, w: 8 + random() * 4, d: 8 + random() * 3, h: 8 + random() * 8, color: flatColors[Math.floor(random() * flatColors.length)], roof: false });
          else buildings.push({ x, z, w: 9 + random() * 5, d: 9 + random() * 5, h: 18 + random() * 26 + row * 6, color: towerColors[Math.floor(random() * towerColors.length)], roof: false });
          if (i <= 3 && random() > 0.4) trees.push([x - side * 5, z + (random() - 0.5) * 4, 0.9 + random() * 0.6]);
        }
      }
    }
  });
  return { buildings, trees };
}

function Town3D() {
  const bodies = useRef<THREE.InstancedMesh>(null);
  const roofs = useRef<THREE.InstancedMesh>(null);
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const town = useMemo(() => buildTown(), []);
  const houses = useMemo(() => town.buildings.filter((b) => b.roof), [town]);
  const geometries = useMemo(() => ({
    body: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    roof: new THREE.ConeGeometry(0.75, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0),
    trunk: new THREE.CylinderGeometry(0.15, 0.22, 1, 6).translate(0, 0.5, 0),
    crown: new THREE.IcosahedronGeometry(1, 1),
  }), []);
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);
  const bodyMaterial = useMemo(() => {
    const map = getWindows();
    return new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9, emissiveMap: map, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0 });
  }, []);
  useEffect(() => () => bodyMaterial.dispose(), [bodyMaterial]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const q = new THREE.Quaternion();
    town.buildings.forEach((b, i) => {
      bodies.current?.setMatrixAt(i, m.compose(new THREE.Vector3(b.x, 0, b.z), q, new THREE.Vector3(b.w, b.h, b.d)));
      bodies.current?.setColorAt(i, c.set(b.color));
    });
    houses.forEach((b, i) => roofs.current?.setMatrixAt(i, m.compose(new THREE.Vector3(b.x, b.h, b.z), q, new THREE.Vector3(b.w * 1.1, 2, b.d * 1.1))));
    town.trees.forEach(([x, z, s], i) => {
      trunks.current?.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, 2.2 * s, s)));
      crowns.current?.setMatrixAt(i, m.compose(new THREE.Vector3(x, 2.8 * s, z), q, new THREE.Vector3(1.5 * s, 1.7 * s, 1.5 * s)));
    });
    for (const mesh of [bodies.current, roofs.current, trunks.current, crowns.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [town, houses]);
  useFrame(() => {
    const material = bodies.current?.material;
    if (material instanceof THREE.MeshStandardMaterial) material.emissiveIntensity = 0.1 + nightness.value * 0.9;
  });
  return (
    <group>
      <instancedMesh ref={bodies} args={[geometries.body, bodyMaterial, town.buildings.length]} />
      <instancedMesh ref={roofs} args={[geometries.roof, undefined, houses.length]}>
        <meshStandardMaterial color="#9c4a32" roughness={0.9} flatShading />
      </instancedMesh>
      <instancedMesh ref={trunks} args={[geometries.trunk, undefined, town.trees.length]}>
        <meshStandardMaterial color="#6b4a2c" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[geometries.crown, undefined, town.trees.length]}>
        <meshStandardMaterial color="#3f8a3a" roughness={0.9} flatShading />
      </instancedMesh>
    </group>
  );
}


/** The streets between the grounds: asphalt, kerbs and a dashed line, where a short kick can stop. */
function Streets() {
  const strips = useMemo(() => VENUES.slice(0, -1).map((a, i) => {
    const b = VENUES[i + 1];
    const from = a.z - a.hl - a.depth;
    const to = b.z + b.hl + b.depth;
    return { z: (from + to) / 2, length: from - to };
  }), []);
  return (
    <group>
      {strips.map(({ z, length }) => (
        <group key={z} position={[0, 0, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
            <planeGeometry args={[400, length]} />
            <meshStandardMaterial color="#4a4d55" roughness={0.95} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[0, 0.08, side * (length / 2 - 0.5)]}>
              <boxGeometry args={[400, 0.16, 1]} />
              <meshStandardMaterial color="#b9bcc4" roughness={0.9} />
            </mesh>
          ))}
          {Array.from({ length: 40 }, (_, k) => (
            <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[-200 + k * 10 + 2.5, 0.02, 0]}>
              <planeGeometry args={[4, 0.22]} />
              <meshBasicMaterial color="#f4f1e6" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Everything on the road: the ground, the streets, the town and the seven grounds. */
export function World({ atlas, won, visibleFrom }: { atlas: Atlas; won: boolean; visibleFrom: (z: number, reach: number) => boolean }) {
  const venues: Array<[Venue, ReactNode]> = [
    [VENUES[0], <Backyard key="b" v={VENUES[0]} atlas={atlas} />],
    [VENUES[1], <Park key="p" v={VENUES[1]} atlas={atlas} />],
    [VENUES[2], <Town key="t" v={VENUES[2]} atlas={atlas} />],
    [VENUES[3], <Local key="l" v={VENUES[3]} atlas={atlas} />],
    [VENUES[4], <League key="g" v={VENUES[4]} atlas={atlas} />],
    [VENUES[5], <Champions key="c" v={VENUES[5]} atlas={atlas} />],
    [VENUES[6], <Final key="f" v={VENUES[6]} atlas={atlas} won={won} />],
  ];
  const groups = useRef<Array<THREE.Group | null>>([]);
  useFrame(() => {
    venues.forEach(([venue], i) => {
      const group = groups.current[i];
      if (group) group.visible = visibleFrom(venue.z, venue.hl + venue.depth + 30);
    });
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -240]} receiveShadow>
        <planeGeometry args={[900, 1100]} />
        <meshStandardMaterial color="#4a7a3a" roughness={1} />
      </mesh>
      <Streets />
      <Town3D />
      {venues.map(([venue, node], i) => (
        <group key={venue.id} ref={(el) => { groups.current[i] = el; }} position={[0, 0, venue.z]}>
          {node}
        </group>
      ))}
      <Trophy z={GOAL_Z + 7} won={won} />
      <Confetti at={GOAL_Z + 5} on={won} />
    </group>
  );
}
