"use client";

/* eslint-disable react-hooks/immutability -- scene objects and the pins' scratch point are written every frame, outside React */

/** Under the two crests: their stands, the dust when they land, and the charge between them while the race is on. */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ShowScene from "@/features/stage/set/ShowScene";
import { FX, Rings } from "@/features/stage/set/fx";
import { SHOW, type ShowState } from "@/features/stage/set/show";
import { FALL_S, crestClock, crestX } from "./SharedSetPins";
import type { SharedPlayerView } from "./sharedPlayer.view";

const POINTS = 14;

export default function SharedSetScene({ state }: { state: RefObject<ShowState<SharedPlayerView>> }) {
  const stands = useRef<THREE.Group>(null);
  const rings = useMemo(() => new Rings(4), []);
  const landed = useRef(-100);
  const bolt = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(POINTS * 2 * 3), 3));
    const index: number[] = [];
    for (let i = 0; i < POINTS - 1; i += 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    geo.setIndex(index);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: FX.gold, side: THREE.DoubleSide, toneMapped: false, transparent: true }));
    mesh.frustumCulled = false;
    return mesh;
  }, []);
  useEffect(() => () => { rings.dispose(); bolt.geometry.dispose(); bolt.material.dispose(); }, [rings, bolt]);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    const x = crestX(now, s.reduced);
    stands.current?.children.forEach((c, i) => { c.position.x = (i === 0 ? -1 : 1) * x; });
    if (crestClock.open && landed.current !== crestClock.fall && now > crestClock.fall + FALL_S * 0.55) {
      landed.current = crestClock.fall;
      if (now - crestClock.fall < 3 && !s.reduced) for (const side of [-1, 1]) rings.fire(now, side * x, 0.4, SHOW.z, FX.gold, 2.6, 0.7, true);
    }
    // The charge between the crests: restless while the race is on, and it shrinks with the clock.
    const left = s.clock ? Math.max(0, Math.min(1, (s.clock.ends - performance.now()) / s.clock.total)) : 0;
    bolt.visible = crestClock.open && !crestClock.joined && left > 0 && now > crestClock.fall + FALL_S;
    if (bolt.visible) {
      const pos = bolt.geometry.getAttribute("position") as THREE.BufferAttribute;
      const w = 0.05 + 0.13 * left;
      for (let i = 0; i < POINTS; i += 1) {
        const k = i / (POINTS - 1);
        const amp = s.reduced ? 0 : Math.sin(k * Math.PI) * 0.34;
        const y = SHOW.y + 0.35 + Math.sin(now * 23 + i * 2.1) * amp * 0.6 + Math.sin(now * 37 + i * 4.7) * amp * 0.4;
        const px = (k - 0.5) * 2 * (x - 1.05);
        pos.setXYZ(i * 2, px, y + w, SHOW.z + 0.3);
        pos.setXYZ(i * 2 + 1, px, y - w, SHOW.z + 0.3);
      }
      pos.needsUpdate = true;
      bolt.material.color.set(left < 0.5 ? (left < 0.25 ? FX.red : "#FF9600") : FX.gold);
    }
    rings.step(now);
  });
  return (
    <ShowScene state={state}>
      <group ref={stands}>
        {[0, 1].map((i) => (
          <mesh key={i} position={[0, 1.95, SHOW.z - 0.1]}><cylinderGeometry args={[0.2, 0.75, 3.3, 24]} /><meshStandardMaterial color="#1d3157" roughness={0.4} metalness={0.5} /></mesh>
        ))}
      </group>
      <primitive object={bolt} />
      <primitive object={rings.group} />
    </ShowScene>
  );
}
