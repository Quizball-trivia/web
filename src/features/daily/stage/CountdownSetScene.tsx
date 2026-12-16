"use client";

/** The studio clock over a wall of eight tiles: the ring empties with the round, and a tile lights where an answer lands. */

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ShowScene from "@/features/stage/set/ShowScene";
import { FX, slab } from "@/features/stage/set/fx";
import { clamp01 } from "@/features/stage/set/fx.ease";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { CLOCK, TILES, tileClock, tilePoint, type CountdownSetView } from "./CountdownSetPins";

const MARKS = 30;

export default function CountdownSetScene({ state }: { state: RefObject<ShowState<CountdownSetView>> }) {
  const rig = useRef<THREE.Group>(null);
  const marks = useRef<THREE.Group>(null);
  const tiles = useRef<THREE.Group>(null);
  const geo = useMemo(() => slab(2.7, 0.64, 0.4, 0.14), []);
  const tone = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    const left = s.clock ? clamp01((s.clock.ends - performance.now()) / Math.max(1, s.view.total * 1000)) : clamp01(s.view.seconds / Math.max(1, s.view.total));
    const hurry = s.view.seconds <= 10;
    marks.current?.children.forEach((m, i) => {
      ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set((i + 0.5) / MARKS < left ? (hurry ? FX.red : FX.gold) : "#2b3c63");
    });
    tiles.current?.children.forEach((t, i) => {
      const filled = s.view.found.length > i;
      const flash = s.reduced ? 0 : clamp01(1 - (now - tileClock.lit[i]) / 0.7);
      // The newest answer on this tile says whose it is.
      const newest = filled ? i + Math.floor((s.view.found.length - 1 - i) / TILES) * TILES : -1;
      tone.set(!filled ? "#24407c" : s.view.by?.[newest] === 1 ? "#1645ff" : "#3f9a00");
      const m = (t as THREE.Mesh).material as THREE.MeshStandardMaterial;
      m.color.lerp(tone, s.reduced ? 1 : 0.25);
      m.emissive.copy(m.color).multiplyScalar(0.25 + flash * 1.4);
      t.position.z = SHOW.z - flash * 0.3;
    });
    if (rig.current) rig.current.position.x = s.reduced ? 0 : jolt(now, s.hits);
  });
  return (
    <ShowScene state={state}>
      <group ref={rig}>
        <mesh position={[CLOCK.x, CLOCK.y, SHOW.z - 0.1]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[CLOCK.r, CLOCK.r, 0.5, 56]} /><meshStandardMaterial color="#0d1a38" roughness={0.45} metalness={0.45} /></mesh>
        <group ref={marks}>
          {Array.from({ length: MARKS }, (_, i) => {
            // Empties clockwise from the top.
            const a = Math.PI / 2 + ((i + 0.5) / MARKS) * Math.PI * 2;
            return <mesh key={i} position={[CLOCK.x + Math.cos(a) * CLOCK.r * 0.87, CLOCK.y + Math.sin(a) * CLOCK.r * 0.87, SHOW.z + 0.18]} rotation={[0, 0, a]}><boxGeometry args={[0.24, 0.13, 0.06]} /><meshBasicMaterial toneMapped={false} /></mesh>;
          })}
        </group>
        <mesh position={[SHOW.x, 2.64, SHOW.z - 0.35]}><boxGeometry args={[5.95, 3.15, 0.3]} /><meshStandardMaterial color="#0c1730" roughness={0.5} metalness={0.5} /></mesh>
        <group ref={tiles}>
          {Array.from({ length: TILES }, (_, i) => <mesh key={i} geometry={geo} position={[tilePoint(i).x, tilePoint(i).y, SHOW.z]}><meshStandardMaterial roughness={0.35} metalness={0.3} /></mesh>)}
        </group>
      </group>
    </ShowScene>
  );
}
