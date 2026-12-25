'use client';

/**
 * Dark Arts: the solid props, in the canvas behind the players: the coffin, its grave and the headstone, the eye chart, the
 * pram, the telly on its trolley. Each is placed from its scene's own timing (scenes.ts); only the one that is on is mounted.
 */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { otherZoneSide, type ZoneSide } from '../zoneMatch.rules';
import { SPOT_X, SPOT_Z, type SceneFrame, type SceneWords } from './kit';
import { CHART_AT, FUNERAL_BEATS, FUNERAL_PLACE, PRAM, TV_BEATS, chartAt, coffinDown, pramAt, stoneAt, tvAt } from './scenes';
import { PODIUM } from './scenes.auction';
import { pramExitAt } from './scenes.kickoff';

type Frame = () => SceneFrame | null;

/** A canvas painted by hand, as a texture. */
function usePainted(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void, key: string) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const ctx = canvas.getContext('2d');
    if (ctx) paint(ctx);
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, key]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}
const FONT = "'Poppins', 'Arial Black', sans-serif";
const Mat = ({ color, side }: { color: string; side?: THREE.Side }) => <meshStandardMaterial color={color} roughness={0.6} side={side} />;
const Shadow = ({ w, d, x = 0 }: { w: number; d: number; x?: number }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.014, 0]} scale={[w, d, 1]}>
    <circleGeometry args={[1, 32]} />
    <meshBasicMaterial color="#020805" transparent opacity={0.32} depthWrite={false} />
  </mesh>
);

/* ── the coffin, the grave and the stone ─────────────────────────────── */

const COFFIN: [number, number][] = [[-0.62, 0], [0.62, 0], [1.08, 2.75], [0.62, 3.75], [-0.62, 3.75], [-1.08, 2.75]];
function outline(grow: number, hole = 0): THREE.Shape {
  const at = ([x, y]: [number, number], g: number): THREE.Vector2 => new THREE.Vector2(x + Math.sign(x) * g, y < 0.1 ? y - g : y > 3 ? y + g : y);
  const shape = new THREE.Shape(COFFIN.map((p) => at(p, grow)));
  if (hole) shape.holes.push(new THREE.Path(COFFIN.map((p) => at(p, grow - hole)).reverse()));
  return shape;
}

