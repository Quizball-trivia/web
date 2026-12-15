'use client';

/* eslint-disable react-hooks/immutability -- scene objects and the pins' scratch point are written every frame, outside React */

/**
 * The goal wall in 3D: posts, crossbar and a net that gives when a ball hits it, on a lit plinth. The nine squares and
 * the clues are the game's real board, pinned in front of it (GridWallStage); this only draws what is behind them.
 */

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Confetti, FX, Rings, glowTexture } from '@/features/stage/set/fx';
import { stageBurst } from '@/features/stage/stageExtras';
import { WALL_W, WALL_Z, wallBottom, type WallRect } from './gridWall';

export interface WallHit {
  id: number;
  /** performance.now()/1000 when the ball arrives. */
  at: number;
  x: number;
  y: number;
  color: string;
  kind: 'in' | 'off' | 'win';
}

/** What the scene reads every frame. */
export interface WallInput {
  tall: boolean;
  /** The goal's mouth (the nine squares) on the wall. */
  mouth: WallRect;
  hits: WallHit[];
  /** The colour of whoever is to move (null: nobody). */
  turn: string | null;
  tense: boolean;
}

const DEPTH = 2.1;

function netTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  if (g) {
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 3.5;
    g.beginPath();
    for (const [a, b, c, d] of [[32, 0, 64, 20], [64, 20, 64, 46], [32, 0, 0, 20], [0, 20, 0, 46], [0, 46, 32, 64], [64, 46, 32, 64]]) {
      g.moveTo(a, b);
      g.lineTo(c, d);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export default function GoalWallScene({ input }: { input: RefObject<WallInput> }) {
  const frame = useRef<THREE.Group>(null);
  const left = useRef<THREE.Mesh>(null);
  const right = useRef<THREE.Mesh>(null);
  const bar = useRef<THREE.Mesh>(null);
  const net = useRef<THREE.Mesh>(null);
  const sides = useRef<THREE.Group>(null);
  const base = useRef<THREE.Mesh>(null);
  const leds = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);

  const netMap = useMemo(() => netTexture(), []);
  const sideMap = useMemo(() => netTexture(), []);
  const glow = useMemo(() => glowTexture(), []);
  const sheet = useMemo(() => new THREE.PlaneGeometry(1, 1, 26, 20), []);
  const confetti = useMemo(() => new Confetti(240), []);
  const rings = useMemo(() => new Rings(6), []);
  const white = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, emissive: '#8fb4ff', emissiveIntensity: 0.18 }), []);
  const led = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), []);
  const tint = useMemo(() => new THREE.Color(), []);
  const seen = useRef(0);
  const live = useRef<WallHit | null>(null);
  const won = useRef(-100);
  useEffect(
    () => () => {
      [netMap, sideMap, glow, sheet, white, led].forEach((d) => d.dispose());
      confetti.dispose();
      rings.dispose();
    },
    [netMap, sideMap, glow, sheet, white, led, confetti, rings],
  );

  useFrame(() => {
    const now = performance.now() / 1000;
    const s = input.current;
    const { mouth } = s;
    if (mouth.w <= 0) return;
    const l = mouth.x - mouth.w / 2 - 0.2;
    const r = mouth.x + mouth.w / 2 + 0.2;
    const top = mouth.y + mouth.h / 2 + 0.2;
    const low = mouth.y - mouth.h / 2 - 0.1;
    const bottom = wallBottom(s.tall);

    for (const hit of s.hits) {
      if (hit.id <= seen.current || now < hit.at) continue;
      seen.current = hit.id;
      live.current = hit;
      rings.fire(now, hit.x, hit.y, WALL_Z + 0.1, hit.kind === 'off' ? FX.red : hit.color, 3.4, 0.6);
      confetti.fire(now, hit.x, hit.y, WALL_Z + 0.4, hit.kind === 'off' ? { count: 16, speed: 4, life: 0.7, size: 0.1, colors: ['#ffffff', FX.red] } : { count: 46, speed: 7, up: 2, colors: [hit.color, '#ffffff', FX.gold] });
      if (hit.kind === 'win') {
        won.current = now + 0.4;
        for (const x of [l, r]) confetti.fire(now, x, top, WALL_Z + 0.5, { count: 80, speed: 9, up: 6, life: 2.8, size: 0.2 });
      }
      stageBurst(1.6);
    }

    const hit = live.current;
    const since = hit ? now - hit.at : 99;
    const shake = since < 0.6 ? Math.exp(-since * 8) * Math.sin(since * 48) * (hit?.kind === 'win' ? 0.12 : 0.06) : 0;
    if (frame.current) frame.current.position.set(shake, 0, 0);
    const post = (m: THREE.Mesh | null, x: number) => {
      if (!m) return;
      m.position.set(x, top / 2, WALL_Z);
      m.scale.set(1, top, 1);
    };
    post(left.current, l);
    post(right.current, r);
    if (bar.current) {
      bar.current.position.set(mouth.x, top, WALL_Z);
      bar.current.scale.set(1, r - l, 1);
    }
    const h = top - low;
    if (net.current) {
      net.current.position.set(mouth.x, low + h / 2, WALL_Z - DEPTH);
      net.current.scale.set(r - l, h, 1);
      netMap.repeat.set(Math.round((r - l) * 2.2), Math.round(h * 2.2));
      const pos = sheet.getAttribute('position') as THREE.BufferAttribute;
      // The net gives where the ball goes in and swings back.
      const pull = hit && hit.kind !== 'off' && since < 1.6 ? 1.7 * Math.exp(-since * 3.2) * Math.cos(since * 11) : 0;
      if (pull !== 0 || sheet.userData.moved) {
        sheet.userData.moved = pull !== 0;
        for (let i = 0; i < pos.count; i += 1) {
          const dx = pos.getX(i) * (r - l) + mouth.x - (hit?.x ?? 0);
          const dy = pos.getY(i) * h + low + h / 2 - (hit?.y ?? 0);
          pos.setZ(i, -pull * Math.exp(-(dx * dx + dy * dy) / 5));
        }
        pos.needsUpdate = true;
      }
    }
    sideMap.repeat.set(5, Math.round(h * 2.2));
    sides.current?.children.forEach((c, i) => {
      c.position.set(i === 0 ? l : r, low + h / 2, WALL_Z - DEPTH / 2);
      c.scale.set(DEPTH, h, 1);
    });
    if (base.current) {
      base.current.position.set(0, bottom / 2 - 0.05, WALL_Z - 0.6);
      base.current.scale.set(WALL_W + 0.6, Math.max(0.2, bottom - 0.2), 1.2);
    }
    // The plinth's light strips: whoever is to move, gold after a win, beating in the last seconds.
    const gold = now > won.current && now < won.current + 8;
    tint.set(gold ? FX.gold : s.turn ?? '#5d7190');
    const beat = s.tense ? 0.45 + 0.55 * Math.abs(Math.sin(now * 6)) : gold ? 0.6 + 0.4 * Math.sin(now * 9) : 0.85;
    led.color.copy(tint).multiplyScalar(beat);
    leds.current?.children.forEach((c, i) => {
      c.position.set(0, i === 0 ? bottom - 0.12 : 0.12, WALL_Z + 0.02);
    });
    if (halo.current) {
      halo.current.position.set(mouth.x, mouth.y, WALL_Z - DEPTH - 0.4);
      halo.current.scale.set((r - l) * 2, h * 1.9, 1);
      const m = halo.current.material as THREE.MeshBasicMaterial;
      m.color.copy(tint);
      m.opacity = (gold ? 0.5 : 0.22) * beat;
    }
    if (s.tense) stageBurst(0.1);
    confetti.step(now);
    rings.step(now);
  });

  return (
    <>
      <mesh ref={halo}>
        <planeGeometry />
        <meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <group ref={frame}>
        <mesh ref={left} material={white}><cylinderGeometry args={[0.15, 0.15, 1, 18]} /></mesh>
        <mesh ref={right} material={white}><cylinderGeometry args={[0.15, 0.15, 1, 18]} /></mesh>
        <mesh ref={bar} material={white} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.15, 0.15, 1, 18]} /></mesh>
        <mesh ref={net} geometry={sheet}>
          <meshBasicMaterial map={netMap} transparent opacity={0.55} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <group ref={sides}>
          {[0, 1].map((i) => (
            <mesh key={i} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry />
              <meshBasicMaterial map={sideMap} transparent opacity={0.4} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      </group>
      <mesh ref={base} castShadow>
        <boxGeometry />
        <meshStandardMaterial color="#0c1a33" roughness={0.6} metalness={0.2} />
      </mesh>
      <group ref={leds}>
        {[0, 1].map((i) => (
          <mesh key={i} material={led}><boxGeometry args={[WALL_W + 0.4, 0.1, 0.06]} /></mesh>
        ))}
      </group>
      <primitive object={confetti.mesh} />
      <primitive object={rings.group} />
    </>
  );
}
