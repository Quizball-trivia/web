'use client';

/**
 * The match stage's WebGL half (client only, lazy: the game's 2D UI is up before this loads). The Quiz Match stadium
 * and crowd round the pitch, every seat's full-body avatar standing in the open part of the screen, their balls,
 * teammates for a lineup, and whatever they hold up (a paddle in their tifo, a trophy). It reads the game only through
 * the cue in its input ref; nothing here re-renders while a game plays.
 */

import { Component, Suspense, memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Stadium3D, type SideCues, type StandTeams } from '@/features/stadium/Stadium3D';
import type { StadiumTheme } from '@/features/stadium/theme';
import type { GroundKit } from '@/features/stadium/ground/kit';
import { THEME_DETAIL } from '@/features/stadiums/themes';
import { stageBurst, stageBursting, type StageShot } from './stageExtras';
import { StadiumPitch } from '@/features/stadium/StadiumLab';
import { useCanvasDpr } from '@/features/stadium/canvasFrameBudget';
import type { CrowdScene } from '@/features/stadium/crowd/scenes';
import { makeBallMaterial } from '@/features/zone-match/zoneMatch3d.balls';
import { ballImage, type BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { tifoGrid, tifoSignature } from '@/features/locker-games/items';
import type { AvatarCustomization } from '@/types/game';
import { StageFrameDriver, type Frameloop } from './StageFrameDriver';
import { StageMeter, StageWatchdog, TIER_SPEC, type FpsMeter, type StageTier } from './stageQuality';
import { StageFigure, emptyFigure, placeFigure, pxPerUnitAt, toScreen, type FigureEls } from './StageFigures';
import { LiteStands } from './LiteStands';
import { FUTSAL_THEME, FutsalCourt } from './FutsalHall';
import type { CrowdHalf } from './stageCrowd';
import type { StageCue, StageProp } from './stageCue';
import { GROUND_FAR, GROUND_HEIGHT, STAGE_FOV, StageDirector, type BallState, type StageGround, type StageLayout, type StageSeatItems } from './stage.director';
import { SetAnchors } from './set/SetAnchors';
import type { StageSetLayout, StageSetLink } from './set/stageSet';
import { layoutBox, mapQuad, quadMatrix3d } from './homography';
import { SceneSignal } from '@/lib/graphics/SceneSignal';

export interface StageSeatView {
  name: string;
  look: AvatarCustomization;
  color: string;
}

/** What the scene reads every frame (a ref: the game's re-renders never reach the canvas). */
export interface StageSceneInput {
  cue: StageCue;
  layout: StageLayout;
  items: (StageSeatItems & { ball: BallStyle })[];
  reduced: boolean;
  /**
   * A board lying on the pitch: the game's own DOM element (laid out at w × h px, untransformed), which the scene maps
   * onto the ground every time the view changes; `world` is its size on the pitch.
   */
  ground: { el: HTMLElement | null; w: number; h: number; world: StageGround; uprights: { el: HTMLElement; anchor: HTMLElement }[] } | null;
  /** The game's own set: where the seats stand and what the camera keeps in view. */
  set?: { layout: StageSetLayout; link: StageSetLink } | null;
}

export interface StageSceneProps {
  input: RefObject<StageSceneInput>;
  seats: StageSeatView[];
  teams: StandTeams;
  tier: Exclude<StageTier, '2d'>;
  meter: FpsMeter;
  onSlow: () => void;
  onPainted: () => void;
  onFailure: (why: 'crash' | 'context_lost') => void;
  /** Each seat's tifo (printed on their paddle). */
  tifos: (string | null)[];
  /** Each seat's ball (the over-the-board flight is its 2D render). */
  ballStyles: BallStyle[];
  /** Over the game's UI: with a ground board, the figures and the flying ball go here (they stand on the board's edge). */
  namesOnScores?: boolean;
  front?: HTMLElement | null;
  /** The set's pinned DOM pieces (placed after the camera). */
  pins?: StageSetLink | null;
  /** The game's own 3D pieces, drawn inside the canvas (a dartboard, a track, a podium). */
  extra?: ReactNode;
  /** A camera shot the game holds (null: the director's camera). */
  shot?: RefObject<StageShot | null>;
  /** The equipped home stadium's look (stand shape, seats, roof, signature pieces). */
  stadium?: StadiumTheme | null;
  /** The home stadium drawn as the real ground it is modelled on. */
  kit?: GroundKit | null;
  /** Dev prototype: a ground board's claims as match kicks or street tricks. */
  kicks?: 'match' | 'street';
  /** Dev prototype: the ground — the stadium's grass, or an indoor futsal hall. */
  arena?: 'stadium' | 'futsal';
}

class CanvasFailureBoundary extends Component<{ onFailure: (why: 'crash') => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure('crash');
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const now = () => performance.now() / 1000;

function assign<T extends object, K extends keyof T>(o: T, key: K, value: T[K]) {
  o[key] = value;
}
function setStyle(el: HTMLElement, key: 'opacity' | 'transform' | 'width' | 'height' | 'pointerEvents' | 'zIndex', value: string) {
  if (el.style[key] !== value) el.style[key] = value;
}
function keepAt<T>(list: (T | null)[], i: number, el: T | null) {
  list[i] = el;
}

const _ndc = new THREE.Vector2();
const _ray = new THREE.Raycaster();
const _pitch = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _look = new THREE.Vector3();

type Sides = SideCues & { tifo: { id: string; half: CrowdHalf } | null };

/** Before anything draws: the open area into the camera's view offset, new cues into the director, the crowd, the camera. */
function Driver({ director, input, onBase, sides, lite, shot }: { director: StageDirector; input: RefObject<StageSceneInput>; onBase: (scene: CrowdScene) => void; sides: RefObject<Sides>; lite: boolean; shot?: RefObject<StageShot | null> }) {
  const base = useRef<CrowdScene | null>(null);
  // A game's shot blends in and out over the director's camera (w: 0 = director, 1 = the shot).
  const blend = useRef({ w: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: STAGE_FOV });
  const view = useRef<{ camera: THREE.Camera | null; width: number; height: number }>({ camera: null, width: 1, height: 1 });
  useFrame((state, delta) => {
    const t = now();
    const inp = input.current;
    const camera = state.camera as THREE.PerspectiveCamera;
    const width = Math.max(1, state.size.width);
    const height = Math.max(1, state.size.height);
    const l = inp.layout;
    director.setLayout({ ...l, width, height }, t, inp.ground ? inp.ground.world : null, inp.set?.layout ?? null);
    const openW = Math.min(width, Math.max(120, width - l.left - l.right));
    const openH = Math.min(height, Math.max(90, height - l.top - l.bottom));
    camera.setViewOffset(openW, openH, -l.left, -l.top, width, height);
    const aspect = openW / openH;
    const b = blend.current;
    const held = shot?.current ?? null;
    if (held) {
      b.pos.set(...held.pos);
      b.look.set(...held.look);
      b.fov = held.fov ?? STAGE_FOV;
    }
    const goal = held ? 1 : 0;
    if (b.w !== goal) {
      b.w = Math.abs(goal - b.w) < 0.002 ? goal : b.w + (goal - b.w) * (1 - Math.exp(-Math.min(delta, 0.1) * 3.5));
      stageBurst(0.3);
    }
    const fov = STAGE_FOV + (b.fov - STAGE_FOV) * b.w;
    if (Math.abs(camera.aspect - aspect) > 1e-4 || camera.fov !== fov) {
      camera.aspect = aspect;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    director.sync(inp.reduced, inp.items, lite);
    director.consume(inp.cue.events, t);
    const f = director.crowd.frame(t);
    assign(sides, 'current', { you: f.sides.you, them: f.sides.them, tifo: f.tifo });
    if (f.base !== base.current) {
      base.current = f.base;
      onBase(f.base);
    }
    director.update(t, delta);
    camera.position.copy(director.camPos).lerp(b.pos, b.w);
    camera.lookAt(_look.copy(director.camLook).lerp(b.look, b.w));
    camera.updateMatrixWorld();
    view.current.camera = camera;
    view.current.width = width;
    view.current.height = height;
  }, -3);
  useEffect(() => {
    director.setScreenToGround((x, y) => {
      const v = view.current;
      if (!v.camera) return null;
      _ndc.set((x / v.width) * 2 - 1, 1 - (y / v.height) * 2);
      _ray.setFromCamera(_ndc, v.camera);
      return _ray.ray.intersectPlane(_pitch, new THREE.Vector3());
    });
    return () => director.setScreenToGround(null);
  }, [director]);
  return null;
}

function Lights({ shadows }: { shadows: boolean }) {
  return (
    <>
      <ambientLight intensity={0.35} color="#C7DBFF" />
      <hemisphereLight args={['#EAF5FF', '#163b2d', 1.1]} />
      <directionalLight
        position={[6, 22, 18]}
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

/** One ball per seat (its own skin): at their feet for a strike, then flying into the far stand. */
function Balls({ director, input, count, shadows }: { director: StageDirector; input: RefObject<StageSceneInput>; count: number; shadows: boolean }) {
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 32, 22), []);
  const styles = useRef<(BallStyle | null)[]>([]);
  const materials = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  useEffect(
    () => () => {
      geometry.dispose();
      materials.current.forEach((m) => m?.dispose());
    },
    [geometry],
  );
  const state = useMemo<BallState>(() => ({ visible: false, x: 0, y: 0, z: 0, r: 1, spin: 0 }), []);
  useFrame(() => {
    const t = now();
    const inp = input.current;
    for (let i = 0; i < count; i += 1) {
      const mesh = meshes.current[i];
      if (!mesh) continue;
      const b = director.ball(i, t, state);
      // Over a ground board the ball is DOM (FrontBalls): a mesh would pass under the board's element.
      mesh.visible = b.visible && !inp.ground && !inp.set;
      if (!mesh.visible) continue;
      const style = inp.items[i]?.ball ?? 'classic';
      if (styles.current[i] !== style) {
        materials.current[i]?.dispose();
        materials.current[i] = makeBallMaterial(style);
        styles.current[i] = style;
      }
      if (mesh.material !== materials.current[i]) mesh.material = materials.current[i]!;
      mesh.position.set(b.x, b.y, b.z);
      mesh.scale.setScalar(b.r);
      mesh.rotation.set(b.spin, b.spin * 0.4, 0);
    }
  });
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} ref={(m) => keepAt(meshes.current, i, m)} geometry={geometry} castShadow={shadows} visible={false} />
      ))}
    </>
  );
}