function Funeral({ frame, score }: { frame: Frame; score: string }) {
  const coffin = useRef<THREE.Group>(null);
  const stone = useRef<THREE.Group>(null);
  const [back, rim] = useMemo(() => [
    new THREE.ShapeGeometry(outline(0.02)),
    new THREE.ExtrudeGeometry(outline(0.12, 0.17), { depth: 0.5, bevelEnabled: false }),
  ], []);
  useEffect(() => () => { back.dispose(); rim.dispose(); }, [back, rim]);
  const slab = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.92, 0); s.lineTo(0.92, 0); s.lineTo(0.92, 1.5); s.absarc(0, 1.5, 0.92, 0, Math.PI, false); s.lineTo(-0.92, 0);
    return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 24 });
  }, []);
  useEffect(() => () => slab.dispose(), [slab]);
  const words = usePainted(512, 512, (ctx) => {
    ctx.clearRect(0, 0, 512, 512);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3A424D';
    ctx.font = `900 168px ${FONT}`;
    ctx.fillText('R.I.P.', 256, 176, 470);
    ctx.font = `900 124px ${FONT}`;
    ctx.fillText(score, 256, 498, 440);
  }, score);
  useFrame(() => {
    const f = frame();
    if (!f || !coffin.current || !stone.current) return;
    const u = Math.max(0, f.u);
    coffin.current.position.set(f.dir * FUNERAL_PLACE.at, 0.06 - coffinDown(u), FUNERAL_PLACE.z);
    coffin.current.visible = u < FUNERAL_BEATS.gone + 0.05;
    const s = stoneAt(u);
    stone.current.visible = u > FUNERAL_BEATS.stone - 0.24;
    stone.current.position.set(f.dir * FUNERAL_PLACE.at, s.y, 0.1);
    stone.current.scale.set(1 + (1 - s.squash) * 0.5, s.squash, 1);
  });
  return (
    <>
      <GraveHole frame={frame} />
      <group ref={coffin}>
        <mesh geometry={back} position={[0, 0, -0.3]}><Mat color="#7A1022" /></mesh>
        <mesh geometry={rim} position={[0, 0, -0.32]} castShadow><Mat color="#5C3417" /></mesh>
        {/* A pillow for his head. */}
        <mesh position={[0, 2.9, -0.27]} scale={[0.72, 0.42, 0.1]}><sphereGeometry args={[1, 24, 16]} /><Mat color="#F4E9EC" /></mesh>
      </group>
      <group ref={stone} visible={false}>
        <mesh geometry={slab} castShadow receiveShadow><Mat color="#A9B3BF" /></mesh>
        <mesh position={[0, 0.12, 0.2]} castShadow><boxGeometry args={[2.3, 0.26, 0.75]} /><Mat color="#8B95A2" /></mesh>
        <mesh position={[0, 1.3, 0.37]}><planeGeometry args={[1.62, 1.62]} /><meshBasicMaterial map={words} transparent toneMapped={false} /></mesh>
      </group>
    </>
  );
}
/** The hole he goes down, with the earth that came out of it. */
function GraveHole({ frame }: { frame: Frame }) {
  const root = useRef<THREE.Group>(null);
  useFrame(() => { const f = frame(); if (f && root.current) root.current.position.x = f.dir * FUNERAL_PLACE.at; });
  const { w, d } = FUNERAL_PLACE.hole;
  return (
    <group ref={root}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}><planeGeometry args={[w * 2 + 0.5, d * 2 + 0.4]} /><Mat color="#5B3A1D" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><planeGeometry args={[w * 2 + 0.16, d * 2 + 0.1]} /><meshBasicMaterial color="#120A05" /></mesh>
      {([[-1.55, 0.3, 0.3], [-1.45, -0.25, 0.22], [1.55, 0.35, 0.28], [1.5, -0.2, 0.34], [1.3, 0.75, 0.16], [-1.2, 0.8, 0.18]] as const).map(([x, z, r]) => (
        <mesh key={`${x}${z}`} position={[x, r * 0.3, z]} scale={[1.2, 0.7, 1]} castShadow><icosahedronGeometry args={[r, 1]} /><meshStandardMaterial color="#6B4725" roughness={0.9} flatShading /></mesh>
      ))}
    </group>
  );
}

/* ── the eye chart ───────────────────────────────────────────────────── */

function EyeChart({ frame }: { frame: Frame }) {
  const root = useRef<THREE.Group>(null);
  const board = useRef<THREE.Group>(null);
  const chart = usePainted(384, 560, (ctx) => {
    ctx.fillStyle = '#FDFDF8';
    ctx.fillRect(0, 0, 384, 560);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#16181D';
    // It could not be plainer.
    const row = (text: string, size: number, y: number, gap: number) => {
      ctx.font = `900 ${size}px ${FONT}`;
      [...text].forEach((c, i) => ctx.fillText(c, 192 + (i - (text.length - 1) / 2) * gap, y));
    };
    row('G', 210, 180, 0);
    row('OA', 132, 306, 150);
    row('L', 104, 408, 0);
    row('GOAL', 52, 474, 74);
    row('GOALGOAL', 27, 522, 40);
    ctx.fillStyle = '#E5232B';
    ctx.fillRect(40, 424, 304, 7);
  }, 'goal');
  useFrame(() => {
    const f = frame();
    if (!f || !root.current || !board.current) return;
    const { grow, sway } = chartAt(Math.max(0, f.u));
    root.current.position.set(f.dir * CHART_AT, 0, -0.75);
    root.current.scale.setScalar(Math.max(0.001, grow));
    root.current.visible = f.u > 0;
    board.current.rotation.z = -f.dir * sway;
  });
  return (
    <group ref={root}>
      <Shadow w={0.8} d={0.5} />
      <mesh position={[0, 0.7, -0.05]} castShadow><cylinderGeometry args={[0.05, 0.05, 1.4, 12]} /><Mat color="#8C99A8" /></mesh>
      {([-1, 1] as const).map((s) => <mesh key={s} position={[s * 0.3, 0.14, 0]} rotation={[0, 0, s * 1.15]} castShadow><cylinderGeometry args={[0.045, 0.045, 0.72, 10]} /><Mat color="#8C99A8" /></mesh>)}
      <group ref={board} position={[0, 1.2, 0]}>
        <mesh position={[0, 1.25, -0.05]} castShadow><boxGeometry args={[1.78, 2.6, 0.08]} /><Mat color="#23272F" /></mesh>
        <mesh position={[0, 1.25, 0]}><planeGeometry args={[1.64, 2.42]} /><meshBasicMaterial map={chart} toneMapped={false} /></mesh>
      </group>
    </group>
  );
}

