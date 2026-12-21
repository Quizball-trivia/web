"use client";

/**
 * The chain across the arch: it lights up link by link in the colour of whoever said the name, with the giant letter
 * hanging from its middle. A chain that breaks lets go: the letter crashes onto the platform. Two pillars of its own
 * hold it up; their light strips take the colour of whoever said the last name.
 */

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ShowScene from "@/features/stage/set/ShowScene";
import { clamp01, easeOut } from "@/features/stage/set/fx.ease";
import { mergeParts } from "@/features/stage/set/fx";
import { SHOW, SHOW_RIVAL, SHOW_YOU, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { CUBE, chainClock } from "./ChainSetPins";
import type { NameChainView } from "./nameChain.view";

const LINKS = 31;
const HALF = 4.95;
const TOP = 7.05;
const SAG = 1.05;
const HANGERS = 2;
const FALL_S = 0.55;
const PILLAR_X = HALF + 0.42;
const COLUMN_FROM = 0.62;
const COLUMN_TO = TOP + 0.35;
const BANDS = [1.6, 3.2, 4.8];

/**
 * Both pillars, merged by material (three draw calls): a stepped foot, an eight-sided steel column with bands, a cap and
 * the ring the chain hangs from; `lit` is the strip down each front and the glowing ball on top.
 */
function pillarParts() {
  const h = COLUMN_TO - COLUMN_FROM;
  const steel: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [];
  const lit: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const x = side * PILLAR_X;
    const at = (g: THREE.BufferGeometry, y: number, z = 0) => g.translate(x, y, SHOW.z + z);
    steel.push(at(new THREE.BoxGeometry(1.5, 0.32, 1.5), 0.16));
    trim.push(at(new THREE.BoxGeometry(1.18, 0.24, 1.18), 0.44));
    steel.push(at(new THREE.CylinderGeometry(0.36, 0.42, h, 8).rotateY(Math.PI / 8), COLUMN_FROM + h / 2));
    BANDS.forEach((y) => trim.push(at(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 8).rotateY(Math.PI / 8), y)));
    lit.push(at(new THREE.BoxGeometry(0.12, h - 0.5, 0.04).rotateX(Math.atan(0.06 / h)), COLUMN_FROM + h / 2, 0.42));
    trim.push(at(new THREE.BoxGeometry(1.05, 0.24, 1.05), COLUMN_TO + 0.12));
    steel.push(at(new THREE.BoxGeometry(0.8, 0.2, 0.8), COLUMN_TO + 0.34));
    lit.push(at(new THREE.SphereGeometry(0.24, 20, 14), COLUMN_TO + 0.72));
    trim.push(new THREE.TorusGeometry(0.26, 0.08, 12, 28).rotateY(Math.PI / 2).translate(x - side * 0.42, TOP, SHOW.z));
  }
  return { steel: mergeParts(steel), trim: mergeParts(trim), lit: mergeParts(lit) };
}

function drawLetter(c: HTMLCanvasElement, letter: string, broken: boolean) {
  const g = c.getContext("2d")!;
  g.fillStyle = broken ? "#5b1220" : "#FFE500";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = broken ? "#FF4B4B" : "#ffffff";
  g.lineWidth = 16;
  g.strokeRect(14, 14, 228, 228);
  g.fillStyle = broken ? "#ffb3b3" : "#0a1735";
  g.font = "900 190px Poppins, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(letter.toLocaleUpperCase(), 128, 142);
}

