"use client";

/** The giant dartboard on the show set. Its rim turns gold while whoever is to throw can finish the leg. */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ShowScene from "@/features/stage/set/ShowScene";
import { FX, glowTexture, mergeParts } from "@/features/stage/set/fx";
import { SHOW, SHOW_RIVAL, SHOW_YOU, type ShowState } from "@/features/stage/set/show";
import { boardTexture } from "./D501Scene";
import { BOARD } from "./d501.stage";
import { DISC_R } from "./D501SetPins";
import type { D501View } from "./d501.view";

/** The most one throw can take off: from here the leg can be won. */
const CHECKOUT_MAX = 180;
const WIRES = [BOARD.outerBull, BOARD.trebleIn, BOARD.treble, BOARD.doubleIn, BOARD.double];
const SPOKE = (BOARD.double - BOARD.outerBull) * DISC_R;
const CRADLE_R = DISC_R * 1.22;

/** The board's chrome (two rims, the five wire rings and the 20 spokes) and the cradle's steel and end balls, merged: three draw calls for 31 parts. */
function boardParts() {
  const mid = ((BOARD.double + BOARD.outerBull) / 2) * DISC_R;
  const chrome = [
    new THREE.TorusGeometry(DISC_R * 1.2, 0.07, 12, 96).translate(0, 0, -0.1),
    new THREE.TorusGeometry(DISC_R * 1.09, 0.035, 10, 96).translate(0, 0, -0.06),
    ...WIRES.map((r) => new THREE.TorusGeometry(r * DISC_R, 0.012, 6, 120).translate(0, 0, 0.075)),
    ...Array.from({ length: 20 }, (_, i) => {
      const a = Math.PI / 2 + ((i - 0.5) / 20) * Math.PI * 2;
      return new THREE.BoxGeometry(SPOKE, 0.022, 0.022).rotateZ(a).translate(Math.cos(a) * mid, Math.sin(a) * mid, 0.075);
    }),
  ];
  return {
    chrome: mergeParts(chrome),
    cradle: mergeParts([
      new THREE.TorusGeometry(CRADLE_R, 0.13, 12, 64, Math.PI).rotateZ(Math.PI).translate(0, SHOW.y, 0),
      new THREE.CylinderGeometry(0.3, 0.3, 1.3, 20).translate(0, 0.95, 0),
    ]),
    ends: mergeParts([-1, 1].map((side) => new THREE.SphereGeometry(0.2, 16, 12).translate(side * CRADLE_R, SHOW.y, 0))),
  };
}

export default function D501SetScene({ state }: { state: RefObject<ShowState<D501View>> }) {
  const face = useMemo(() => boardTexture(), []);
  const board = useRef<THREE.Group>(null);
  const rim = useRef<THREE.Mesh>(null);
  const tint = useMemo(() => new THREE.Color(), []);
  const glow = useMemo(() => glowTexture(), []);
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c9d2de", roughness: 0.22, metalness: 0.95 }), []);
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: "#16243f", roughness: 0.45, metalness: 0.5 }), []);
  const bull = useRef<THREE.Mesh>(null);
  const parts = useMemo(() => boardParts(), []);
  const strip = useRef<THREE.Mesh>(null);
  useEffect(() => () => {
    [face, glow, metal, steel, parts.chrome, parts.cradle, parts.ends].forEach((d) => d.dispose());
  }, [face, glow, metal, steel, parts]);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    const turn = s.turn;
    const left = turn === null ? Infinity : s.view.seats[s.order[turn]]?.remaining ?? Infinity;
    const onFinish = left > 0 && left <= CHECKOUT_MAX;
    tint.set(onFinish ? FX.gold : turn === null ? "#5d7190" : turn === 0 ? SHOW_YOU : SHOW_RIVAL);
    if (onFinish && !s.reduced) tint.multiplyScalar(0.75 + 0.25 * Math.sin(now * 2.5));
    if (rim.current) (rim.current.material as THREE.MeshBasicMaterial).color.copy(tint);
    if (strip.current) (strip.current.material as THREE.MeshBasicMaterial).color.copy(tint);
    if (bull.current) {
      const m = bull.current.material as THREE.MeshBasicMaterial;
      m.opacity = s.reduced ? 0.6 : 0.5 + 0.25 * Math.sin(now * 3);
      m.color.set(onFinish ? FX.gold : "#fff3b0");
    }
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
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.3]} material={steel}><cylinderGeometry args={[DISC_R * 1.2, DISC_R * 1.2, 0.4, 64]} /></mesh>
        <mesh ref={rim} position={[0, 0, -0.08]}><ringGeometry args={[DISC_R * 1.1, DISC_R * 1.19, 72]} /><meshBasicMaterial toneMapped={false} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.05]}><cylinderGeometry args={[DISC_R, DISC_R, 0.2, 64]} /><meshStandardMaterial color="#111820" /></mesh>
        <mesh position={[0, 0, 0.06]}><circleGeometry args={[DISC_R, 72]} /><meshBasicMaterial map={face} toneMapped={false} /></mesh>
        <mesh geometry={parts.chrome} material={metal} />
        <mesh position={[0, 0, 0.09]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[BOARD.bull * DISC_R, BOARD.bull * DISC_R * 1.15, 0.06, 24]} /><meshBasicMaterial color={FX.gold} toneMapped={false} /></mesh>
        <mesh ref={bull} position={[0, 0, 0.13]} scale={[0.75, 0.75, 1]}><planeGeometry /><meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
      </group>
      <group position={[0, 0, SHOW.z - 0.55]}>
        <mesh geometry={parts.cradle} material={steel} />
        <mesh ref={strip} position={[0, 0.95, 0.31]}><boxGeometry args={[0.08, 1.1, 0.02]} /><meshBasicMaterial toneMapped={false} /></mesh>
        <mesh geometry={parts.ends} material={metal} />
      </group>
    </ShowScene>
  );
}