/* ── the pram ────────────────────────────────────────────────────────── */

const SPOKES = [0, 1, 2, 3];
function Pram({ frame }: { frame: Frame }) {
  const root = useRef<THREE.Group>(null);
  const tip = useRef<THREE.Group>(null);
  const wheels = useRef<(THREE.Group | null)[]>([]);
  const [tub, hood] = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-PRAM.w, 0.86); s.lineTo(PRAM.w, 0.86); s.bezierCurveTo(PRAM.w, 0.2, 0.62, 0, 0.3, 0); s.lineTo(-0.45, 0); s.bezierCurveTo(-0.8, 0, -PRAM.w, 0.3, -PRAM.w, 0.86);
    return [
      new THREE.ExtrudeGeometry(s, { depth: PRAM.d * 2 - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 16 }),
      // A quarter of a drum: the folding hood, up at the handle's end.
      new THREE.CylinderGeometry(1.1, 1.1, PRAM.d * 2, 20, 1, true, Math.PI, Math.PI * 0.52),
    ];
  }, []);
  useEffect(() => () => { tub.dispose(); hood.dispose(); }, [tub, hood]);
  useFrame(() => {
    const f = frame();
    if (!f || !root.current || !tip.current) return;
    const p = (f.id === 'pramexit' ? pramExitAt : pramAt)(Math.max(0, f.u));
    root.current.position.set(f.dir * p.at, 0, 0);
    root.current.rotation.y = f.dir > 0 ? 0 : Math.PI;
    tip.current.rotation.z = -p.tilt;
    for (const w of wheels.current) if (w) w.rotation.z = -p.roll;
  });
  const { wheel, d, rim, handle } = PRAM;
  return (
    <group ref={root}>
      <Shadow w={1.4} d={0.6} />
      <group ref={tip}>
        <mesh geometry={tub} position={[0, rim - 0.9, -d + 0.05]} castShadow receiveShadow><Mat color="#7CCBFA" /></mesh>
        <mesh position={[0, rim, 0]} castShadow><boxGeometry args={[PRAM.w * 2 + 0.2, 0.12, d * 2 + 0.14]} /><Mat color="#FFFFFF" /></mesh>
        <mesh position={[0, rim - 0.42, d + 0.06]}><boxGeometry args={[1.5, 0.09, 0.03]} /><Mat color="#FFFFFF" /></mesh>
        <mesh geometry={hood} position={[-0.12, rim, -0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow><Mat color="#4FA9E8" side={THREE.DoubleSide} /></mesh>
        <mesh position={[(handle[0] - PRAM.w) / 2 - 0.02, (handle[1] + rim) / 2 - 0.02, 0]} rotation={[0, 0, Math.atan2(handle[1] - rim, handle[0] + PRAM.w)]} castShadow><boxGeometry args={[0.8, 0.07, d * 1.5]} /><Mat color="#C3CEDA" /></mesh>
        <mesh position={[handle[0], handle[1], 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.07, 0.07, d * 2, 14]} /><Mat color="#FF6FA5" /></mesh>
      </group>
      {([[-0.68, 1], [0.68, 1], [-0.68, -1], [0.68, -1]] as const).map(([x, s], i) => (
        <group key={`${x}${s}`} position={[x, wheel, s * (d + 0.06)]}>
          <group ref={(g) => { wheels.current[i] = g; }}>
            <mesh castShadow><torusGeometry args={[wheel - 0.05, 0.055, 10, 32]} /><Mat color="#23272F" /></mesh>
            {SPOKES.map((k) => <mesh key={k} rotation={[0, 0, (k * Math.PI) / 4]}><boxGeometry args={[wheel * 1.8, 0.035, 0.03]} /><Mat color="#E8EEF4" /></mesh>)}
            <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.09, 0.09, 0.1, 16]} /><Mat color="#FF6FA5" /></mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/* ── the telly ───────────────────────────────────────────────────────── */

export interface TvColors { scorer: string; victim: string }
const SCREEN = { w: 320, h: 210 };

/** The goal, again: he shoots, the keeper goes the wrong way, in it goes. */
function paintGoal(ctx: CanvasRenderingContext2D, u: number, colors: TvColors) {
  const { w, h } = SCREEN;
  const t = (u - TV_BEATS.on) / TV_BEATS.loop;
  ctx.fillStyle = '#05070B';
  ctx.fillRect(0, 0, w, h);
  if (t < 0) return;
  const k = Math.min(1, (t % 1) / 0.62);
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 ? '#1F8A4C' : '#259A56';
    ctx.fillRect(i * 40, 70, 40, h - 70);
  }
  ctx.fillStyle = '#16264A';
  ctx.fillRect(0, 0, w, 70);
  // The goal.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 80; x <= 240; x += 16) { ctx.moveTo(x, 44); ctx.lineTo(x, 122); }
  for (let y = 44; y <= 122; y += 13) { ctx.moveTo(80, y); ctx.lineTo(240, y); }
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 7;
  ctx.strokeRect(77, 41, 166, 90);
  ctx.fillStyle = '#259A56';
  ctx.fillRect(70, 126, 180, 12);
  const man = (x: number, y: number, tilt: number, color: string, scale: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    // (A pale edge: a green shirt on green grass still shows.)
    ctx.fillStyle = '#F4F6F8';
    ctx.fillRect(-9, 4, 18, 11);
    ctx.fillRect(-14, -20, 28, 26);
    ctx.fillRect(-28, -20, 56, 13);
    ctx.fillStyle = color;
    ctx.fillRect(-12, -18, 24, 23);
    ctx.fillRect(-26, -18, 52, 9);
    ctx.fillStyle = '#C98B5E';
    ctx.fillRect(-8, 15, 6, 17);
    ctx.fillRect(3, 15, 6, 17);
    ctx.beginPath();
    ctx.arc(0, -29, 11, 0, 7);
    ctx.fill();
    ctx.restore();
  };
  // The keeper dives left; it goes in on the right.
  const dive = Math.min(1, Math.max(0, (k - 0.3) / 0.45));
  man(160 - 52 * dive, 96 + 10 * dive, -1.35 * dive, colors.victim, 1);
  const fly = Math.min(1, k / 0.8);
  man(118, 172, 0.12, colors.scorer, 1.35);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(150 + 66 * fly, 192 - 128 * fly - 22 * Math.sin(Math.PI * fly), 11 - 4 * fly, 0, 7);
  ctx.fill();
  // The tag, and how many times that makes.
  ctx.fillStyle = '#E5232B';
  ctx.fillRect(10, 10, 112, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = `900 21px ${FONT}`;
  ctx.fillText('REPLAY', 66, 31, 100);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFE500';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText(`×${Math.floor(t) + 1}`, w - 12, 34);
}

function Telly({ frame, colors }: { frame: Frame; colors: TvColors }) {
  const root = useRef<THREE.Group>(null);
  const screen = usePainted(SCREEN.w, SCREEN.h, (ctx) => paintGoal(ctx, -1, colors), 'telly');
  const picture = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const f = frame();
    if (!f || !root.current) return;
    const u = Math.max(0, f.u);
    const tv = tvAt(u);
    root.current.position.set(f.dir * tv.at, 0, -0.35);
    root.current.rotation.z = -f.dir * tv.tilt;
    if (glow.current) glow.current.intensity = tv.on ? 7 : 0;
    const map = picture.current?.map;
    const ctx = (map?.image as HTMLCanvasElement | undefined)?.getContext('2d');
    if (!map || !ctx) return;
    paintGoal(ctx, u, colors);
    map.needsUpdate = true;
  });
  return (
    <group ref={root}>
      <Shadow w={1.3} d={0.6} />
      {/* The trolley. */}
      {[0.3, 1.18].map((y) => <mesh key={y} position={[0, y, 0]} castShadow receiveShadow><boxGeometry args={[2.3, 0.09, 0.9]} /><Mat color="#6B4A2E" /></mesh>)}
      {([[-1.05, 0.36], [1.05, 0.36], [-1.05, -0.36], [1.05, -0.36]] as const).map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh position={[0, 0.7, 0]} castShadow><cylinderGeometry args={[0.045, 0.045, 1.1, 10]} /><Mat color="#C3CEDA" /></mesh>
          <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.11, 0.11, 0.09, 18]} /><Mat color="#23272F" /></mesh>
        </group>
      ))}
      {/* The set. */}
      <mesh position={[0, 2.08, 0]} castShadow><boxGeometry args={[2.46, 1.7, 0.6]} /><Mat color="#2B303A" /></mesh>
      <mesh position={[0, 2.1, 0.31]}><boxGeometry args={[2.26, 1.5, 0.03]} /><Mat color="#0B0D11" /></mesh>
      <mesh position={[0, 2.1, 0.34]}><planeGeometry args={[2.14, 1.4]} /><meshBasicMaterial ref={picture} map={screen} toneMapped={false} /></mesh>
      {([-1, 1] as const).map((s) => <mesh key={s} position={[s * 0.28, 3.2, -0.05]} rotation={[0, 0, -s * 0.5]} castShadow><cylinderGeometry args={[0.022, 0.022, 0.72, 8]} /><Mat color="#C3CEDA" /></mesh>)}
      <pointLight ref={glow} position={[0, 2.1, 1.5]} color="#A9D8FF" distance={5} intensity={0} />
    </group>
  );
}

