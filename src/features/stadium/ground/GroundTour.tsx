'use client';

/** Stand inside a ground: from the pitch, the stands or the tunnel, dragging to look round. The match's own stadium code,
 * so what the store shows is what you play in. */

import { useCallback, useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';
import { useCanvasDpr } from '../canvasFrameBudget';
import { findScene } from '../crowd/scenes';
import { Stadium3D, type SideCues, type StandTeams } from '../Stadium3D';
import { GroundGrass } from './Grass';
import { LabPitch } from './LabPitch';
import type { Ground } from './grounds';
import type { GroundKit } from './kit';
import { CORE_X, rowsOf } from './shape';

export type TourView = 'match' | 'seat' | 'tunnel' | 'centre';
interface Turn { yaw: number; el: number; /** When it was last dragged (ms). */ held: number }

const IDLE = findScene('idle');
const PARTY = findScene('scarf-twirl');
const PARTY_S = 5;
const TEAMS: StandTeams = { colors: { you: ['#1645FF', '#ffffff'], them: ['#7a4fd1', '#ffffff'] }, yourEnd: 1 };
const EXTERIOR = { skyRadius: 160, beams: 0.5, pool: 0.25 } as const;

/** Where the players come out, on the touchline. */
function tunnelAt(ground: Ground): [number, number] {
  const way = ground.side.tunnel;
  const [at, x] = [way?.at ?? 'far', way?.x ?? 0];
  if (at === 'far' || at === 'near') return [x, at === 'far' ? -20 : 20];
  if (at === 'left' || at === 'right') return [at === 'left' ? -29 : 29, x];
  return [at.endsWith('Left') ? -28 : 28, at.startsWith('far') ? -19 : 19];
}

function TourCamera({ ground, view, still }: { ground: Ground; view: TourView; still: boolean }) {
  const gl = useThree((s) => s.gl);
  const seat = useMemo(() => {
    const rows = rowsOf(ground.sides.right);
    return rows[Math.floor(rows.length * 0.62)];
  }, [ground]);
  const way = useMemo(() => tunnelAt(ground), [ground]);
  const turn = useRef<Turn>({ yaw: 0, el: 0, held: 0 });
  useEffect(() => { turn.current = { yaw: 0, el: 0, held: 0 }; }, [view, ground]);
  useEffect(() => {
    const el = gl.domElement;
    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      const t = turn.current;
      t.yaw -= (e.clientX - last.x) * 0.0045;
      t.el = Math.max(-0.3, Math.min(0.9, t.el + (e.clientY - last.y) * 0.003));
      t.held = performance.now();
      last = { x: e.clientX, y: e.clientY };
    };
    const up = () => { last = null; };
    // From the keyboard: the arrows, while the picture has the focus.
    const holder = el.closest<HTMLElement>('[data-look-round]');
    const key = (e: KeyboardEvent) => {
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key] ?? [0, 0];
      if (!dx && !dy) return;
      e.preventDefault();
      const t = turn.current;
      t.yaw += dx * 0.18;
      t.el = Math.max(-0.3, Math.min(0.9, t.el + dy * 0.1));
      t.held = performance.now();
    };
    holder?.addEventListener('keydown', key);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      holder?.removeEventListener('keydown', key);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [gl]);
  useFrame(({ camera }, delta) => {
    const lens = camera as THREE.PerspectiveCamera;
    const t = turn.current;
    // Left alone, it looks round by itself: slowly side to side, or all the way about from the centre circle.
    const sway = still || t.held ? 0 : Math.sin(performance.now() / 3800) * 0.34;
    let [yaw, el, fov] = [0, 0, 50];
    if (view === 'match') {
      camera.position.set(0, 7.5, 27);
      yaw = Math.max(-0.7, Math.min(0.7, t.yaw * 0.5 + sway * 0.6));
      el = 0.1 + t.el * 0.3;
      fov = 58;
    } else if (view === 'tunnel') {
      const [tx, tz] = way;
      const back = 13 / Math.hypot(tx, tz);
      camera.position.set(tx - tx * back + (tx ? 0 : 5), 2.7, tz - tz * back);
      yaw = Math.atan2(tx - camera.position.x, camera.position.z - tz) + t.yaw * 0.6 + sway * 0.4;
      el = -0.02 + t.el * 0.4;
      fov = 62;
    } else if (view === 'seat') {
      camera.position.set(CORE_X + seat.out - 0.4, seat.y + 1.7, 4);
      yaw = -Math.PI / 2 + 0.12 + t.yaw * 0.6 + sway * 0.6;
      el = -0.2 + t.el * 0.5;
      fov = 66;
    } else {
      if (!still && performance.now() - t.held > 1500) t.yaw += Math.min(delta, 0.1) * 0.2;
      camera.position.set(0, 2.4, 3);
      yaw = t.yaw;
      el = 0.28 + t.el;
      fov = 74;
    }
    if (lens.aspect < 1.2) fov = Math.min(92, fov * (1 + (1.2 - lens.aspect) * 0.45));
    camera.lookAt(camera.position.x + Math.sin(yaw) * Math.cos(el), camera.position.y + Math.sin(el), camera.position.z - Math.cos(yaw) * Math.cos(el));
    if (Math.abs(lens.fov - fov) > 0.05) {
      lens.fov = fov;
      lens.updateProjectionMatrix();
    }
  });
  return null;
}