/** Teammates for a lineup: simple kit-coloured players (instanced: two draw calls for every seat's ten). */
function Teammates({ director, colors, count }: { director: StageDirector; colors: string[]; count: number }) {
  const bodies = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const total = count * 10;
  const bodyGeo = useMemo(() => new THREE.CapsuleGeometry(0.34, 1.25, 4, 10), []);
  const headGeo = useMemo(() => new THREE.SphereGeometry(0.27, 14, 10), []);
  useEffect(
    () => () => {
      bodyGeo.dispose();
      headGeo.dispose();
    },
    [bodyGeo, headGeo],
  );
  const m = useMemo(() => new THREE.Matrix4(), []);
  const out = useMemo(() => ({ x: 0, z: 0, walking: false }), []);
  const color = useMemo(() => new THREE.Color(), []);
  useEffect(() => {
    const b = bodies.current;
    const h = heads.current;
    if (!b || !h) return;
    for (let i = 0; i < total; i += 1) {
      b.setColorAt(i, color.set(colors[Math.floor(i / 10)] ?? '#ffffff'));
      h.setColorAt(i, color.set('#d8a47f'));
    }
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
    if (h.instanceColor) h.instanceColor.needsUpdate = true;
  }, [colors, total, color]);
  useFrame(() => {
    const b = bodies.current;
    const h = heads.current;
    if (!b || !h) return;
    const t = now();
    let shown = 0;
    for (let i = 0; i < total; i += 1) {
      const p = director.teammate(Math.floor(i / 10), i % 10, t, out);
      if (!p) {
        m.makeScale(0, 0, 0);
      } else {
        shown += 1;
        const bob = p.walking ? Math.abs(Math.sin(t * 9 + i)) * 0.12 : 0;
        m.makeTranslation(p.x, 0.97 + bob, p.z);
      }
      b.setMatrixAt(i, m);
      if (p) m.makeTranslation(p.x, 2.12 + (p.walking ? Math.abs(Math.sin(t * 9 + i)) * 0.12 : 0), p.z);
      h.setMatrixAt(i, m);
    }
    b.count = total;
    h.count = total;
    b.visible = shown > 0;
    h.visible = shown > 0;
    b.instanceMatrix.needsUpdate = true;
    h.instanceMatrix.needsUpdate = true;
  });
  if (total === 0) return null;
  return (
    <>
      <instancedMesh ref={bodies} args={[bodyGeo, undefined, total]} frustumCulled={false} visible={false}>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[headGeo, undefined, total]} frustumCulled={false} visible={false}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </>
  );
}

