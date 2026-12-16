"use client";

/** The giant match clock: ninety ticks round the rim, a hand that runs while you think and swings to the goal's minute. */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { MinutoDuelView } from "@/features/duel/duel.views";
import ShowScene from "@/features/stage/set/ShowScene";
import { FX } from "@/features/stage/set/fx";
import { easeInOut } from "@/features/stage/set/fx.ease";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { CLOCK_R, handClock, minuteAngle } from "./MinutoSetPins";

const SWING_S = 1.1;

function faceTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  g.translate(512, 512);
  const fill = g.createRadialGradient(0, 0, 40, 0, 0, 512);
  fill.addColorStop(0, "#1c3a78");
  fill.addColorStop(1, "#0a1735");
  g.fillStyle = fill;
  g.beginPath(); g.arc(0, 0, 510, 0, Math.PI * 2); g.fill();
  for (let m = 0; m < 90; m += 1) {
    const big = m % 15 === 0;
    const mid = m % 5 === 0;
    g.save();
    g.rotate((m / 90) * Math.PI * 2);
    g.fillStyle = big ? "#FFE500" : mid ? "#ffffff" : "rgba(255,255,255,0.35)";
    g.fillRect(big ? -7 : mid ? -4 : -2, -496, big ? 14 : mid ? 8 : 4, big ? 62 : mid ? 40 : 24);
    g.restore();
    if (!big) continue;
    const a = (m / 90) * Math.PI * 2 - Math.PI / 2;
    g.fillStyle = "#ffffff";
    g.font = "900 84px Poppins, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(m === 0 ? 90 : m), Math.cos(a) * 372, Math.sin(a) * 372);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function MinutoSetScene({ state }: { state: RefObject<ShowState<MinutoDuelView>> }) {
  const clock = useRef<THREE.Group>(null);
  const hand = useRef<THREE.Group>(null);
  const rim = useRef<THREE.Mesh>(null);
  const face = useMemo(() => faceTexture(), []);
  const angle = useRef(Math.PI / 2);
  const from = useRef({ at: -1, a: 0 });
  useEffect(() => () => face.dispose(), [face]);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    if (handClock.to === null) {
      // Thinking time: the hand goes round like a match in fast forward.
      const t = now - handClock.at;
      angle.current = s.reduced ? Math.PI / 2 : Math.PI / 2 - Math.floor(t * 8) / 8 * 0.5;
    } else {
      if (from.current.at !== handClock.at) from.current = { at: handClock.at, a: angle.current };
      // One more full turn, then to the minute.
      let to = minuteAngle(handClock.to);
      while (to > from.current.a - Math.PI) to -= Math.PI * 2;
      const k = s.reduced ? 1 : easeInOut((now - handClock.at) / SWING_S);
      angle.current = from.current.a + (to - from.current.a) * k;
    }
    if (hand.current) hand.current.rotation.z = angle.current - Math.PI / 2;
    if (rim.current) (rim.current.material as THREE.MeshBasicMaterial).color.set(handClock.to !== null ? FX.gold : "#3f6bd6");
    if (clock.current) clock.current.position.x = SHOW.x + (s.reduced ? 0 : jolt(now, s.hits));
  });
  return (
    <ShowScene state={state}>
      <group ref={clock} position={[SHOW.x, SHOW.y, SHOW.z]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.25]}><cylinderGeometry args={[CLOCK_R * 1.12, CLOCK_R * 1.12, 0.45, 72]} /><meshStandardMaterial color="#0d1830" roughness={0.5} metalness={0.5} /></mesh>
        <mesh ref={rim} position={[0, 0, 0]}><ringGeometry args={[CLOCK_R * 1.03, CLOCK_R * 1.11, 80]} /><meshBasicMaterial toneMapped={false} /></mesh>
        <mesh position={[0, 0, 0.01]}><circleGeometry args={[CLOCK_R * 1.03, 80]} /><meshBasicMaterial map={face} toneMapped={false} /></mesh>
        <group ref={hand} position={[0, 0, 0.16]}>
          <mesh position={[0, CLOCK_R * 0.38, 0]}><boxGeometry args={[0.13, CLOCK_R * 0.95, 0.08]} /><meshBasicMaterial color={FX.red} toneMapped={false} /></mesh>
          <mesh position={[0, CLOCK_R * 0.87, 0]}><coneGeometry args={[0.19, 0.36, 4]} /><meshBasicMaterial color={FX.red} toneMapped={false} /></mesh>
        </group>
        <mesh position={[0, 0, 0.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.24, 0.24, 0.16, 28]} /><meshStandardMaterial color="#dfe6f5" metalness={0.8} roughness={0.25} /></mesh>
      </group>
      {[-1, 1].map((x) => <mesh key={x} position={[x * 1.25, 1.15, SHOW.z - 0.3]} rotation={[0, 0, x * 0.25]}><boxGeometry args={[0.35, 2.2, 0.35]} /><meshStandardMaterial color="#16243f" roughness={0.5} metalness={0.4} /></mesh>)}
    </ShowScene>
  );
}
