"use client";

/** The five podiums: lit while the card is open, then green under the truth and red under the fake, which sinks. */

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ShowScene from "@/features/stage/set/ShowScene";
import { FX } from "@/features/stage/set/fx";
import { clamp01 } from "@/features/stage/set/fx.ease";
import { SHOW, type ShowState } from "@/features/stage/set/show";
import { oddClock, podPoint } from "./OddSetPins";
import type { DatoFalsoServerView } from "./datoFalso.server";

const PODS = 5;
const POD_H = 2;

export default function OddSetScene({ state }: { state: RefObject<ShowState<DatoFalsoServerView>> }) {
  const pods = useRef<THREE.Group>(null);
  const tone = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    const shown = oddClock.fake >= 0;
    pods.current?.children.forEach((pod, i) => {
      const fake = i === oddClock.fake;
      const k = fake ? (s.reduced ? 1 : clamp01((now - oddClock.fall) / 0.8)) : 0;
      pod.position.y = -k * k * 1.3;
      const gone = !shown && s.view.mine.removed.includes(i);
      tone.set(shown ? (fake ? FX.red : FX.green) : gone ? "#24304a" : FX.gold);
      ((pod.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.lerp(tone, s.reduced ? 1 : 0.2);
    });
  });
  return (
    <ShowScene state={state}>
      <group ref={pods}>
        {Array.from({ length: PODS }, (_, i) => (
          <group key={i} position={[0, 0, 0]}>
            <mesh position={[podPoint(i).x, 0.3 + POD_H / 2, SHOW.z]}><boxGeometry args={[1.12, POD_H, 0.9]} /><meshStandardMaterial color="#1d3157" roughness={0.4} metalness={0.5} /></mesh>
            <mesh position={[podPoint(i).x, 0.3 + POD_H, SHOW.z + 0.02]}><boxGeometry args={[1.2, 0.12, 0.98]} /><meshBasicMaterial toneMapped={false} /></mesh>
          </group>
        ))}
      </group>
    </ShowScene>
  );
}