/** A ring under whoever's turn it is, in their colour. */
function TurnRing({ director, seats }: { director: StageDirector; seats: StageSeatView[] }) {
  const ring = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => new THREE.RingGeometry(0.7, 0.95, 40), []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(() => {
    const r = ring.current;
    if (!r) return;
    const seat = director.turnSeat;
    r.visible = seat !== null;
    if (seat === null) return;
    const p = director.pose(seat);
    r.position.set(p.x, 0.04, p.z);
    const mat = r.material as THREE.MeshBasicMaterial;
    mat.color.set(seats[seat]?.color ?? '#ffffff');
    mat.opacity = director.reduced ? 0.85 : 0.6 + 0.3 * Math.sin(now() * 5);
  });
  return (
    <mesh ref={ring} geometry={geo} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
      <meshBasicMaterial transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

interface PropEls {
  paddle: (HTMLDivElement | null)[];
  trophy: (HTMLDivElement | null)[];
}

const _corner = new THREE.Vector3();

/**
 * The ground board on screen: its near edge where the pitch's is, drawn at a gentle fixed tilt from there (so the
 * words stay readable), and the upright overlays (headers, names) stood at their anchors' spots. Written only when
 * the view or the overlays changed.
 */
function placeGround(ground: NonNullable<StageSceneInput['ground']>, depth: number, camera: THREE.Camera, size: { width: number; height: number }, last: { key: string; el: HTMLElement | null }) {
  const el = ground.el;
  if (!el || ground.w <= 0 || ground.h <= 0 || depth <= 0) return;
  if (last.el !== el) {
    last.el = el;
    last.key = '';
  }
  const { w } = ground.world;
  const near: number[] = [];
  for (const x of [-w / 2, w / 2]) {
    _corner.set(x, 0, depth / 2).project(camera);
    near.push(((_corner.x + 1) / 2) * size.width, ((1 - _corner.y) / 2) * size.height);
  }
  const [lx, ly, rx, ry] = near;
  const nearW = rx - lx;
  const cx = (lx + rx) / 2;
  const top = (ly + ry) / 2 - nearW * (ground.h / ground.w) * GROUND_HEIGHT;
  const quad = [cx - (nearW * GROUND_FAR) / 2, top, cx + (nearW * GROUND_FAR) / 2, top, rx, ry, lx, ly];
  // The uprights' own keys too: a new board brings new uprights (and anchors) at the same size and place.
  const key = `${ground.w}x${ground.h}:${quad.map((v) => v.toFixed(1)).join(',')}:${ground.uprights.map((u) => u.el.dataset.upright).join('|')}`;
  if (key === last.key || !quad.every(Number.isFinite) || Math.abs(quad[4] - quad[6]) < 1) return;
  last.key = key;
  setStyle(el, 'transform', quadMatrix3d(ground.w, ground.h, quad));
  setStyle(el, 'opacity', '1');
  setStyle(el, 'pointerEvents', 'auto');
  for (const u of ground.uprights) {
    const box = layoutBox(u.anchor, el);
    if (!box) continue;
    const c = mapQuad(ground.w, ground.h, quad, box.x + box.w / 2, box.y + box.h / 2);
    const a = mapQuad(ground.w, ground.h, quad, box.x, box.y + box.h / 2);
    const b = mapQuad(ground.w, ground.h, quad, box.x + box.w, box.y + box.h / 2);
    setStyle(u.el, 'transform', `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0) translate(-50%, -50%)`);
    setStyle(u.el, 'width', `${Math.max(0, b.x - a.x).toFixed(0)}px`);
    // The anchor's height on the pitch: an upright that must not overlap its neighbours (a row header) keeps within it.
    const top = mapQuad(ground.w, ground.h, quad, box.x + box.w / 2, box.y);
    const bottom = mapQuad(ground.w, ground.h, quad, box.x + box.w / 2, box.y + box.h);
    u.el.style.setProperty('--upright-h', `${Math.max(0, bottom.y - top.y).toFixed(0)}px`);
    setStyle(u.el, 'opacity', '1');
  }
}

/** After the camera is set: the ground board, the figures (DOM billboards), what they hold up, and a ball over the board. */
function Projector({ director, figures, props, balls, cue, count }: { director: StageDirector; figures: FigureEls[]; props: PropEls; balls: (HTMLImageElement | null)[]; cue: RefObject<StageSceneInput>; count: number }) {
  const posed = useRef<number[]>([]);
  const groundKey = useRef<{ key: string; el: HTMLElement | null }>({ key: '', el: null });
  const ball = useMemo<BallState>(() => ({ visible: false, x: 0, y: 0, z: 0, r: 1, spin: 0 }), []);
  useFrame(({ camera, size }) => {
    const t = now();
    const inp = cue.current;
    if (inp.ground) placeGround(inp.ground, director.groundDepth, camera, size, groundKey.current);
    for (let i = 0; i < count; i += 1) {
      const img = balls[i];
      if (!img) continue;
      const b = inp.ground || inp.set ? director.ball(i, t, ball) : null;
      const at = b?.visible ? toScreen(camera, size, b.x, b.y, b.z) : null;
      setStyle(img, 'opacity', at ? '1' : '0');
      if (b && at) {
        const px = Math.max(8, 2 * b.r * pxPerUnitAt(camera, size, b.x, b.y, b.z));
        setStyle(img, 'transform', `translate3d(${(at.x - px / 2).toFixed(1)}px, ${(at.y - px / 2).toFixed(1)}px, 0) rotate(${(b.spin * 40).toFixed(0)}deg)`);
        setStyle(img, 'width', `${px.toFixed(0)}px`);
        setStyle(img, 'height', `${px.toFixed(0)}px`);
        // Under the figures while a trick's near leg or body covers it.
        setStyle(img, 'zIndex', b.behind ? '1' : '3000');
      }
    }
    const held = inp.cue.props;
    for (let i = 0; i < count; i += 1) {
      const els = figures[i];
      if (!els) continue;
      // A figure that is only breathing is re-posed at most 30 times a second.
      const fresh = !director.idle(i) || t - (posed.current[i] ?? 0) > 0.03;
      if (fresh) posed.current[i] = t;
      const head = placeFigure(els, director.pose(i), camera, size, t, 1, fresh);
      const prop: StageProp | undefined = held.get(i);
      for (const kind of ['paddle', 'trophy'] as const) {
        const el = props[kind][i];
        if (!el) continue;
        const on = head && prop === kind;
        setStyle(el, 'opacity', on ? '1' : '0');
        if (on) {
          const side = director.pose(i).x <= 0 ? 1 : -1;
          setStyle(el, 'transform', `translate3d(${(head.x + side * 18).toFixed(1)}px, ${(head.y - 6).toFixed(1)}px, 0) translate(-50%, -100%) rotate(${side * 8}deg)`);
        }
      }
    }
  });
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

function Stands({ tier, teams, base, sides, stadium, kit }: { kit: GroundKit | null; tier: Exclude<StageTier, '2d'>; teams: StandTeams; base: CrowdScene | null; sides: RefObject<Sides>; stadium: StadiumTheme | null }) {
  const spec = TIER_SPEC[tier];
  const [clock] = useState(() => now);
  const [sideFn] = useState(() => () => ({ you: sides.current.you, them: sides.current.them }));
  const [tifoFn] = useState(() => () => sides.current.tifo);
  const [lamps] = useState(() => () => 0.9);
  if (!spec.crowd) return <LiteStands teams={teams} tifo={tifoFn} />;
  if (!base) return null;
  return <Stadium3D scene={base} clock={clock} teams={teams} sides={sideFn} hideNear exterior={spec.exterior} exteriorOptions={EXTERIOR} glow={lamps} kit={kit} theme={stadium} detail={THEME_DETAIL[tier]} sponsors="stage" />;
}

const EXTERIOR = { skyRadius: 150, cull: 'near', beams: 0.45, pool: 0.25 } as const;

/** A bidder's paddle printed with its owner's tifo (drawn once into a small image). */
function Paddle({ tifo, colors }: { tifo: string | null; colors: [string, string] }) {
  const src = useMemo(() => {
    if (!tifo || typeof document === 'undefined') return null;
    const sig = tifoSignature(tifo, colors);
    const grid = tifoGrid(sig, 14, 12);
    const canvas = document.createElement('canvas');
    canvas.width = 56;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    grid.forEach((row, y) =>
      row.forEach((v, x) => {
        ctx.fillStyle = sig.palette[v] ?? sig.palette[0] ?? colors[0];
        ctx.fillRect(x * 4, y * 4, 4, 4);
      }),
    );
    return canvas.toDataURL();
  }, [tifo, colors]);
  return (
    <span className="flex flex-col items-center">
      <span className="block size-11 overflow-hidden rounded-full border-[3px] border-white" style={{ background: src ? `center / cover url(${src})` : colors[0] }} />
      <span className="block h-5 w-1.5 rounded-b bg-[#8a5a2b]" />
    </span>
  );
}

function TrophyArt() {
  return (
    <svg width="40" height="48" viewBox="0 0 40 48" aria-hidden className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]">
      <path d="M9 4h22v10c0 7-5 12-11 12S9 21 9 14V4z" fill="#FFD447" stroke="#B8860B" strokeWidth="1.5" />
      <path d="M9 7H3c0 7 3 10 7 10M31 7h6c0 7-3 10-7 10" fill="none" stroke="#FFD447" strokeWidth="2.5" />
      <rect x="17" y="26" width="6" height="9" fill="#E8B923" />
      <rect x="11" y="35" width="18" height="6" rx="1.5" fill="#FFD447" stroke="#B8860B" strokeWidth="1.2" />
    </svg>
  );
}

function StageScene({ namesOnScores, input, seats, teams, tier, meter, onSlow, onPainted, onFailure, tifos, ballStyles, front, pins, extra, shot, stadium = null, kit = null, kicks = 'match', arena = 'stadium' }: StageSceneProps) {
  // Eight figure slots: the most seats any game has.
  const count = Math.min(seats.length, 8);
  const [director] = useState(() => {
    const d = new StageDirector(teams, count);
    d.init(input.current.cue.events, input.current.cue.active);
    return d;
  });
  director.setSeats(count);
  useEffect(() => {
    director.setKickSet(kicks);
  }, [director, kicks]);
  const futsal = arena === 'futsal';
  useEffect(() => {
    director.setTeams(teams);
  }, [director, teams]);
  const spec = TIER_SPEC[tier];
  const autoDpr = useCanvasDpr();
  const dpr = tier === 'high' ? autoDpr : spec.dpr;
  const [frameloop, setFrameloop] = useState<Frameloop>('demand');
  const [base, setBase] = useState<CrowdScene | null>(null);
  const sides = useRef<Sides>({ you: null, them: null, tifo: null });
  const figures = useMemo(() => Array.from({ length: 8 }, emptyFigure), []);
  const props = useMemo<PropEls>(() => ({ paddle: [], trophy: [] }), []);
  const frontBalls = useMemo<(HTMLImageElement | null)[]>(() => [], []);
  const wantFps = useCallback(() => (director.busy(now()) || stageBursting() ? 60 : spec.idleFps), [director, spec.idleFps]);
  const colors = useMemo(() => seats.map((s) => s.color), [seats]);

  // The figures, their props and the over-the-board balls: DOM placed every frame by Projector.
  const actors = (
      <div className="pointer-events-none absolute inset-0 overflow-hidden font-poppins">
          {seats.slice(0, count).map((seat, i) => (
            <StageFigure key={`${i}-${seat.name}`} seat={i} customization={seat.look} seed={i * 3} els={figures[i]} plate={!namesOnScores && seats.length <= 3 ? seat.name : undefined} compactPlate={seats.length === 3} plateColor={seat.color} />
          ))}
          {seats.slice(0, count).map((seat, i) => (
            <div key={`p${i}`} ref={(el) => keepAt(props.paddle, i, el)} className="absolute left-0 top-0 opacity-0 transition-opacity duration-200" style={{ zIndex: 2000 }}>
              <Paddle tifo={tifos[i] ?? null} colors={teams.colors[i === 0 ? 'you' : 'them']} />
            </div>
          ))}
          {seats.slice(0, count).map((seat, i) => (
            <div key={`t${i}`} ref={(el) => keepAt(props.trophy, i, el)} className="absolute left-0 top-0 opacity-0 transition-opacity duration-300" style={{ zIndex: 2000 }}>
              <TrophyArt />
            </div>
          ))}
          {seats.slice(0, count).map((seat, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- a ball render moved every frame
            <img key={`b${i}`} ref={(el) => keepAt(frontBalls, i, el)} src={ballImage(ballStyles[i] ?? 'classic')} alt="" className="absolute left-0 top-0 opacity-0" style={{ zIndex: 3000 }} />
          ))}
        </div>
  );

  return (
    <div className="absolute inset-0 isolate" data-stage-tier={tier}>
      <CanvasFailureBoundary onFailure={onFailure}>
        <Canvas
          className="!absolute inset-0"
          frameloop={frameloop}
          dpr={dpr}
          shadows={spec.shadows ? { type: THREE.PCFShadowMap } : false}
          camera={{ position: [0, 3, 20], fov: STAGE_FOV, near: 0.1, far: 420 }}
          gl={{ antialias: spec.antialias, alpha: false, powerPreference: 'high-performance' }}
          // A lost context (iOS under memory pressure) never comes back by itself: MatchStage remounts once, then goes flat.
          onCreated={({ gl }) =>
            gl.domElement.addEventListener(
              'webglcontextlost',
              (e) => {
                // Stepping down a tier swaps the canvas, and the library kills the old one's context half a second later:
                // that is a goodbye, not a failure.
                if (!gl.domElement.isConnected) return;
                e.preventDefault();
                onFailure('context_lost');
              },
              { once: true },
            )
          }
        >
          <color attach="background" args={[futsal ? '#0d111c' : kit?.light.sky ?? '#07111d']} />
          <fog attach="fog" args={!futsal && kit ? kit.light.fog : [futsal ? '#0d111c' : '#07111d', 70, 190]} />
          <Driver director={director} input={input} onBase={setBase} sides={sides} lite={tier === 'low'} shot={shot} />
          <Lights shadows={spec.shadows} />
          <SceneSignal quality={tier} />
          {futsal ? <FutsalCourt /> : kit ? <kit.Field ground={kit.ground} /> : <StadiumPitch />}
          <Suspense fallback={null}>
            <Stands tier={tier} teams={teams} base={base} sides={sides} stadium={futsal ? FUTSAL_THEME : stadium} kit={futsal ? null : kit} />
          </Suspense>
          <Suspense fallback={null}>{extra}</Suspense>
          <Balls director={director} input={input} count={count} shadows={spec.shadows} />
          <Teammates director={director} colors={colors} count={count} />
          <TurnRing director={director} seats={seats} />
          <Projector director={director} figures={figures} props={props} balls={frontBalls} cue={input} count={count} />
          {pins && <SetAnchors link={pins} />}
          <StageFrameDriver wantFps={wantFps} onFrameloop={setFrameloop} />
          <StageWatchdog onSlow={onSlow} />
          <StageMeter meter={meter} />
          <PaintSignal onPainted={onPainted} />
        </Canvas>
      </CanvasFailureBoundary>
      {front ? createPortal(actors, front) : actors}
    </div>
  );
}

/** Memoised: the wrapper re-renders with the game; the scene reads the game through its input ref. */
export default memo(StageScene);