/* ── the podium ──────────────────────────────────────────────────────── */

const STEPS = [{ ...PODIUM.first, n: 1, color: '#FFC928' }, { ...PODIUM.second, n: 2, color: '#C3CEDA' }, { ...PODIUM.third, n: 3, color: '#D08A4E' }];
function PodiumStep({ step }: { step: (typeof STEPS)[number] }) {
  const n = usePainted(256, 160, (ctx) => {
    ctx.fillStyle = '#12306E';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = step.color;
    ctx.textAlign = 'center';
    ctx.font = `900 132px ${FONT}`;
    ctx.fillText(String(step.n), 128, 126);
  }, String(step.n));
  const { w, d } = PODIUM;
  return (
    <group>
      <mesh position={[0, step.h / 2 - 0.05, 0]} castShadow receiveShadow><boxGeometry args={[w, step.h - 0.1, d]} /><Mat color="#12306E" /></mesh>
      <mesh position={[0, step.h - 0.06, 0]} castShadow receiveShadow><boxGeometry args={[w + 0.06, 0.12, d + 0.06]} /><Mat color={step.color} /></mesh>
      <mesh position={[0, (step.h - 0.12) / 2, d / 2 + 0.006]}><planeGeometry args={[Math.min(w, step.h * 1.35), step.h * 0.78]} /><meshBasicMaterial map={n} toneMapped={false} /></mesh>
    </group>
  );
}
function Podium({ frame }: { frame: Frame }) {
  const steps = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => { const f = frame(); if (f) steps.current.forEach((g, i) => g?.position.set(f.dir * STEPS[i].at, 0, 0)); });
  return <>{STEPS.map((step, i) => <group key={step.n} ref={(g) => { steps.current[i] = g; }}><PodiumStep step={step} /></group>)}</>;
}

