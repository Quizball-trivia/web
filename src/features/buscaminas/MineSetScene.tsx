"use client";

/** Behind the tiles: the steel wall, hazard lamps that flare when a mine goes off, and its blast of fire and smoke. */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { BuscaminasDuelView } from "@/features/duel/duel.views";
import ShowScene from "@/features/stage/set/ShowScene";
import { Confetti, FX, glowTexture, slab } from "@/features/stage/set/fx";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { WALL_H, WALL_W } from "./MineSetPins";

const BLAST_S = 1.5;

export default function MineSetScene({ state }: { state: RefObject<ShowState<BuscaminasDuelView>> }) {
  const wall = useRef<THREE.Group>(null);
  const lamps = useRef<THREE.Group>(null);
  const flash = useRef<THREE.Mesh>(null);
  const smoke = useRef<THREE.Group>(null);
  const geo = useMemo(() => slab(WALL_W + 0.5, WALL_H + 0.5, 0.35, 0.3), []);
  const glow = useMemo(() => glowTexture(), []);
  const fire = useMemo(() => new Confetti(140), []);
  const seen = useRef(0);
  const blast = useRef({ at: -100, x: 0, y: 0 });
  useEffect(() => () => { geo.dispose(); glow.dispose(); fire.dispose(); }, [geo, glow, fire]);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    for (const h of s.hits) {
      if (h.id <= seen.current || now < h.at) continue;
      seen.current = h.id;
      // A shot that went "off" here is a mine stepped on.
      if (h.kind !== "off") continue;
      blast.current = { at: now, x: h.x, y: h.y };
      if (!s.reduced) fire.fire(now, h.x, h.y, SHOW.z + 0.8, { count: 110, speed: 11, up: 3, life: 1.3, size: 0.24, colors: [FX.red, "#FF9600", FX.gold, "#3b3b3b"] });
      stageBurst(BLAST_S + 0.6);
    }
    const t = now - blast.current.at;
    const on = t >= 0 && t < BLAST_S;
    if (flash.current) {
      flash.current.visible = on && t < 0.5 && !s.reduced;
      flash.current.position.set(blast.current.x, blast.current.y, SHOW.z + 1.1);
      flash.current.scale.setScalar(2 + t * 14);
      (flash.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t * 2);
    }
    smoke.current?.children.forEach((p, i) => {
      p.visible = on && !s.reduced;
      const a = i * 2.4;
      p.position.set(blast.current.x + Math.cos(a) * (0.3 + t * 0.9), blast.current.y + 0.3 + t * (1.3 + (i % 3) * 0.4), SHOW.z + 0.7 + Math.sin(a) * 0.3);
      p.scale.setScalar(0.25 + t * 0.7);
      ((p as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.max(0, 1 - t / BLAST_S);
    });
    lamps.current?.children.forEach((l) => {
      const m = (l as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.color.set(on ? FX.red : "#5a2c10").multiplyScalar(on && !s.reduced ? 0.6 + 0.4 * Math.sin(now * 22) : 1);
    });
    if (wall.current) wall.current.position.x = s.reduced ? 0 : jolt(now, s.hits) + (on && t < 0.6 ? Math.sin(now * 60) * 0.1 * (0.6 - t) : 0);
    fire.step(now);
  });
  return (
    <ShowScene state={state}>
      <group ref={wall}>
        <mesh geometry={geo} position={[SHOW.x, SHOW.y, SHOW.z - 0.2]}><meshStandardMaterial color="#1b2740" roughness={0.45} metalness={0.5} /></mesh>
        {[-1, 1].map((x) => <mesh key={x} position={[x * 2.1, 1, SHOW.z - 0.3]}><boxGeometry args={[0.4, 1.7, 0.35]} /><meshStandardMaterial color="#16243f" roughness={0.5} metalness={0.4} /></mesh>)}
        <group ref={lamps}>
          {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y], i) => <mesh key={i} position={[x * (WALL_W / 2 + 0.32), SHOW.y + y * (WALL_H / 2 + 0.32), SHOW.z + 0.1]}><sphereGeometry args={[0.2, 16, 12]} /><meshBasicMaterial toneMapped={false} /></mesh>)}
        </group>
      </group>
      <mesh ref={flash} visible={false}><planeGeometry /><meshBasicMaterial map={glow} color="#FF9600" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
      <group ref={smoke}>{Array.from({ length: 9 }, (_, i) => <mesh key={i} visible={false}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color="#2b2f3a" transparent depthWrite={false} /></mesh>)}</group>
      <primitive object={fire.mesh} />
    </ShowScene>
  );
}
