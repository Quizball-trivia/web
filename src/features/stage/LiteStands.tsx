'use client';

/**
 * The low tier's stands: three painted terraces round the pitch (each half dotted in its player's two colours) instead
 * of the instanced avatar crowd, and a still banner of the tifo that is up (the store tifo's own picture or motif,
 * from the locker's tifo grid) hung on the far stand. No per-frame work except the banner fading in and out.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { StandTeams } from '@/features/stadium/Stadium3D';
import { TRACK_W } from '@/features/stadium/stadium3d.layout';
import { tifoGrid, tifoSignature } from '@/features/locker-games/items';
import type { CrowdHalf } from './stageCrowd';

const DEPTH = 16;
const RISE = 0.62;

function crowdTexture(left: [string, string], right: [string, string], seed: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#16203a';
  ctx.fillRect(0, 0, 512, 128);
  let r = seed;
  const rand = () => {
    r = (r * 16807) % 2147483647;
    return r / 2147483647;
  };
  for (let row = 0; row < 12; row += 1) {
    ctx.fillStyle = row % 2 ? '#1b2747' : '#202d52';
    ctx.fillRect(0, row * 10.6, 512, 5);
    for (let i = 0; i < 64; i += 1) {
      const x = i * 8 + (row % 2) * 4 + 2;
      const pair = x < 256 ? left : right;
      ctx.fillStyle = rand() < 0.62 ? pair[0] : rand() < 0.6 ? pair[1] : '#d9c3a5';
      ctx.beginPath();
      ctx.arc(x, row * 10.6 + 5, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function bannerTexture(id: string, colors: [string, string]): THREE.CanvasTexture {
  const sig = tifoSignature(id, colors);
  const grid = tifoGrid(sig, 44, 13);
  const cell = 12;
  const canvas = document.createElement('canvas');
  canvas.width = 44 * cell;
  canvas.height = 13 * cell;
  const ctx = canvas.getContext('2d')!;
  grid.forEach((row, y) =>
    row.forEach((v, x) => {
      ctx.fillStyle = sig.palette[v] ?? sig.palette[0] ?? '#0B1630';
      ctx.fillRect(x * cell, y * cell, cell - 1, cell - 1);
    }),
  );
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** One sloped terrace: `pos` its front edge's middle, facing `yaw`. */
function Terrace({ pos, yaw, len, map }: { pos: [number, number, number]; yaw: number; len: number; map: THREE.Texture }) {
  const tilt = Math.atan(RISE);
  const run = DEPTH / Math.cos(tilt);
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <mesh position={[0, (DEPTH * RISE) / 2 + 0.6, -DEPTH / 2]} rotation={[-Math.PI / 2 + tilt, 0, 0]}>
        <planeGeometry args={[len, run]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      {/* The front wall and the boards. */}
      <mesh position={[0, 0.3, 0]}>
        <planeGeometry args={[len, 0.6]} />
        <meshBasicMaterial color="#0e1529" toneMapped={false} />
      </mesh>
    </group>
  );
}

export function LiteStands({ teams, tifo }: { teams: StandTeams; tifo: () => { id: string; half: CrowdHalf } | null }) {
  const { hx, hz } = TRACK_W;
  const yours = teams.colors.you;
  const theirs = teams.colors.them;
  // Your half is the end `yourEnd` points to (+x when 1).
  const [west, east] = teams.yourEnd === 1 ? [theirs, yours] : [yours, theirs];
  const maps = useMemo(() => ({ far: crowdTexture(west, east, 7), west: crowdTexture(west, west, 11), east: crowdTexture(east, east, 13) }), [west, east]);
  useEffect(() => () => Object.values(maps).forEach((m) => m.dispose()), [maps]);

  const banner = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const shown = useRef<{ key: string; map: THREE.CanvasTexture | null }>({ key: '', map: null });
  useEffect(() => () => shown.current.map?.dispose(), []);
  useFrame((_, delta) => {
    const m = material.current;
    if (!m || !banner.current) return;
    const up = tifo();
    const key = up ? `${up.id}:${up.half}` : '';
    if (up && key !== shown.current.key) {
      shown.current.map?.dispose();
      shown.current = { key, map: bannerTexture(up.id, up.half === 'you' ? yours : theirs) };
      m.map = shown.current.map;
      m.needsUpdate = true;
    }
    const target = up ? 1 : 0;
    if (m.opacity !== target) m.opacity = Math.abs(target - m.opacity) < 0.02 ? target : THREE.MathUtils.damp(m.opacity, target, 6, Math.min(delta, 0.1));
    banner.current.visible = m.opacity > 0.01;
  });

  const tilt = Math.atan(RISE);
  return (
    <group>
      <Terrace pos={[0, 0, -hz]} yaw={0} len={2 * hx + 8} map={maps.far} />
      <Terrace pos={[-hx, 0, 0]} yaw={Math.PI / 2} len={2 * hz + 8} map={maps.west} />
      <Terrace pos={[hx, 0, 0]} yaw={-Math.PI / 2} len={2 * hz + 8} map={maps.east} />
      {/* The tifo banner, over the far stand's middle. */}
      <mesh ref={banner} position={[0, (DEPTH * RISE) / 2 + 0.9, -hz - DEPTH / 2 + 0.1]} rotation={[-Math.PI / 2 + tilt, 0, 0]} visible={false}>
        <planeGeometry args={[2 * hx * 0.62, (DEPTH / Math.cos(tilt)) * 0.8]} />
        <meshBasicMaterial ref={material} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}
