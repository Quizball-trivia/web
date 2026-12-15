"use client";

/** The giant dartboard on the show set. Its rim turns gold while whoever is to throw can finish the leg. */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ShowScene from "@/features/stage/set/ShowScene";
import { FX } from "@/features/stage/set/fx";
import { SHOW, SHOW_RIVAL, SHOW_YOU, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { boardTexture } from "./D501Scene";
import { DISC_R } from "./D501SetPins";
import type { D501View } from "./d501.view";

/** The most one throw can take off: from here the leg can be won. */
const CHECKOUT_MAX = 180;

export default function D501SetScene({ state }: { state: RefObject<ShowState<D501View>> }) {
  const face = useMemo(() => boardTexture(), []);
  const board = useRef<THREE.Group>(null);
  const rim = useRef<THREE.Mesh>(null);
  const tint = useMemo(() => new THREE.Color(), []);
  useEffect(() => () => face.dispose(), [face]);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    const turn = s.turn;
    const left = turn === null ? Infinity : s.view.seats[s.order[turn]]?.remaining ?? Infinity;
    const onFinish = left > 0 && left <= CHECKOUT_MAX;
    tint.set(onFinish ? FX.gold : turn === null ? "#5d7190" : turn === 0 ? SHOW_YOU : SHOW_RIVAL);
    if (onFinish && !s.reduced) { tint.multiplyScalar(0.65 + 0.35 * Math.sin(now * 5)); stageBurst(0.1); }
    if (rim.current) (rim.current.material as THREE.MeshBasicMaterial).color.copy(tint);
    if (board.current) {
      const hit = s.hits[s.hits.length - 1];
      const t = hit ? now - hit.at : -1;
      const push = !s.reduced && t > 0 && t < 1.2 ? Math.exp(-t * 4.5) * Math.cos(t * 16) * 0.16 : 0;
      board.current.rotation.set(hit ? -((hit.y - SHOW.y) / DISC_R) * push : 0, hit ? (hit.x / DISC_R) * push : 0, 0);
      board.current.position.z = SHOW.z - Math.abs(push);
    }
  });
  return (
    <ShowScene state={state}>
      <group ref={board} position={[SHOW.x, SHOW.y, SHOW.z]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.3]}><cylinderGeometry args={[DISC_R * 1.2, DISC_R * 1.2, 0.4, 64]} /><meshStandardMaterial color="#0a1020" roughness={0.7} /></mesh>
        <mesh ref={rim} position={[0, 0, -0.08]}><ringGeometry args={[DISC_R * 1.1, DISC_R * 1.19, 72]} /><meshBasicMaterial toneMapped={false} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.05]}><cylinderGeometry args={[DISC_R, DISC_R, 0.2, 64]} /><meshStandardMaterial color="#111820" /></mesh>
        <mesh position={[0, 0, 0.06]}><circleGeometry args={[DISC_R, 72]} /><meshBasicMaterial map={face} toneMapped={false} /></mesh>
      </group>
      <mesh position={[0, 1.1, SHOW.z - 0.5]}><boxGeometry args={[0.7, 2, 0.4]} /><meshStandardMaterial color="#16243f" roughness={0.5} metalness={0.4} /></mesh>
    </ShowScene>
  );
}
