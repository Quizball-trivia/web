'use client';

/** The show set in 3D, around whatever a game stands in the middle of it. */

import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { stageBurst } from '../stageExtras';
import { Confetti, FX, Rings, beamTexture, glowTexture } from './fx';
import { SHOW, SHOW_RIVAL, SHOW_YOU, jolt, type ShowState } from './show';

const TOWER_X = 5.35;
const TOWER_H = 7.4;
const TOWER_Z = -1.9;
const TONES = [SHOW_YOU, SHOW_RIVAL];
const BEAMS = [-3.6, -1.3, 1.3, 3.6];
const CLOCK_W = 5.4;

export default function ShowScene({ state, open = false, children }: { state: RefObject<ShowState<unknown>>; /** No platform: the game's floor is the grass. */ open?: boolean; children?: ReactNode }) {
  const beams = useRef<THREE.Group>(null);
  const fills = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const clock = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  const centre = useRef<THREE.Group>(null);
  const beam = useMemo(() => beamTexture(), []);
  const glow = useMemo(() => glowTexture(), []);
  const confetti = useMemo(() => new Confetti(260), []);
  const rings = useMemo(() => new Rings(8), []);
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: '#16243f', roughness: 0.45, metalness: 0.5 }), []);
  const c = useMemo(() => ({ turn: new THREE.Color('#5d7190'), to: new THREE.Color(), gold: new THREE.Color(FX.gold) }), []);
  // By hit, not up to a hit: two balls in the air need not land in the order they were struck.
  const seen = useRef(new Set<number>());
  const party = useRef(-100);
  const levels = useRef([0, 0]);
  const last = useRef(0);
  useEffect(() => () => {
    [beam, glow, steel].forEach((d) => d.dispose());
    confetti.dispose();
    rings.dispose();
  }, [beam, glow, steel, confetti, rings]);

  useFrame(() => {
    const now = performance.now() / 1000;
    const dt = Math.min(0.1, now - last.current);
    last.current = now;
    const s = state.current;
    for (const hit of s.hits) {
      if (now < hit.at || seen.current.has(hit.id)) continue;
      seen.current.add(hit.id);
      // Landed before this scene was up: long over.
      if (now - hit.at > 1.5) continue;
      const off = hit.kind === 'off';
      const big = hit.kind === 'big' || hit.kind === 'win';
      rings.fire(now, hit.x, hit.y, hit.z + 0.25, off ? FX.red : hit.color, big ? 5 : 2.6, big ? 0.9 : 0.6);
      if (big) rings.fire(now + 0.12, hit.x, hit.y, hit.z + 0.3, FX.gold, 7, 1);
      if (!s.reduced) {
        confetti.fire(now, hit.x, hit.y, hit.z + 0.5, off ? { count: 14, speed: 4, life: 0.7, size: 0.1, colors: ['#ffffff', FX.red] } : { count: big ? 80 : 30, speed: big ? 9 : 6, colors: [hit.color, '#ffffff', FX.gold] });
        if (big) for (const side of [-1, 1]) confetti.fire(now, side * TOWER_X, TOWER_H, TOWER_Z + 0.5, { count: hit.kind === 'win' ? 70 : 34, speed: 8, up: 4, life: 2.6, size: 0.2 });
      }
      if (big) party.current = now;
      stageBurst(1.8);
    }
    const gold = now - party.current < 2.6;
    const left = s.clock ? s.clock.ends - performance.now() : 0;
    const tense = s.clock !== null && left > 0 && left < 5000;
    c.to.set(gold ? FX.gold : tense ? FX.red : s.turn === null ? '#8fb4ff' : TONES[s.turn] ?? SHOW_RIVAL);
    c.turn.lerp(c.to, s.reduced ? 1 : Math.min(1, dt * 7));
    const beat = s.reduced ? 1 : tense ? 0.55 + 0.45 * Math.abs(Math.sin(now * 6)) : 1;

    beams.current?.children.forEach((g, i) => {
      const lean = s.turn === null ? 0 : s.turn === 0 ? -0.22 : 0.22;
      const swing = gold && !s.reduced ? Math.sin(now * 5 + i * 1.4) * 0.4 : (1.5 - i) * 0.13 + lean;
      g.rotation.z += (swing - g.rotation.z) * (s.reduced ? 1 : Math.min(1, dt * 5));
      const m = (g.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.color.copy(c.turn);
      m.opacity = (gold ? 0.5 : 0.24) * beat;
    });
    s.plates.forEach((p, i) => {
      const goal = Math.min(1, Math.max(0, p.share));
      levels.current[i] += (goal - levels.current[i]) * (s.reduced ? 1 : Math.min(1, dt * 4));
      const fill = fills.current?.children[i];
      if (!fill) return;
      const h = Math.max(0.02, levels.current[i]) * (TOWER_H - 0.5);
      fill.scale.y = h;
      fill.position.y = 0.25 + h / 2;
      if (Math.abs(goal - levels.current[i]) > 0.005) stageBurst(0.2);
    });
    if (ring.current) (ring.current.material as THREE.MeshBasicMaterial).color.copy(c.turn).multiplyScalar(beat);
    if (halo.current) {
      const m = halo.current.material as THREE.MeshBasicMaterial;
      m.color.copy(c.turn);
      m.opacity = (gold ? 0.55 : 0.26) * beat;
    }
    if (centre.current) centre.current.position.x = s.reduced ? 0 : jolt(now, s.hits);
    if (clock.current) {
      clock.current.visible = s.clock !== null && left > 0;
      if (s.clock && left > 0) {
        clock.current.scale.x = Math.max(0.001, Math.min(1, left / s.clock.total)) * CLOCK_W;
        (clock.current.material as THREE.MeshBasicMaterial).color.copy(tense ? c.to : c.gold).multiplyScalar(beat);
        // The strip runs down at the scene's idle rate; only the last seconds are worth full speed.
        if (tense && !s.reduced) stageBurst(0.1);
      }
    }
    if (c.turn.getHex() !== c.to.getHex()) stageBurst(0.1);
    confetti.step(now);
    rings.step(now);
  });

  return (
    <>
      <mesh ref={halo} position={[0, SHOW.y, -3]} scale={[13, 10, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      {[-1, 1].map((side, i) => (
        <group key={side} position={[side * TOWER_X, 0, TOWER_Z]}>
          <mesh position={[0, TOWER_H / 2, 0]} material={steel}><boxGeometry args={[0.62, TOWER_H, 0.6]} /></mesh>
          <mesh position={[0, TOWER_H / 2, 0.31]}><boxGeometry args={[0.36, TOWER_H - 0.5, 0.04]} /><meshBasicMaterial color={i === 0 ? '#12300a' : '#0b2c44'} /></mesh>
        </group>
      ))}
      <group ref={fills}>
        {[-1, 1].map((side, i) => (
          <mesh key={side} position={[side * TOWER_X, 0.3, TOWER_Z + 0.35]}><boxGeometry args={[0.36, 1, 0.05]} /><meshBasicMaterial color={TONES[i]} toneMapped={false} /></mesh>
        ))}
      </group>
      <mesh position={[0, TOWER_H + 0.2, TOWER_Z]} material={steel}><boxGeometry args={[TOWER_X * 2 + 0.62, 0.5, 0.6]} /></mesh>
      <group ref={beams}>
        {BEAMS.map((x) => (
          <group key={x} position={[x, TOWER_H, TOWER_Z + 0.4]}>
            <mesh position={[0, -3.6, 0]}><planeGeometry args={[1.7, 7.2]} /><meshBasicMaterial map={beam} transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} /></mesh>
            <mesh material={steel}><cylinderGeometry args={[0.16, 0.26, 0.4, 14]} /></mesh>
          </group>
        ))}
      </group>
      {!open && (
        <>
          <mesh position={[0, 0.16, SHOW.z]} material={steel}><cylinderGeometry args={[3, 3.15, 0.32, 56]} /></mesh>
          <mesh ref={ring} position={[0, 0.33, SHOW.z]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[2.78, 2.98, 64]} /><meshBasicMaterial toneMapped={false} /></mesh>
          <mesh position={[0, 1.02, SHOW.z + 0.5]} material={steel}><boxGeometry args={[CLOCK_W + 0.24, 0.34, 0.14]} /></mesh>
          <mesh ref={clock} position={[0, 1.02, SHOW.z + 0.6]}><boxGeometry args={[1, 0.18, 0.06]} /><meshBasicMaterial toneMapped={false} /></mesh>
        </>
      )}
      <group ref={centre}>{children}</group>
      <primitive object={confetti.mesh} />
      <primitive object={rings.group} />
    </>
  );
}
