"use client";

/** The five podiums: lit while the card is open, then green under the truth and red under the fake, which sinks. */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ShowScene from "@/features/stage/set/ShowScene";
import { FX, mergeParts, slab } from "@/features/stage/set/fx";
import { clamp01 } from "@/features/stage/set/fx.ease";
import { SHOW, type ShowState } from "@/features/stage/set/show";
import { oddClock, podPoint } from "./OddSetPins";
import type { DatoFalsoServerView } from "./datoFalso.server";

const PODS = 5;
const BODY_Y = 1.31;
const FRONT = 0.41;

/** One podium's parts by material, shared by all five (each podium is four draw calls). */
function podParts() {
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  return {
    body: slab(0.9, 1.6, 0.7, 0.08).translate(0, BODY_Y, 0),
    steel: mergeParts([box(1.14, 0.14, 0.98, 0, 0.37, 0), box(1.1, 0.08, 0.9, 0, 2.22, 0)]),
    panel: box(0.66, 0.6, 0.02, 0, 1.74, FRONT),
    // The foot's edge, both front corners, the ring lamp, the bar under it and the top the card stands on.
    lit: mergeParts([
      box(1.08, 0.03, 0.92, 0, 0.45, 0),
      box(0.04, 1.5, 0.04, -0.47, BODY_Y, FRONT - 0.02),
      box(0.04, 1.5, 0.04, 0.47, BODY_Y, FRONT - 0.02),
      new THREE.RingGeometry(0.13, 0.18, 32).translate(0, 1.74, FRONT + 0.015),
      box(0.66, 0.05, 0.02, 0, 1.38, FRONT + 0.01),
      box(1.18, 0.1, 0.98, 0, 2.31, 0.02),
    ]),
  };
}

export default function OddSetScene({ state }: { state: RefObject<ShowState<DatoFalsoServerView>> }) {
  const pods = useRef<THREE.Group>(null);
  const lit = useRef<(THREE.Mesh | null)[]>([]);
  const tone = useMemo(() => new THREE.Color(), []);
  const parts = useMemo(() => podParts(), []);
  const shell = useMemo(() => new THREE.MeshStandardMaterial({ color: "#121d38", roughness: 0.35, metalness: 0.5 }), []);
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a4866", roughness: 0.28, metalness: 0.85 }), []);
  const inset = useMemo(() => new THREE.MeshStandardMaterial({ color: "#070d1c", roughness: 0.2, metalness: 0.4 }), []);
  useEffect(() => () => {
    Object.values(parts).forEach((g) => g.dispose());
    shell.dispose(); steel.dispose(); inset.dispose();
  }, [parts, shell, steel, inset]);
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
      const mesh = lit.current[i];
      if (mesh) (mesh.material as THREE.MeshBasicMaterial).color.lerp(tone, s.reduced ? 1 : 0.2);
    });
  });
  return (
    <ShowScene state={state}>
      <group ref={pods}>
        {Array.from({ length: PODS }, (_, i) => (
          <group key={i}>
            <group position={[podPoint(i).x, 0, SHOW.z]}>
              <mesh geometry={parts.steel} material={steel} />
              <mesh geometry={parts.body} material={shell} />
              <mesh geometry={parts.panel} material={inset} />
              <mesh ref={(m) => { lit.current[i] = m; }} geometry={parts.lit}><meshBasicMaterial toneMapped={false} /></mesh>
            </group>
          </group>
        ))}
      </group>
    </ShowScene>
  );
}