/** Says when the first whole picture is up (whatever stands in for it can go). */
function Painted({ crowd, onPainted }: { /** The fans have taken their seats. */ crowd: RefObject<boolean>; onPainted: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    if (crowd.current) frames.current += 1;
    if (frames.current === 3) onPainted();
  });
  return null;
}

const QUIET: SideCues = { you: null, them: null };

export function GroundTour({ kit, view, wear = 0.12, partyAt = 0, homeOnly = false, score = null, onPainted, camera = true, children }: {
  kit: GroundKit;
  view: TourView;
  wear?: number;
  /** performance.now() when the home fans last had something to celebrate; 0: nothing yet. */
  partyAt?: number;
  /** Without the visitors' corner. */
  homeOnly?: boolean;
  score?: [number, number] | null;
  onPainted?: () => void;
  /** False: the caller brings its own camera. */
  camera?: boolean;
  children?: ReactNode;
}) {
  const { ground, light } = kit;
  const still = !!useReducedMotion();
  const dpr = useCanvasDpr();
  const clock = useCallback(() => (still ? 1 : performance.now() / 1000), [still]);
  const crowd = useRef(false);
  const onCrowd = useCallback(() => {
    crowd.current = true;
  }, []);
  // Asked every frame: the same two objects each time.
  const cheer = useMemo<SideCues>(() => ({ you: { scene: PARTY, key: String(partyAt), boost: 1.2, keepFar: false }, them: null }), [partyAt]);
  const sides = useCallback(() => (partyAt > 0 && performance.now() - partyAt < PARTY_S * 1000 ? cheer : QUIET), [cheer, partyAt]);
  return (
    <Canvas dpr={dpr} resize={{ offsetSize: true }} camera={{ position: [0, 8, 30], fov: 50, near: 0.2, far: 300 }} gl={{ antialias: true }} style={{ touchAction: 'none' }} aria-hidden>
      <color attach="background" args={[light.sky]} />
      <fog attach="fog" args={light.fog} />
      <hemisphereLight args={light.hemi} />
      <directionalLight color={light.sun[0]} intensity={light.sun[1]} position={light.sun[2]} />
      <directionalLight intensity={light.fill} position={[-20, 24, -18]} />
      <GroundGrass ground={ground} wear={wear} />
      <LabPitch />
      <Stadium3D key={ground.id} scene={IDLE} clock={clock} kit={kit} teams={homeOnly ? null : TEAMS} sides={sides} exterior exteriorOptions={EXTERIOR} hideNear={view === 'match'} score={score} onCrowd={onCrowd} />
      {camera && <TourCamera ground={ground} view={view} still={still} />}
      {onPainted && <Painted crowd={crowd} onPainted={onPainted} />}
      {children}
    </Canvas>
  );
}
