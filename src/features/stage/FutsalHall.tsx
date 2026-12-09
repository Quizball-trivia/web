'use client';

/**
 * Dev prototype (`?arena=futsal`): the match stage as an indoor futsal hall. The stands and crowd are the stadium's own
 * (a steep single tier under a closed roof, FUTSAL_THEME), so they still cheer and raise tifos; this draws the hall
 * floor (a wooden court with painted keys), the small goals, the dasher boards and the light rigs hung from the roof.
 * Same footprint as the grass pitch (goals at ±25, touchlines at ±15). Flat colours, no glow.
 */

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { StadiumTheme } from '@/features/stadium/theme';

const GOAL_X = 25;
const HALF_W = 15;

export const FUTSAL_THEME: StadiumTheme = {
  id: 'futsal',
  seats: { steps: ['#E8632B', '#1E2A44'], riser: '#141b2d', wall: '#2a3247', band: '#E8632B' },
  stands: { rise: 0.82 },
  roof: { kind: 'closed', color: '#3a4258', reach: 16 },
  facade: { kind: 'panels', color: '#3a4258', accent: '#E8632B' },
  floodlights: 'roof',
  signature: [],
  accent: '#E8632B',
};

/** The court: honey planks, a blue key at each end and the centre circle, white lines (canvas, drawn once). */
function useCourtTexture() {
  const texture = useMemo(() => {
    const W = 2048;
    const H = 1229;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    const sx = W / (2 * (GOAL_X + 1));
    const sy = H / (2 * HALF_W);
    // Planks along the length, staggered joints.
    const plank = 0.42 * sy;
    for (let row = 0; row * plank < H; row += 1) {
      const tones = ['#D49A5C', '#CB8F51', '#D9A366', '#C88B4D'];
      ctx.fillStyle = tones[row % tones.length];
      ctx.fillRect(0, row * plank, W, plank);
      ctx.fillStyle = 'rgba(80,45,15,0.25)';
      ctx.fillRect(0, row * plank, W, 1.5);
      for (let x = ((row * 37) % 9) * 0.5 * sx; x < W; x += 4.5 * sx) ctx.fillRect(x, row * plank, 1.5, plank);
    }
    const X = (x: number) => (x + GOAL_X + 1) * sx;
    const Y = (z: number) => (z + HALF_W) * sy;
    // The keys (futsal's rounded penalty areas) and the centre circle, painted blue.
    ctx.fillStyle = '#1F4FA8';
    for (const dir of [-1, 1]) {
      // Two quarter circles of 6 m round the posts, joined by a straight edge: clipped to the court side of the line.
      const gx = X(dir * GOAL_X);
      ctx.save();
      ctx.beginPath();
      ctx.rect(dir < 0 ? gx : gx - 6.2 * sx, 0, 6.2 * sx, H);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(gx, Y(-1.6), 6 * sx, 0, Math.PI * 2);
      ctx.arc(gx, Y(1.6), 6 * sx, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(dir < 0 ? gx : gx - 6 * sx, Y(-1.6), 6 * sx, Y(1.6) - Y(-1.6));
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(X(0), Y(0), 3 * sx, 0, Math.PI * 2);
    ctx.fill();
    // Lines.
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.12 * sx;
    ctx.strokeRect(X(-GOAL_X), Y(-HALF_W + 0.4), X(GOAL_X) - X(-GOAL_X), Y(HALF_W - 0.4) - Y(-HALF_W + 0.4));
    ctx.beginPath();
    ctx.moveTo(X(0), Y(-HALF_W + 0.4));
    ctx.lineTo(X(0), Y(HALF_W - 0.4));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(X(0), Y(0), 3 * sx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    for (const x of [-GOAL_X + 6, 0, GOAL_X - 6, -GOAL_X + 10, GOAL_X - 10]) {
      ctx.beginPath();
      ctx.arc(X(x), Y(0), 0.18 * sx, 0, Math.PI * 2);
      ctx.fill();
    }
    // Orange run-off band inside the boards.
    ctx.fillStyle = '#E8632B';
    ctx.fillRect(0, 0, W, Y(-HALF_W + 0.4) - 0.06 * sy);
    ctx.fillRect(0, Y(HALF_W - 0.4) + 0.06 * sy, W, H);
    ctx.fillRect(0, 0, X(-GOAL_X) - 0.06 * sx, H);
    ctx.fillRect(X(GOAL_X) + 0.06 * sx, 0, W, H);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** A futsal goal: 3 m wide, 2 m high, red-and-white posts, a white net box behind. */
function Goal({ dir }: { dir: -1 | 1 }) {
  const post = (z: number) => (
    <mesh key={z} position={[0, 1, z]}>
      <boxGeometry args={[0.14, 2, 0.14]} />
      <meshStandardMaterial color="#F4F4F4" roughness={0.6} />
    </mesh>
  );
  return (
    <group position={[dir * GOAL_X, 0, 0]}>
      {post(-1.6)}
      {post(1.6)}
      <mesh position={[0, 2, 0]}>
        <boxGeometry args={[0.14, 0.14, 3.34]} />
        <meshStandardMaterial color="#F4F4F4" roughness={0.6} />
      </mesh>
      {/* Red bands round the posts (on the posts, never across the mouth). */}
      {[-1.6, 1.6].flatMap((z) =>
        [0.3, 0.9, 1.5].map((y) => (
          <mesh key={`${z}:${y}`} position={[0, y, z]}>
            <boxGeometry args={[0.16, 0.3, 0.16]} />
            <meshStandardMaterial color="#D3262E" roughness={0.6} />
          </mesh>
        )),
      )}
      <mesh position={[dir * 0.6, 1, 0]}>
        <boxGeometry args={[1.2, 2, 3.2]} />
        <meshStandardMaterial color="#FFFFFF" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** The dasher boards round the court: low navy panels with an orange cap. */
function Boards() {
  const runs: { pos: [number, number, number]; size: [number, number, number] }[] = [
    { pos: [0, 0.5, -(HALF_W + 1.2)], size: [2 * (GOAL_X + 2.2), 1, 0.2] },
    { pos: [0, 0.5, HALF_W + 1.2], size: [2 * (GOAL_X + 2.2), 1, 0.2] },
    { pos: [-(GOAL_X + 2.2), 0.5, 0], size: [0.2, 1, 2 * (HALF_W + 1.2)] },
    { pos: [GOAL_X + 2.2, 0.5, 0], size: [0.2, 1, 2 * (HALF_W + 1.2)] },
  ];
  return (
    <>
      {runs.map((r, i) => (
        <group key={i} position={r.pos}>
          <mesh>
            <boxGeometry args={r.size} />
            <meshStandardMaterial color="#16213B" roughness={0.8} />
          </mesh>
          <mesh position={[0, r.size[1] / 2 + 0.04, 0]}>
            <boxGeometry args={[r.size[0] + 0.02, 0.08, r.size[2] + 0.02]} />
            <meshStandardMaterial color="#E8632B" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Light rigs hung under the roof: rows of flat white panels on dark trusses. */
function LightRigs() {
  const rows = [-10, 0, 10];
  return (
    <>
      {rows.map((z) => (
        <group key={z} position={[0, 17, z]}>
          <mesh>
            <boxGeometry args={[52, 0.35, 0.5]} />
            <meshStandardMaterial color="#1a2033" roughness={0.9} />
          </mesh>
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[(i - 4) * 5.6, -0.3, 0]}>
              <boxGeometry args={[2.4, 0.2, 1.2]} />
              <meshBasicMaterial color="#FFF6DF" toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}

export function FutsalCourt() {
  const texture = useCourtTexture();
  return (
    <group>
      {/* The hall floor beyond the boards (the stands start here). */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[2 * (GOAL_X + 6), 2 * (HALF_W + 6)]} />
        <meshStandardMaterial color="#232a3d" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2 * (GOAL_X + 1), 2 * HALF_W]} />
        <meshStandardMaterial map={texture} roughness={0.55} metalness={0.05} />
      </mesh>
      <Goal dir={-1} />
      <Goal dir={1} />
      <Boards />
      <LightRigs />
    </group>
  );
}
