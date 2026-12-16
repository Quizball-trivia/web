"use client";

/** The ten-floor tower. A name found sends a light up to its floor, which slides out and stays lit in its finder's colour. */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ShowScene from "@/features/stage/set/ShowScene";
import { FX, slab } from "@/features/stage/set/fx";
import { clamp01 } from "@/features/stage/set/fx.ease";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { FLOOR_PITCH, FLOOR_W, floorPoint, towerClock } from "./TowerSetPins";
import type { TenableView } from "./tenable.view";

const RUN_S = 0.6;

export default function TowerSetScene({ state }: { state: RefObject<ShowState<TenableView>> }) {
  const tower = useRef<THREE.Group>(null);
  const floors = useRef<THREE.Group>(null);
  const geo = useMemo(() => slab(FLOOR_W, FLOOR_PITCH - 0.1, 0.7, 0.14), []);
  const tone = useMemo(() => new THREE.Color(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    const run = (now - towerClock.lit) / RUN_S;
    floors.current?.children.forEach((floor, i) => {
      const rank = i + 1;
      const slot = s.view.phase === "intro" ? undefined : s.view.slots[i];
      const found = !!slot?.name && !slot.missed;
      const mine = found && s.order.indexOf(slot!.by ?? -1) === 0;
      const fresh = towerClock.rank === rank;
      // The light climbs from the ground floor and stops where the name belongs.
      const pass = !s.reduced && run >= 0 && run < 1 ? 10 - run * (11 - towerClock.rank) : -1;
      const passing = pass >= 0 && Math.abs(pass - rank) < 0.8 && rank >= towerClock.rank;
      const lit = found && (!fresh || run >= 1 || s.reduced);
      tone.set(passing ? FX.gold : lit ? (mine ? "#3f9a00" : "#1370b8") : slot?.missed ? "#3a4157" : (rank % 2 ? "#27427e" : "#1f3668"));
      const m = (floor as THREE.Mesh).material as THREE.MeshStandardMaterial;
      m.color.lerp(tone, s.reduced || passing ? 1 : 0.2);
      m.emissive.copy(m.color).multiplyScalar(passing ? 0.8 : lit ? 0.35 : 0.22);
      const out = lit ? 0.16 + (fresh && !s.reduced ? Math.max(0, 1 - (run - 1) * 1.2) * 0.35 * clamp01(run) : 0) : 0;
      floor.position.z += (SHOW.z + out - floor.position.z) * (s.reduced ? 1 : 0.25);
    });
    if (tower.current) tower.current.position.x = s.reduced ? 0 : jolt(now, s.hits);
  });
  const top = floorPoint(1).y;
  const bottom = floorPoint(10).y;
  return (
    <ShowScene state={state}>
      <group ref={tower}>
        <mesh position={[SHOW.x, (top + bottom) / 2, SHOW.z - 0.5]}><boxGeometry args={[FLOOR_W + 0.35, top - bottom + FLOOR_PITCH + 0.3, 0.3]} /><meshStandardMaterial color="#0c1730" roughness={0.5} metalness={0.5} /></mesh>
        <group ref={floors}>
          {Array.from({ length: 10 }, (_, i) => <mesh key={i} geometry={geo} position={[SHOW.x, floorPoint(i + 1).y, SHOW.z]}><meshStandardMaterial roughness={0.35} metalness={0.3} /></mesh>)}
        </group>
        <mesh position={[SHOW.x, top + 0.55, SHOW.z - 0.1]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.34, 0.34, 0.34]} /><meshBasicMaterial color={FX.gold} toneMapped={false} /></mesh>
      </group>
    </ShowScene>
  );
}
