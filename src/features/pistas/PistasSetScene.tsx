"use client";

/** The mystery card's gold frame, and the arch of prize lamps over it: one goes out with every clue. */

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { PistasDuelView } from "@/features/duel/duel.views";
import ShowScene from "@/features/stage/set/ShowScene";
import { FX, slab } from "@/features/stage/set/fx";
import { SHOW, type ShowState } from "@/features/stage/set/show";
import { CARD_H, CARD_W, cardYaw } from "./PistasSetPins";

const LAMPS = 10;

export default function PistasSetScene({ state }: { state: RefObject<ShowState<PistasDuelView>> }) {
  const card = useRef<THREE.Mesh>(null);
  const lamps = useRef<THREE.Group>(null);
  const geo = useMemo(() => slab(CARD_W + 0.05, CARD_H + 0.05, 0.22, 0.32), []);
  const on = useMemo(() => new THREE.Color(FX.gold), []);
  const off = useMemo(() => new THREE.Color("#2a3550"), []);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    if (card.current) card.current.rotation.y = cardYaw(now, s.reduced);
    const lit = s.view.settled ? s.view.settled.points : s.view.pointsInPlay;
    lamps.current?.children.forEach((lamp, i) => {
      const m = (lamp as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.color.lerp(i < lit ? on : off, s.reduced ? 1 : 0.2);
      lamp.scale.setScalar(i === lit - 1 ? 1.35 : 1);
    });
  });
  return (
    <ShowScene state={state}>
      <mesh ref={card} geometry={geo} position={[SHOW.x, SHOW.y, SHOW.z]} castShadow><meshStandardMaterial color="#d8a400" metalness={0.75} roughness={0.28} /></mesh>
      <group ref={lamps} position={[SHOW.x, SHOW.y, SHOW.z - 0.3]}>
        {Array.from({ length: LAMPS }, (_, i) => {
          const a = Math.PI * (1.08 - (i / (LAMPS - 1)) * 1.16);
          // Round the card's corners, not through them.
          const r = (Math.abs(Math.cos(a) / 2.05) ** 5 + Math.abs(Math.sin(a) / 2.75) ** 5) ** -0.2;
          return <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0]}><sphereGeometry args={[0.17, 16, 12]} /><meshBasicMaterial toneMapped={false} /></mesh>;
        })}
      </group>
    </ShowScene>
  );
}
