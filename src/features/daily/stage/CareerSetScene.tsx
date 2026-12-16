"use client";

/** The road of a career: a line of light running from crest to crest and, once the player is known, on up to the card. */

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ShowScene from "@/features/stage/set/ShowScene";
import { FX } from "@/features/stage/set/fx";
import { clamp01 } from "@/features/stage/set/fx.ease";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { ROAD_STEP_S, roadClock, roadPoints, type CareerSetView } from "./CareerSetPins";

const MAX = 20;

export default function CareerSetScene({ state }: { state: RefObject<ShowState<CareerSetView>> }) {
  const rig = useRef<THREE.Group>(null);
  const road = useRef<THREE.Group>(null);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    const points = roadPoints(s.view.clubs.length);
    road.current?.children.forEach((line, i) => {
      const a = points[i];
      const b = points[i + 1];
      line.visible = !!a && !!b;
      if (!a || !b) return;
      const k = s.reduced ? 1 : clamp01((now - roadClock.at - (i + 0.6) * ROAD_STEP_S) / ROAD_STEP_S);
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      line.position.set(a.x + ((b.x - a.x) * k) / 2, a.y + ((b.y - a.y) * k) / 2, SHOW.z + 0.1);
      line.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      line.scale.x = Math.max(0.001, length * k);
      // A pulse runs along the road in the order the clubs were played for.
      const pulse = s.reduced ? 0 : clamp01(1 - Math.abs(((now * 2.2) % (points.length + 1)) - i) * 1.4);
      const m = (line as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.color.set(s.view.answer === null ? FX.gold : s.view.correct ? FX.green : s.view.rival ? "#4f7bff" : FX.red).lerp(WHITE, pulse * 0.75);
    });
    if (rig.current) rig.current.position.x = s.reduced ? 0 : jolt(now, s.hits);
  });
  return (
    <ShowScene state={state}>
      <group ref={rig}>
        <mesh position={[SHOW.x, 3.2, SHOW.z - 0.3]}><boxGeometry args={[6.2, 3.9, 0.3]} /><meshStandardMaterial color="#14284f" roughness={0.5} metalness={0.4} /></mesh>
        {[-1, 1].map((e) => <mesh key={e} position={[SHOW.x, 3.2 + e * 1.98, SHOW.z - 0.25]}><boxGeometry args={[6.3, 0.08, 0.36]} /><meshBasicMaterial color={FX.gold} toneMapped={false} /></mesh>)}
        <group ref={road}>{Array.from({ length: MAX }, (_, i) => <mesh key={i} visible={false}><boxGeometry args={[1, 0.14, 0.08]} /><meshBasicMaterial toneMapped={false} /></mesh>)}</group>
      </group>
    </ShowScene>
  );
}

const WHITE = new THREE.Color("#ffffff");