export default function ChainSetScene({ state }: { state: RefObject<ShowState<NameChainView>> }) {
  const links = useRef<THREE.Group>(null);
  const cube = useRef<THREE.Group>(null);
  const [face] = useState(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture, set(letter: string, broken: boolean) { drawLetter(canvas, letter, broken); texture.needsUpdate = true; } };
  });
  const torus = useMemo(() => new THREE.TorusGeometry(0.2, 0.065, 10, 20), []);
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1b2a4a", roughness: 0.35, metalness: 0.7 }), []);
  const trim = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c9d2de", roughness: 0.25, metalness: 0.9 }), []);
  const pillars = useMemo(() => pillarParts(), []);
  const pillarLight = useRef<THREE.Mesh>(null);
  const glow = useMemo(() => new THREE.Color(), []);
  const drawn = useRef("");
  const tone = useMemo(() => new THREE.Color(), []);
  useEffect(() => () => { face.texture.dispose(); torus.dispose(); steel.dispose(); trim.dispose(); pillars.steel.dispose(); pillars.trim.dispose(); pillars.lit.dispose(); }, [face, torus, steel, trim, pillars]);
  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    const v = s.view;
    const broken = chainClock.broken;
    const letter = v.phase === "intro" ? "?" : v.letter;
    const key = `${letter}${broken}`;
    if (drawn.current !== key) { face.set(letter, broken); drawn.current = key; }
    const snap = broken ? now - chainClock.snap : -1;
    const sway = s.reduced ? 0 : Math.sin(now * 1.1) * 0.05 + jolt(now, s.hits) * 1.4;
    if (cube.current) {
      const spin = clamp01((now - chainClock.spin) / 0.7);
      const floor = 0.33 + CUBE.size / 2;
      const fall = broken ? (s.reduced ? 1 : clamp01(snap / FALL_S) ** 2) : 0;
      const bounce = broken && snap > FALL_S && !s.reduced ? Math.abs(Math.sin((snap - FALL_S) * 9)) * 0.5 * Math.exp(-(snap - FALL_S) * 4) : 0;
      cube.current.position.set(CUBE.x + sway, CUBE.y + (floor - CUBE.y) * fall + bounce, CUBE.z);
      cube.current.rotation.set(0, (s.reduced || spin >= 1 ? 0 : easeOut(spin) * Math.PI * 2) + (s.reduced ? 0 : Math.sin(now * 0.7) * 0.18), broken ? -0.22 * fall : sway * 0.5);
      if (broken && snap < 2) stageBurst(0.2);
    }
    // Names said light the links from the middle outwards, newest at the middle.
    const said = v.phase === "intro" ? [] : v.chain;
    const last = said[said.length - 1];
    glow.set(broken ? "#FF4B4B" : !last || last.by === null ? "#8fb4ff" : s.order.indexOf(last.by) === 0 ? SHOW_YOU : SHOW_RIVAL);
    const pulse = s.reduced ? 0.9 : 0.75 + 0.2 * Math.sin(now * 2.2);
    if (pillarLight.current) (pillarLight.current.material as THREE.MeshBasicMaterial).color.copy(glow).multiplyScalar(pulse);
    links.current?.children.forEach((l, i) => {
      const hanging = i >= LINKS;
      const m = (l as THREE.Mesh).material as THREE.MeshStandardMaterial;
      const from = hanging ? 0 : Math.abs(i - (LINKS - 1) / 2) * 2 + (i < LINKS / 2 ? 0 : -1);
      const who = said[said.length - 1 - Math.round(from)];
      if (who) tone.set(who.by === null ? "#dfe6f5" : s.order.indexOf(who.by) === 0 ? SHOW_YOU : SHOW_RIVAL);
      else tone.set("#3b4a68");
      m.color.lerp(tone, s.reduced ? 1 : 0.18);
      m.emissive.copy(m.color).multiplyScalar(who && who.by !== null ? 0.45 : 0.05);
      if (hanging) { l.visible = !broken || snap < 0.1; l.position.x = SHOW.x + sway * 0.6; }
      else {
        const k = i / (LINKS - 1);
        // The broken chain springs back up where the weight came off.
        const lift = broken && !s.reduced ? Math.sin(Math.min(1, snap * 2.4) * Math.PI) * 0.5 * Math.sin(k * Math.PI) : 0;
        l.position.y = TOP - Math.sin(k * Math.PI) * SAG * (broken ? 0.55 : 1) + lift;
      }
    });
  });
  return (
    <ShowScene state={state}>
      <mesh geometry={pillars.steel} material={steel} />
      <mesh geometry={pillars.trim} material={trim} />
      <mesh ref={pillarLight} geometry={pillars.lit}><meshBasicMaterial toneMapped={false} /></mesh>
      <group ref={links}>
        {Array.from({ length: LINKS + HANGERS }, (_, i) => {
          const hanging = i >= LINKS;
          const k = i / (LINKS - 1);
          const slope = Math.atan(-Math.cos(k * Math.PI) * SAG * Math.PI / (HALF * 2));
          return (
            <mesh key={i} geometry={torus} scale={hanging ? [1, 1.25, 1] : [1.3, 1, 1]} rotation={hanging ? [0, i % 2 ? 0 : Math.PI / 2, 0] : [i % 2 ? 0 : Math.PI / 2, 0, slope]}
              position={hanging ? [SHOW.x, TOP - SAG - 0.3 - (i - LINKS) * 0.36, SHOW.z] : [-HALF + k * HALF * 2, TOP - Math.sin(k * Math.PI) * SAG, SHOW.z]}>
              <meshStandardMaterial metalness={0.65} roughness={0.3} />
            </mesh>
          );
        })}
      </group>
      <group ref={cube} position={[CUBE.x, CUBE.y, CUBE.z]}>
        <mesh castShadow><boxGeometry args={[CUBE.size, CUBE.size, CUBE.size]} /><meshBasicMaterial map={face.texture} toneMapped={false} /></mesh>
      </group>
    </ShowScene>
  );
}
