"use client";

/** The measuring rail: a needle that hunts up and down it while the guesses are open, then runs to the answer in gold. */

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ShowScene from "@/features/stage/set/ShowScene";
import { FX } from "@/features/stage/set/fx";
import { clamp01, easeInOut } from "@/features/stage/set/fx.ease";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { SCALE_HALF, SCALE_Y, SWEEP_S, needleClock } from "./ClosestSetPins";
import type { ClosestSetView } from "./closest.view";

const TICKS = 41;

export default function ClosestSetScene({ state }: { state: RefObject<ShowState<ClosestSetView>> }) {
  const rig = useRef<THREE.Group>(null);
  const needle = useRef<THREE.Group>(null);
  const ticks = useRef<THREE.Group>(null);
  const x = useRef(0);
  const run = useRef({ at: -1, from: 0 });
  const tone = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    const to = needleClock.to;
    if (to === null) {
      // Nobody knows yet: the needle hunts (it never leans towards the answer).
      x.current = s.reduced ? 0 : Math.sin(now * 1.3) * SCALE_HALF * 0.96;
    } else {
      if (run.current.at !== needleClock.at) run.current = { at: needleClock.at, from: x.current };
      const k = s.reduced ? 1 : easeInOut(clamp01((now - needleClock.at) / SWEEP_S));
      x.current = run.current.from + (-SCALE_HALF + to * SCALE_HALF * 2 - run.current.from) * k;
      if (k < 1) stageBurst(0.2);
    }
    if (needle.current) {
      needle.current.position.x = x.current;
      needle.current.children.forEach((c) => ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(to === null ? "#9db4e6" : FX.gold));
    }
    ticks.current?.children.forEach((t, i) => {
      const near = clamp01(1 - Math.abs(t.position.x - x.current) / 0.55);
      tone.set(to === null ? "#5f7fc4" : FX.gold);
      const m = (t as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.color.set(i % 10 === 0 ? "#ffffff" : "#54698f").lerp(tone, near);
      t.scale.y = 1 + near * 0.7;
    });
    if (rig.current) rig.current.position.x = SHOW.x + (s.reduced ? 0 : jolt(now, s.hits));
  });
  return (
    <ShowScene state={state}>
      <group ref={rig} position={[SHOW.x, 0, SHOW.z]}>
        <mesh position={[0, 5.75, 0]}><boxGeometry args={[5.5, 2.25, 0.5]} /><meshStandardMaterial color="#0d1a38" roughness={0.45} metalness={0.4} /></mesh>
        {[-1, 1].map((e) => <mesh key={e} position={[0, 5.75 + e * 1.16, 0.06]}><boxGeometry args={[5.6, 0.1, 0.56]} /><meshBasicMaterial color={FX.gold} toneMapped={false} /></mesh>)}
        <mesh position={[0, SCALE_Y + 0.3, 0]}><boxGeometry args={[SCALE_HALF * 2 + 0.7, 1.15, 0.4]} /><meshStandardMaterial color="#1a2f5e" roughness={0.45} metalness={0.35} /></mesh>
        <group ref={ticks}>
          {Array.from({ length: TICKS }, (_, i) => {
            const h = i % 10 === 0 ? 0.6 : i % 5 === 0 ? 0.42 : 0.26;
            return <mesh key={i} position={[-SCALE_HALF + (i / (TICKS - 1)) * SCALE_HALF * 2, SCALE_Y + 0.28, 0.23]}><boxGeometry args={[i % 10 === 0 ? 0.07 : 0.04, h, 0.04]} /><meshBasicMaterial toneMapped={false} /></mesh>;
          })}
        </group>
        <group ref={needle} position={[0, 0, 0.36]}>
          <mesh position={[0, SCALE_Y + 0.4, 0]}><boxGeometry args={[0.12, 1.35, 0.1]} /><meshBasicMaterial toneMapped={false} /></mesh>
          <mesh position={[0, SCALE_Y + 1.1, 0]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.26, 0.42, 4]} /><meshBasicMaterial toneMapped={false} /></mesh>
        </group>
        {[-1, 1].map((e) => <mesh key={e} position={[e * 2.2, 1.7, -0.2]}><boxGeometry args={[0.28, 2.9, 0.28]} /><meshStandardMaterial color="#16243f" roughness={0.5} metalness={0.4} /></mesh>)}
      </group>
    </ShowScene>
  );
}
