"use client";

/** The two lit pitches on the grass, and a toy figure dropping onto its place for every signing. */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ShowScene from "@/features/stage/set/ShowScene";
import { Confetti, FX, Rings } from "@/features/stage/set/fx";
import { drop } from "@/features/stage/set/fx.ease";
import { SHOW_RIVAL, SHOW_YOU, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { DRAFT_PITCHES, slotPoint } from "./DraftSetPins";
import type { DraftRoomView } from "./draft.room";
import { FORMATIONS } from "./draft.rules";

const XI = 11;
const DROP_S = 0.75;
const TONES = [SHOW_YOU, SHOW_RIVAL];
const SKINS = ["#f0c39a", "#c98d5e", "#8a5a3a", "#e3ad7e"];
const STAR = 85;

/** A pitch's markings, drawn once (both use it). */
function pitchTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const g = canvas.getContext("2d");
  if (g) {
    g.fillStyle = "rgba(6,22,44,0.5)";
    g.fillRect(0, 0, 512, 640);
    g.strokeStyle = "rgba(255,255,255,0.9)";
    g.lineWidth = 6;
    g.strokeRect(10, 10, 492, 620);
    g.beginPath(); g.moveTo(10, 320); g.lineTo(502, 320); g.stroke();
    g.beginPath(); g.arc(256, 320, 66, 0, Math.PI * 2); g.stroke();
    g.strokeRect(132, 10, 248, 92);
    g.strokeRect(132, 538, 248, 92);
  }
  return new THREE.CanvasTexture(canvas);
}

export default function DraftSetScene({ state }: { state: RefObject<ShowState<DraftRoomView>> }) {
  const lines = useMemo(() => pitchTexture(), []);
  const rings = useMemo(() => new Rings(6), []);
  const confetti = useMemo(() => new Confetti(120), []);
  const edges = useRef<THREE.Group>(null);
  const parts = useMemo(() => {
    const mat = () => new THREE.MeshStandardMaterial({ roughness: 0.5 });
    const n = XI * 2;
    const of = (geo: THREE.BufferGeometry) => { const m = new THREE.InstancedMesh(geo, mat(), n); m.castShadow = true; m.frustumCulled = false; return m; };
    return {
      base: of(new THREE.CylinderGeometry(0.34, 0.38, 0.1, 24).translate(0, 0.05, 0)),
      legs: of(new THREE.CylinderGeometry(0.15, 0.13, 0.42, 14).translate(0, 0.3, 0)),
      shirt: of(new THREE.CapsuleGeometry(0.235, 0.26, 6, 16).translate(0, 0.76, 0)),
      head: of(new THREE.SphereGeometry(0.21, 18, 14).translate(0, 1.29, 0)),
    };
  }, []);
  // When each place was filled (-1: free). Places filled before the scene began simply stand there.
  const born = useRef<number[] | null>(null);
  const landed = useRef<boolean[]>(Array(XI * 2).fill(false));
  const t = useMemo(() => ({ m: new THREE.Matrix4(), c: new THREE.Color() }), []);
  useEffect(() => () => {
    lines.dispose();
    rings.dispose();
    confetti.dispose();
    for (const part of Object.values(parts)) { part.geometry.dispose(); (part.material as THREE.Material).dispose(); part.dispose(); }
  }, [lines, rings, confetti, parts]);

  useFrame(() => {
    const now = performance.now() / 1000;
    const s = state.current;
    const slots = FORMATIONS[s.view.formation];
    const start = born.current === null;
    born.current ??= Array(XI * 2).fill(-1);
    let paint = start;
    for (let i = 0; i < XI * 2; i += 1) {
      const team = i < XI ? 0 : 1;
      const slot = slots[i % XI];
      const pick = s.order[team] === undefined ? null : s.view.picks[s.order[team]]?.[i % XI] ?? null;
      if (pick && born.current[i] < 0) { born.current[i] = start || s.reduced ? 0 : now; landed.current[i] = start || s.reduced; paint = true; stageBurst(1.6); }
      if (!pick) { born.current[i] = -1; landed.current[i] = false; }
      const size = DRAFT_PITCHES[team].size;
      const k = pick ? drop((now - born.current[i]) / DROP_S) : 0;
      const at = slotPoint(team, slot);
      if (pick && !landed.current[i] && now - born.current[i] > DROP_S * 0.55) {
        landed.current[i] = true;
        const star = !pick.academy && s.view.variant !== "knowledge" && pick.player.rating >= STAR;
        rings.fire(now, at.x, 0.06, at.z, star ? FX.gold : TONES[team], star ? 2.6 : 1.5, 0.6, true);
        confetti.fire(now, at.x, 0.8, at.z, { count: star ? 50 : 14, speed: star ? 5 : 3, size: 0.11, life: 1.2, colors: star ? [FX.gold, "#ffffff"] : [TONES[team], "#ffffff"] });
      }
      t.m.makeScale(pick ? size : 0, pick ? size : 0, pick ? size : 0).setPosition(at.x, pick ? (1 - k) * 6 : -5, at.z);
      for (const part of Object.values(parts)) part.setMatrixAt(i, t.m);
      if (paint && pick) {
        parts.shirt.setColorAt(i, t.c.set(pick.academy ? "#9aa7bd" : TONES[team]));
        parts.legs.setColorAt(i, t.c.set("#f4f7ff"));
        parts.head.setColorAt(i, t.c.set(SKINS[(i * 7 + pick.player.name.length) % SKINS.length]));
        parts.base.setColorAt(i, t.c.set(!pick.academy && s.view.variant !== "knowledge" && pick.player.rating >= STAR ? FX.gold : "#0f1d38"));
      } else if (paint) for (const part of Object.values(parts)) part.setColorAt(i, t.c.set("#ffffff"));
    }
    for (const part of Object.values(parts)) {
      part.instanceMatrix.needsUpdate = true;
      if (paint && part.instanceColor) { part.instanceColor.needsUpdate = true; }
    }
    edges.current?.children.forEach((e, i) => {
      ((e as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = s.turn === i ? 0.95 : 0.28;
    });
    rings.step(now);
    confetti.step(now);
  });

  return (
    <ShowScene state={state} open>
      <group ref={edges}>
        {DRAFT_PITCHES.map((p, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[p.x, 0.02, p.z]}><planeGeometry args={[p.w + 0.36, p.d + 0.56]} /><meshBasicMaterial color={TONES[i]} transparent toneMapped={false} /></mesh>
        ))}
      </group>
      {DRAFT_PITCHES.map((p, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[p.x, 0.035, p.z]}><planeGeometry args={[p.w + 0.1, p.d + 0.3]} /><meshBasicMaterial color="#2f9a4f" toneMapped={false} /></mesh>
      ))}
      {DRAFT_PITCHES.map((p, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[p.x, 0.05, p.z]} renderOrder={1}><planeGeometry args={[p.w + 0.1, p.d + 0.3]} /><meshBasicMaterial map={lines} transparent toneMapped={false} /></mesh>
      ))}
      {Object.entries(parts).map(([k, part]) => <primitive key={k} object={part} />)}
      <primitive object={rings.group} />
      <primitive object={confetti.mesh} />
    </ShowScene>
  );
}
