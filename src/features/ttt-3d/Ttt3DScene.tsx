'use client';

/**
 * 3D Tic-Tac-Toe — the WebGL half (client only, lazy: the 2D board is up before this loads). The Quiz Match stadium
 * and crowd round a giant 3×3 board painted on the pitch; both players' full-body avatars wait on the near side; the
 * director (ttt3d.director) plays the game's events. Everything you read — the row and column headers, the names in
 * the squares — is DOM projected onto the board, never text in the 3D image; the squares themselves are DOM buttons.
 */

import { Component, Suspense, memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Stadium3D, type SideCues, type StandTeams } from '@/features/stadium/Stadium3D';
import { StadiumPitch } from '@/features/stadium/StadiumLab';
import { useCanvasDpr } from '@/features/stadium/canvasFrameBudget';
import type { CrowdScene } from '@/features/stadium/crowd/scenes';
import { makeBallMaterial } from '@/features/zone-match/zoneMatch3d.balls';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { StageFrameDriver, type Frameloop } from '@/features/stage/StageFrameDriver';
import { StageMeter, StageWatchdog, TIER_SPEC, type FpsMeter, type StageTier } from '@/features/stage/stageQuality';
import { StageFigure, emptyFigure, placeFigure, type FigureEls } from '@/features/stage/StageFigures';
import { LiteStands } from '@/features/stage/LiteStands';
import type { CrowdHalf } from '@/features/stage/stageCrowd';
import type { AvatarCustomization } from '@/types/game';
import type { TttBoard } from './ttt3d.fixtures';
import type { Claim, SceneEvent, Seat, TttState } from './ttt3d.game';
import { TttDirector, FOV, type BallState, type SeatItems } from './ttt3d.director';
import { CELL, COL_HEAD, HALF, ROW_HEAD, cellCenter } from './ttt3d.layout';