/** Whichever scene is on (put up while its goal is still flying in, so nothing loads at the cut). */
export function DarkArtProps({ frame, words, colors }: { frame: Frame; words: SceneWords | null; colors: Record<ZoneSide, string> }) {
  const [id, setId] = useState<string | null>(null);
  const [scorer, setScorer] = useState<ZoneSide>('player');
  const root = useRef<THREE.Group>(null);
  useFrame(() => {
    const f = frame();
    const now = f && f.id in PROPS ? f.id : null;
    if (now !== id) setId(now);
    if (f && f.scorer !== scorer) setScorer(f.scorer);
    if (!root.current) return;
    root.current.visible = !!f && f.u >= 0;
    if (f) root.current.position.set(f.dir * SPOT_X, 0, SPOT_Z);
  }, -0.5);
  const Prop = id ? PROPS[id] : null;
  const victim = otherZoneSide(scorer);
  const score = words?.score ? `${words.score[scorer]}–${words.score[victim]}` : '1–0';
  const kits = useMemo(() => ({ scorer: colors[scorer], victim: colors[victim] }), [colors, scorer, victim]);
  return <group ref={root} visible={false}>{Prop && <Prop frame={frame} score={score} colors={kits} />}</group>;
}
const PROPS: Record<string, (p: { frame: Frame; score: string; colors: TvColors }) => ReactNode> = { funeral: Funeral, eyetest: EyeChart, baby: Pram, pramexit: Pram, watchagain: Telly, podiumkick: Podium };