export interface SceneInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** What the scene reads every frame (a ref: the game's re-renders never reach the canvas). */
export interface TttSceneInput {
  cells: readonly (Claim | null)[];
  line: { cells: readonly number[]; by: Seat } | null;
  events: readonly SceneEvent[];
  status: TttState['status'];
  /** Whose turn it is, while the clock runs (a ring under them). */
  active: Seat | null;
  /** You can pick a square now. */
  picking: boolean;
  selected: number | null;
  items: Record<Seat, SeatItems & { ball: BallStyle }>;
  /** Each seat's colour on the board (their kit's / club's main colour). */
  colors: Record<Seat, string>;
  insets: SceneInsets;
  reduced: boolean;
}

export interface TttSceneProps {
  input: RefObject<TttSceneInput>;
  board: TttBoard;
  names: Record<Seat, string>;
  looks: Record<Seat, AvatarCustomization>;
  colors: Record<Seat, string>;
  teams: StandTeams;
  tier: Exclude<StageTier, '2d'>;
  meter: FpsMeter;
  onSlow: () => void;
  onPainted: () => void;
  onFailure: () => void;
  onCell: (cell: number) => void;
}

class CanvasFailureBoundary extends Component<{ onFailure: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const now = () => performance.now() / 1000;
const claimLabel = (c: Claim | null) => (c ? `${c.name} (${c.by === 'you' ? 'yours' : "rival's"})` : '');

/** Property writes on plain registries, three.js objects and DOM nodes the frame loop owns (module scope on purpose). */
function assign<T extends object, K extends keyof T>(o: T, key: K, value: T[K]) {
  o[key] = value;
}
function keepAt<T>(list: (T | null)[], i: number, el: T | null) {
  list[i] = el;
}
const SEATS: Seat[] = ['you', 'rival'];

/** The DOM nodes the projector places every frame. */
interface OverlayEls {
  cols: (HTMLDivElement | null)[];
  rows: (HTMLDivElement | null)[];
  labels: (HTMLDivElement | null)[];
  hits: (HTMLButtonElement | null)[];
  layer: HTMLDivElement | null;
}

/* ── per-frame drivers ───────────────────────────────────────────────── */

/**
 * Before anything draws: new game events into the director, the crowd's scenes for this frame, the actors and the
 * camera (framed into the open area between the HUD's covered edges, as Quiz Match's DirectorLoop).
 */
function Driver({ director, input, onBase, sides }: { director: TttDirector; input: RefObject<TttSceneInput>; onBase: (scene: CrowdScene) => void; sides: RefObject<SideCues & { tifo: { id: string; half: CrowdHalf } | null }> }) {
  const area = useRef<SceneInsets | null>(null);
  const base = useRef<CrowdScene | null>(null);
  useFrame((state, delta) => {
    const t = now();
    const inp = input.current;
    const camera = state.camera as THREE.PerspectiveCamera;
    const width = Math.max(1, state.size.width);
    const height = Math.max(1, state.size.height);
    const goal = inp.insets;
    let a = area.current;
    if (!a) a = area.current = { ...goal };
    else {
      const k = 1 - Math.exp(-7 * Math.min(delta, 0.1));
      let moving = false;
      for (const edge of ['top', 'bottom', 'left', 'right'] as const) {
        const next = a[edge] + (goal[edge] - a[edge]) * k;
        a[edge] = Math.abs(goal[edge] - next) < 0.5 ? goal[edge] : next;
        if (a[edge] !== goal[edge]) moving = true;
      }
      if (moving) director.keepBusy(t + 0.15);
    }
    const openW = Math.min(width, Math.max(160, width - a.left - a.right));
    const openH = Math.min(height, Math.max(160, height - a.top - a.bottom));
    camera.setViewOffset(openW, openH, -a.left, -a.top, width, height);
    const aspect = openW / openH;
    if (Math.abs(camera.aspect - aspect) > 1e-4 || camera.fov !== FOV) {
      camera.aspect = aspect;
      camera.fov = FOV;
      camera.updateProjectionMatrix();
    }
    director.setAspect(aspect, t);
    director.sync(inp.reduced, inp.items);
    director.consume(inp.events, t);
    director.reconcile(inp.cells, inp.line, t);
    const f = director.crowd.frame(t);
    assign(sides, 'current', { you: f.sides.you, them: f.sides.them, tifo: f.tifo });
    if (f.base !== base.current) {
      base.current = f.base;
      onBase(f.base);
    }
    director.update(t, delta, aspect);
    camera.position.copy(director.camPos);
    camera.lookAt(director.camLook);
    camera.updateMatrixWorld();
  }, -3);
  return null;
}

function Lights({ shadows }: { shadows: boolean }) {
  return (
    <>
      <ambientLight intensity={0.35} color="#C7DBFF" />
      <hemisphereLight args={['#EAF5FF', '#163b2d', 1.1]} />
      <directionalLight
        position={[6, 22, 12]}
        intensity={2.3}
        color="#FFF8DF"
        castShadow={shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-10, 8, 6]} intensity={0.9} color="#9FC8FF" />
    </>
  );
}

/* ── the board ───────────────────────────────────────────────────────── */

/** A square frame on the ground (a 4-sided ring turned 45°), half-size `h`, `w` thick. */
function squareRing(h: number, w: number) {
  const g = new THREE.RingGeometry((h - w) * Math.SQRT2, h * Math.SQRT2, 4, 1);
  g.rotateZ(Math.PI / 4);
  return g;
}

function Board({ director, input, board }: { director: TttDirector; input: RefObject<TttSceneInput>; board: TttBoard }) {
  const tiles = useRef<(THREE.Mesh | null)[]>([]);
  const select = useRef<THREE.Mesh>(null);
  const line = useRef<THREE.Group>(null);
  const lineCore = useRef<THREE.MeshBasicMaterial>(null);
  const lineGlow = useRef<THREE.MeshBasicMaterial>(null);
  const tileGeo = useMemo(() => new THREE.PlaneGeometry(CELL - 0.22, CELL - 0.22), []);
  const frameGeo = useMemo(() => squareRing(CELL / 2 - 0.06, 0.26), []);
  const borderGeo = useMemo(() => squareRing(HALF + 0.2, 0.12), []);
  const materials = useMemo(() => Array.from({ length: 9 }, () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.08, depthWrite: false, toneMapped: false })), []);
  useEffect(
    () => () => {
      tileGeo.dispose();
      frameGeo.dispose();
      borderGeo.dispose();
      materials.forEach((m) => m.dispose());
    },
    [tileGeo, frameGeo, borderGeo, materials],
  );
  const white = useMemo(() => new THREE.Color('#ffffff'), []);
  const tint = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const t = now();
    const inp = input.current;
    for (let i = 0; i < 9; i += 1) {
      const mesh = tiles.current[i];
      if (!mesh) continue;
      const pop = director.tilePop(i, t);
      mesh.visible = pop > 0.001;
      mesh.scale.setScalar(Math.max(0.001, pop));
      const fill = director.tileFill(i, t);
      const m = materials[i];
      if (fill) {
        tint.set(inp.colors[fill.by]);
        m.color.copy(white).lerp(tint, Math.min(1, fill.k * 1.2));
        assign(m, 'opacity', 0.08 + 0.5 * fill.k);
      } else if (inp.selected === i) {
        m.color.set(inp.colors.you);
        assign(m, 'opacity', 0.22 + (inp.reduced ? 0 : 0.1 * Math.sin(t * 6)));
      } else {
        m.color.copy(white);
        assign(m, 'opacity', 0.08);
      }
    }
    const s = select.current;
    if (s) {
      s.visible = inp.selected !== null;
      if (inp.selected !== null) {
        const c = cellCenter(inp.selected);
        s.position.set(c.x, 0.035, c.z);
        (s.material as THREE.MeshBasicMaterial).color.set(inp.colors.you);
        (s.material as THREE.MeshBasicMaterial).opacity = inp.reduced ? 0.9 : 0.75 + 0.25 * Math.sin(t * 6);
      }
    }
    const g = line.current;
    const l = director.line;
    if (g) {
      g.visible = l !== null && t >= l.at;
      if (l && g.visible) {
        const a = cellCenter(l.cells[0]);
        const b = cellCenter(l.cells[2]);
        const k = Math.min(1, (t - l.at) / 0.45);
        const e = k * k * (3 - 2 * k);
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.hypot(dx, dz) + CELL * 0.7;
        g.position.set(a.x + dx * 0.5 * e - (dx / Math.hypot(dx, dz)) * (CELL * 0.35) * (1 - e), 0.08, a.z + dz * 0.5 * e - (dz / Math.hypot(dx, dz)) * (CELL * 0.35) * (1 - e));
        g.rotation.y = -Math.atan2(dz, dx);
        g.scale.set(Math.max(0.001, e) * len, 1, 1);
        const color = inp.colors[l.by];
        lineCore.current?.color.set(color);
        if (lineGlow.current) {
          lineGlow.current.color.set(color);
          lineGlow.current.opacity = inp.reduced ? 0.45 : 0.35 + 0.25 * Math.sin(t * 5);
        }
        if (t - l.at < 3) director.keepBusy(t + 0.1);
      }
    }
  });
  const span = CELL * 3;
  return (
    <group>
      {/* The board's dark felt, so the squares read on any grass. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} renderOrder={1}>
        <planeGeometry args={[span + 0.7, span + 0.7]} />
        <meshBasicMaterial color="#07122b" transparent opacity={0.8} depthWrite={false} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const c = cellCenter(i);
        return (
          <mesh key={i} ref={(m) => { tiles.current[i] = m; }} geometry={tileGeo} material={materials[i]} rotation={[-Math.PI / 2, 0, 0]} position={[c.x, 0.02, c.z]} renderOrder={2} />
        );
      })}
      {/* The grid: two lines each way, and the border. */}
      {[-0.5, 0.5].map((k) => (
        <group key={k}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[k * CELL, 0.03, 0]} renderOrder={3}>
            <planeGeometry args={[0.16, span]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.9} depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, k * CELL]} renderOrder={3}>
            <planeGeometry args={[span, 0.16]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.9} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} geometry={borderGeo} renderOrder={3}>
        <meshBasicMaterial color="#ffffff" transparent opacity={0.55} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={select} geometry={frameGeo} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={4}>
        <meshBasicMaterial transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {/* The headers' slabs (their words are DOM): a stripe in the category's colour on the board side. */}
      {board.cols.map((cat, i) => (
        <group key={`c${i}`} position={[(i - 1) * CELL, 0.015, COL_HEAD.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[CELL - 0.25, COL_HEAD.depth]} />
            <meshBasicMaterial color="#0B1630" transparent opacity={0.88} depthWrite={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, COL_HEAD.depth / 2 - 0.09]}>
            <planeGeometry args={[CELL - 0.25, 0.18]} />
            <meshBasicMaterial color={cat.color} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {board.rows.map((cat, i) => (
        <group key={`r${i}`} position={[ROW_HEAD.x, 0.015, (i - 1) * CELL]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[ROW_HEAD.width, CELL - 0.25]} />
            <meshBasicMaterial color="#0B1630" transparent opacity={0.88} depthWrite={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROW_HEAD.width / 2 - 0.09, 0.005, 0]}>
            <planeGeometry args={[0.18, CELL - 0.25]} />
            <meshBasicMaterial color={cat.color} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* Three in a row: a lit bar through the line (unit length along x, scaled), with a soft glow under it. */}
      <group ref={line} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} renderOrder={5}>
          <planeGeometry args={[1, 1.9]} />
          <meshBasicMaterial ref={lineGlow} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh renderOrder={6}>
          <boxGeometry args={[1, 0.12, 0.5]} />
          <meshBasicMaterial ref={lineCore} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/** The balls: one per square (the claim's flight ends there), in the claimer's skin, each with a contact shadow. */
function Balls({ director, input, shadows }: { director: TttDirector; input: RefObject<TttSceneInput>; shadows: boolean }) {
  const balls = useRef<(THREE.Mesh | null)[]>([]);
  const discs = useRef<(THREE.Mesh | null)[]>([]);
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 40, 28), []);
  const discGeo = useMemo(() => new THREE.CircleGeometry(1, 28), []);
  const discMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#020805', transparent: true, opacity: 0.38, depthWrite: false }), []);
  const styles = useRef<Record<Seat, BallStyle | null>>({ you: null, rival: null });
  const materials = useRef<Record<Seat, THREE.MeshStandardMaterial | null>>({ you: null, rival: null });
  useEffect(
    () => () => {
      geometry.dispose();
      discGeo.dispose();
      discMat.dispose();
      SEATS.forEach((s) => materials.current[s]?.dispose());
    },
    [geometry, discGeo, discMat],
  );
  const state = useMemo<BallState>(() => ({ visible: false, x: 0, y: 0, z: 0, r: 1, spin: 0 }), []);
  useFrame(() => {
    const t = now();
    const inp = input.current;
    for (const seat of SEATS) {
      const style = inp.items[seat].ball;
      if (styles.current[seat] !== style) {
        materials.current[seat]?.dispose();
        materials.current[seat] = makeBallMaterial(style);
        styles.current[seat] = style;
      }
    }
    for (let i = 0; i < 9; i += 1) {
      const mesh = balls.current[i];
      const disc = discs.current[i];
      if (!mesh || !disc) continue;
      const b = director.ball(i, t, state);
      const owner = director.label(i, t)?.by ?? 'you';
      mesh.visible = b.visible;
      disc.visible = b.visible;
      if (!b.visible) continue;
      const mat = materials.current[owner];
      if (mat && mesh.material !== mat) mesh.material = mat;
      mesh.position.set(b.x, b.y, b.z);
      mesh.scale.setScalar(b.r);
      mesh.rotation.set(b.spin, b.spin * 0.4, 0);
      disc.position.set(b.x, 0.04, b.z);
      const lift = Math.max(0, b.y - b.r);
      disc.scale.setScalar(b.r * (0.95 + lift * 0.12));
    }
  });
  return (
    <>
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i}>
          <mesh ref={(m) => { discs.current[i] = m; }} geometry={discGeo} material={discMat} rotation={[-Math.PI / 2, 0, 0]} visible={false} />
          <mesh ref={(m) => { balls.current[i] = m; }} geometry={geometry} castShadow={shadows} visible={false} />
        </group>
      ))}
    </>
  );
}

/** A ring under whoever's turn it is, in their colour. */
function TurnRing({ director, input }: { director: TttDirector; input: RefObject<TttSceneInput> }) {
  const ring = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => new THREE.RingGeometry(0.85, 1.12, 40), []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(() => {
    const r = ring.current;
    if (!r) return;
    const seat = input.current.active;
    r.visible = seat !== null;
    if (!seat) return;
    const p = director.pose(seat);
    r.position.set(p.x, 0.04, p.z);
    const m = r.material as THREE.MeshBasicMaterial;
    m.color.set(input.current.colors[seat]);
    m.opacity = input.current.reduced ? 0.8 : 0.6 + 0.3 * Math.sin(now() * 5);
  });
  return (
    <mesh ref={ring} geometry={geo} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
      <meshBasicMaterial transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * After the camera is set: the figures (every frame), and the DOM headers, name chips and square buttons — moved only
 * when the view changed (the game view holds still, so most frames write nothing).
 */
interface ProjectorMemo {
  key: string;
  on: number;
  labels: string;
  posed: Record<Seat, number>;
}

const _v = new THREE.Vector3();

function projectOverlay(director: TttDirector, figures: Record<Seat, FigureEls>, overlay: OverlayEls, inp: TttSceneInput, camera: THREE.Camera, size: { width: number; height: number }, last: ProjectorMemo) {
  const t = now();
  // A figure that is only breathing is re-posed at most 30 times a second (every other frame of a 60 fps burst).
  for (const seat of SEATS) placeFigure(figures[seat], director.pose(seat), camera, size, t, 1, !director.idle(seat) || t - last.posed[seat] > 0.03);
  for (const seat of SEATS) if (!director.idle(seat) || t - last.posed[seat] > 0.03) last.posed[seat] = t;
  // Words on the board only while the camera is up over it (a low shot would bend them out of their squares).
  const on = director.wordsOn(t) ? 1 : 0;
  const e = camera.matrixWorld.elements;
  const p = camera.projectionMatrix.elements;
  const key = `${size.width}x${size.height}:${e[12].toFixed(2)},${e[13].toFixed(2)},${e[14].toFixed(2)},${e[8].toFixed(3)},${e[9].toFixed(3)}:${p[0].toFixed(3)},${p[8].toFixed(3)},${p[9].toFixed(3)}`;
  if (overlay.layer && last.on !== on) {
    overlay.layer.style.opacity = String(on);
    // Hidden words are not focusable or clickable either; laid out afresh when they come back.
    overlay.layer.style.visibility = on ? 'visible' : 'hidden';
    last.on = on;
    last.key = '';
  }
  if (!on) return;
  // Name chips appear as their ball lands.
  let labels = '';
  for (let i = 0; i < 9; i += 1) {
    const l = director.label(i, t);
    const el = overlay.labels[i];
    const shown = l?.on ? '1' : '0';
    labels += shown;
    if (el && el.style.opacity !== shown) el.style.opacity = shown;
    if (el && l) {
      const text = el.firstElementChild as HTMLElement | null;
      if (text && text.textContent !== l.name) text.textContent = l.name;
      const bg = inp.colors[l.by];
      if (el.dataset.bg !== bg) {
        el.dataset.bg = bg;
        el.style.background = bg;
      }
    }
  }
  if (key === last.key && labels === last.labels) return;
  last.key = key;
  last.labels = labels;
  const project = (x: number, z: number) => {
    _v.set(x, 0, z).project(camera);
    return { x: ((_v.x + 1) / 2) * size.width, y: ((1 - _v.y) / 2) * size.height };
  };
  const place = (el: HTMLElement | null, x0: number, z0: number, x1: number, z1: number) => {
    if (!el) return;
    const a = project(x0, z0);
    const b = project(x1, z1);
    const c = project((x0 + x1) / 2, (z0 + z1) / 2);
    const w = Math.abs(b.x - a.x);
    el.style.width = `${w.toFixed(0)}px`;
    el.style.fontSize = `${Math.max(9, Math.min(14, w / 8.5)).toFixed(1)}px`;
    el.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
  };
  for (let i = 0; i < 3; i += 1) {
    const x = (i - 1) * CELL;
    place(overlay.cols[i], x - CELL / 2 + 0.2, COL_HEAD.z, x + CELL / 2 - 0.2, COL_HEAD.z);
    const z = (i - 1) * CELL;
    place(overlay.rows[i], ROW_HEAD.x - ROW_HEAD.width / 2 + 0.15, z, ROW_HEAD.x + ROW_HEAD.width / 2 - 0.25, z);
  }
  for (let i = 0; i < 9; i += 1) {
    const c = cellCenter(i);
    const label = overlay.labels[i];
    if (label) {
      const a = project(c.x - CELL / 2 + 0.3, c.z + CELL * 0.33);
      const b = project(c.x + CELL / 2 - 0.3, c.z + CELL * 0.33);
      label.style.maxWidth = `${Math.abs(b.x - a.x).toFixed(0)}px`;
      label.style.fontSize = `${Math.max(9, Math.min(13, Math.abs(b.x - a.x) / 9)).toFixed(1)}px`;
      label.style.transform = `translate3d(${((a.x + b.x) / 2).toFixed(1)}px, ${a.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
    const hit = overlay.hits[i];
    if (hit) {
      const pts = TttDirector.corners(i).map(([x, z]) => project(x, z));
      const minX = Math.min(...pts.map((q) => q.x));
      const minY = Math.min(...pts.map((q) => q.y));
      const maxX = Math.max(...pts.map((q) => q.x));
      const maxY = Math.max(...pts.map((q) => q.y));
      hit.style.transform = `translate3d(${minX.toFixed(1)}px, ${minY.toFixed(1)}px, 0)`;
      hit.style.width = `${(maxX - minX).toFixed(0)}px`;
      hit.style.height = `${(maxY - minY).toFixed(0)}px`;
      hit.style.clipPath = `polygon(${pts.map((q) => `${(q.x - minX).toFixed(1)}px ${(q.y - minY).toFixed(1)}px`).join(', ')})`;
    }
  }
}

function Projector({ director, figures, overlay, input }: { director: TttDirector; figures: Record<Seat, FigureEls>; overlay: OverlayEls; input: RefObject<TttSceneInput> }) {
  const last = useRef<ProjectorMemo>({ key: '', on: -1, labels: '', posed: { you: 0, rival: 0 } });
  useFrame(({ camera, size }) => projectOverlay(director, figures, overlay, input.current, camera, size, last.current));
  return null;
}

function PaintSignal({ onPainted }: { onPainted: () => void }) {
  const sent = useRef(false);
  useFrame(() => {
    if (sent.current) return;
    sent.current = true;
    requestAnimationFrame(() => onPainted());
  });
  return null;
}

/** The stands: the instanced crowd (high / medium) or painted terraces (low). */
function Stands({ tier, teams, base, sides }: { tier: Exclude<StageTier, '2d'>; teams: StandTeams; base: CrowdScene | null; sides: RefObject<SideCues & { tifo: { id: string; half: CrowdHalf } | null }> }) {
  const spec = TIER_SPEC[tier];
  const [clock] = useState(() => now);
  const [sideFn] = useState(() => () => ({ you: sides.current.you, them: sides.current.them }));
  const [tifoFn] = useState(() => () => sides.current.tifo);
  const [lamps] = useState(() => () => 0.9);
  if (!spec.crowd) return <LiteStands teams={teams} tifo={tifoFn} />;
  if (!base) return null;
  return <Stadium3D scene={base} clock={clock} teams={teams} sides={sideFn} hideNear exterior={spec.exterior} exteriorOptions={EXTERIOR} glow={lamps} sponsors="tic-tac-toe" />;
}

const EXTERIOR = { skyRadius: 150, cull: 'near', beams: 0.45, pool: 0.25 } as const;

function Ttt3DScene({ input, board, names, looks, colors, teams, tier, meter, onSlow, onPainted, onFailure, onCell }: TttSceneProps) {
  const [director] = useState(() => {
    const d = new TttDirector(teams);
    const inp = input.current;
    d.reduced = inp.reduced;
    d.items = { you: inp.items.you, rival: inp.items.rival };
    d.init(inp.cells, inp.line, inp.events, inp.status === 'intro', now());
    return d;
  });
  useEffect(() => {
    director.setTeams(teams);
  }, [director, teams]);
  const spec = TIER_SPEC[tier];
  const autoDpr = useCanvasDpr();
  const dpr = tier === 'high' ? autoDpr : spec.dpr;
  const [frameloop, setFrameloop] = useState<Frameloop>('demand');
  const [base, setBase] = useState<CrowdScene | null>(null);
  const sides = useRef<SideCues & { tifo: { id: string; half: CrowdHalf } | null }>({ you: null, them: null, tifo: null });
  const figures = useMemo<Record<Seat, FigureEls>>(() => ({ you: emptyFigure(), rival: emptyFigure() }), []);
  const overlay = useMemo<OverlayEls>(() => ({ cols: [], rows: [], labels: [], hits: [], layer: null }), []);
  const wantFps = useCallback(() => (director.busy(now()) ? 60 : spec.idleFps), [director, spec.idleFps]);
  const [picking, setPicking] = useState(false);
  const [claimed, setClaimed] = useState<string[]>(() => input.current.cells.map(claimLabel));
  // The buttons' enabled state follows the game (a light poll: the scene never re-renders from the game itself).
  useEffect(() => {
    const id = window.setInterval(() => {
      const inp = input.current;
      setPicking((p) => (p === inp.picking ? p : inp.picking));
      setClaimed((c) => (c.every((v, i) => v === claimLabel(inp.cells[i])) ? c : inp.cells.map(claimLabel)));
    }, 120);
    return () => window.clearInterval(id);
  }, [input]);

  return (
    <div className="absolute inset-0 isolate" data-ttt3d-tier={tier}>
      <CanvasFailureBoundary onFailure={onFailure}>
        <Canvas
          className="!absolute inset-0"
          frameloop={frameloop}
          dpr={dpr}
          shadows={spec.shadows ? { type: THREE.PCFShadowMap } : false}
          camera={{ position: [0, 40, 40], fov: FOV, near: 0.1, far: 420 }}
          gl={{ antialias: spec.antialias, alpha: false, powerPreference: 'high-performance' }}
          // A lost context (iOS under memory pressure) never comes back by itself: back to the 2D board.
          onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', (e) => {
            if (!gl.domElement.isConnected) return; // a canvas swapped out on a tier change, not a failure
            e.preventDefault();
            onFailure();
          }, { once: true })}
        >
          <color attach="background" args={['#07111d']} />
          <fog attach="fog" args={['#07111d', 70, 190]} />
          <Driver director={director} input={input} onBase={setBase} sides={sides} />
          <Lights shadows={spec.shadows} />
          <StadiumPitch />
          <Suspense fallback={null}>
            <Stands tier={tier} teams={teams} base={base} sides={sides} />
          </Suspense>
          <Board director={director} input={input} board={board} />
          <Balls director={director} input={input} shadows={spec.shadows} />
          <TurnRing director={director} input={input} />
          <Projector director={director} figures={figures} overlay={overlay} input={input} />
          <StageFrameDriver wantFps={wantFps} onFrameloop={setFrameloop} />
          <StageWatchdog onSlow={onSlow} />
          <StageMeter meter={meter} />
          <PaintSignal onPainted={onPainted} />
        </Canvas>
      </CanvasFailureBoundary>
      {/* A soft vignette, darker at the top so the HUD over the stands reads. */}
      <div className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(4,8,18,0.62) 0%, rgba(4,8,18,0.15) 18%, transparent 32%), radial-gradient(130% 95% at 50% 50%, transparent 62%, rgba(3,6,14,0.45) 100%)' }} />
      <div className="pointer-events-none absolute inset-0 overflow-hidden font-poppins">
        <div ref={(el) => assign(overlay, 'layer', el)} className="absolute inset-0 transition-opacity duration-300">
          {board.cols.map((cat, i) => (
            <div key={`c${i}`} ref={(el) => keepAt(overlay.cols, i, el)} className="absolute left-0 top-0 text-center [overflow-wrap:anywhere] font-extrabold uppercase leading-tight text-white" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.6)' }}>
              {cat.label}
            </div>
          ))}
          {board.rows.map((cat, i) => (
            <div key={`r${i}`} ref={(el) => keepAt(overlay.rows, i, el)} className="absolute left-0 top-0 text-center [overflow-wrap:anywhere] font-extrabold uppercase leading-tight text-white" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.6)' }}>
              {cat.label}
            </div>
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <div key={`l${i}`} ref={(el) => keepAt(overlay.labels, i, el)} className="absolute left-0 top-0 rounded-full px-2 py-[2px] font-bold leading-tight text-white opacity-0 shadow-[0_2px_8px_rgba(0,0,0,0.45)] transition-opacity duration-300">
              <span dir="auto" className="block text-center [overflow-wrap:anywhere]" />
            </div>
          ))}
          {Array.from({ length: 9 }, (_, i) => {
            const row = board.rows[Math.floor(i / 3)].label;
            const col = board.cols[i % 3].label;
            const open = picking && !claimed[i];
            return (
              <button
                key={`h${i}`}
                ref={(el) => keepAt(overlay.hits, i, el)}
                type="button"
                aria-label={`${row} × ${col}${claimed[i] ? `: ${claimed[i]}` : ''}`}
                disabled={!open}
                tabIndex={open ? 0 : -1}
                onClick={() => onCell(i)}
                data-ttt-cell={i}
                className="absolute left-0 top-0 outline-none transition-colors hover:bg-white/15 focus-visible:bg-white/25"
                style={{ pointerEvents: open ? 'auto' : 'none' }}
              />
            );
          })}
        </div>
        {/* The players, over the board's words (they stand in front of it). */}
        <div className="absolute inset-0">
          {SEATS.map((seat) => (
            <StageFigure
              key={seat}
              customization={looks[seat]}
              seed={seat === 'you' ? 0 : 3}
              els={figures[seat]}
              plate={names[seat]}
              plateColor={colors[seat]}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Memoised: the lab re-renders on game changes; the scene reads the game through its input ref. */
export default memo(Ttt3DScene);
