'use client';

/** A real-looking ground round the match's pitch: its stands and roof, the fans in every seat, and its screens. The
 * stand on the camera's side drops out with the shared cut (Stadium3D). */

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glowTexture } from '../StadiumExterior';
import { backOf, buildGround, innerOf, roofY, type Built } from './build';
import { KEPT_WIDE, awayBlock, crowdMaterial, crowdParts, crowdUniforms, restOfSeats, type GroundPlaces } from './fans';
import type { Ground, ScreenAt } from './grounds';
import { bandOf } from './mold';
import { Moments } from './Moments';
import { geometryOf, type Piece, type Sector } from './sectors';
import { CORE_X, CORNERS, SIDES, at, bendOf, edgeAt, edgesOf, loopEdges, rowsOf, topOf, type Corner, type Edge, type Seat, type Side } from './shape';

type Cut = { value: THREE.Vector3 };
export interface GroundLive {
  /** Your fans' and theirs' excitement, 0 to 1. */
  party: [number, number];
  /** The camera sits where the near stand would be. */
  near: boolean;
  lit: number;
  /** The far stand holds its cards up, 0 to 1. */
  cards: number;
  /** The device is behind: fewer fans, less paper. */
  slow: boolean;
  /** How many of them have come, 0 to 1. */
  full: number;
}

function withCut<M extends THREE.Material>(material: M, cut: Cut): M {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCut = cut;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWorldXZ;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWorldXZ;\nuniform vec3 uCut;')
      .replace('void main() {', 'void main() {\n  if (dot(normalize(vWorldXZ), uCut.xy) > uCut.z) discard;');
  };
  return material;
}

/** Stands and roof last among the solid things: whatever the fans already cover is not painted twice. */
const AFTER_FANS = 1;

/** Worked out once: the coin toss draws the ground first, the match finds it ready. */
let ready: { ground: Ground; built: Built; seats: Seat[] } | null = null;
function readyGround(ground: Ground, places: GroundPlaces) {
  if (ready?.ground !== ground) ready = { ground, built: buildGround(ground), seats: restOfSeats(ground, places) };
  return ready;
}

function Fans({ ground, seats, map, live, clock, away, yourEnd }: { ground: Ground; seats: Seat[]; map: RefObject<THREE.Texture | null>; live: RefObject<GroundLive>; clock: () => number; away: string[] | null; yourEnd: 1 | -1 }) {
  const uniforms = useMemo(() => crowdUniforms(), []);
  const material = useMemo(() => crowdMaterial(uniforms), [uniforms]);
  const parts = useMemo(() => crowdParts(ground, seats, away ? { is: awayBlock(ground, yourEnd), colors: away } : null), [ground, seats, away, yourEnd]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => parts.forEach((p) => p.geometry.dispose()), [parts]);
  const group = useRef<THREE.Group>(null);
  const live2 = useRef(uniforms);
  useFrame((_, delta) => {
    const meshes = (group.current?.children ?? []) as THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshBasicMaterial>[];
    if (!meshes.length) return;
    const m = meshes[0].material;
    if (m.map !== map.current) {
      m.map = map.current;
      m.needsUpdate = true;
    }
    const { near, slow } = live.current;
    meshes.forEach((mesh) => {
      const part = mesh.userData as { sector: Sector; all: number; kept: number };
      mesh.visible = !!m.map && !(near && part.sector === 'near');
      mesh.geometry.instanceCount = slow ? part.kept : part.all;
    });
    const u = live2.current;
    u.uTime.value = clock() % 1000;
    u.uDim.value = live.current.lit;
    u.uCards.value = live.current.cards;
    u.uFull.value = live.current.full;
    u.uWide.value = slow ? KEPT_WIDE : 1;
    const k = 1 - Math.exp(-5 * Math.min(delta, 0.1));
    u.uParty.value.x += (live.current.party[0] - u.uParty.value.x) * k;
    u.uParty.value.y += (live.current.party[1] - u.uParty.value.y) * k;
  });
  return <group ref={group}>{parts.map((p) => <mesh key={p.geometry.uuid} geometry={p.geometry} material={material} visible={false} userData={{ sector: p.sector, all: p.all, kept: p.kept }} />)}</group>;
}

/** A part of the ground per sector; only the near one, which can drop out, pays for the cut. */
function Pieces({ pieces, material, near }: { pieces: Piece[]; material: THREE.Material; near: THREE.Material }) {
  const made = useMemo(() => pieces.map((p) => ({ sector: p.sector, geometry: geometryOf(p) })), [pieces]);
  useEffect(() => () => made.forEach((p) => p.geometry.dispose()), [made]);
  return <>{made.map((p) => <mesh key={p.sector} geometry={p.geometry} material={p.sector === 'near' ? near : material} renderOrder={AFTER_FANS} />)}</>;
}

function useScreen(ground: Ground, score: [number, number] | null | undefined) {
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = ground.pitchWall === '#f0f2f4' ? ground.accent : ground.pitchWall;
    ctx.fillRect(0, 0, 512, 62);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ['#FFD400', '#f0f2f4'].includes(ground.pitchWall) ? '#111418' : '#ffffff';
    ctx.font = '800 44px Poppins, Arial, sans-serif';
    ctx.fillText('QUIZBALL', 256, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${score ? 150 : 84}px Poppins, Arial, sans-serif`;
    ctx.fillText(score ? `${score[0]} : ${score[1]}` : score === null ? 'VS' : '1v1', 256, 164);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [ground, score]);
  useEffect(() => () => map.dispose(), [map]);
  return map;
}

/** Screens with the score, where the real ground hangs them. */
function Screens({ ground, score, cut }: { ground: Ground; score?: [number, number] | null; cut: Cut }) {
  const map = useScreen(ground, score);
  const face = useMemo(() => withCut(new THREE.MeshBasicMaterial({ toneMapped: false }), cut), [cut]);
  const back = useMemo(() => withCut(new THREE.MeshLambertMaterial({ color: '#242a33' }), cut), [cut]);
  useEffect(() => () => {
    face.dispose();
    back.dispose();
  }, [face, back]);
  const spots = useMemo(() => {
    const { extras } = ground;
    const list: ScreenAt[] = ground.screens ?? (extras.includes('cornerScreens') ? [{ on: 'farLeft' }, { on: 'farRight' }] : extras.includes('endScreens') ? [{ on: 'left' }, { on: 'right' }] : []);
    return list.map(({ on, u = 0.5, size = [9.2, 4.6], y: up = 0, out: further = 0.7 }) => {
      const side = on in ground.sides;
      const shape = side ? ground.sides[on as Side] : ground.corners[on as Corner];
      const roof = side ? ground.roofs[on as Side] : ground.cornerRoofs?.[on as Corner] ?? ground.cornerRoof;
      const top = topOf(shape);
      const e = edgeAt(edgesOf(on), u);
      const out = roof ? innerOf(roof, backOf(roof, shape), e) + further : top.out + 2;
      const y = (roof ? roofY(roof, shape, e)[1] - 0.8 - size[1] / 2 : top.y + 2.3 + size[1] / 2) + up;
      const [x, z] = bendOf(ground.oval)(...at(e, out));
      return { at: [x, y, z] as [number, number, number], yaw: Math.atan2(-e.nx, -e.nz), size };
    });
  }, [ground]);
  return (
    <>
      {spots.map((s, i) => (
        <group key={i} position={s.at} rotation={[0, s.yaw, 0]}>
          <mesh material={back} position={[0, 0, -0.2]}><boxGeometry args={[s.size[0] + 0.6, s.size[1] + 0.6, 0.3]} /></mesh>
          <mesh><planeGeometry args={s.size} /><primitive object={face} attach="material" map={map} /></mesh>
        </group>
      ))}
    </>
  );
}

function words(back: string, text: string, line: string, height: number, length: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.font = '800 66px Poppins, Arial, sans-serif';
  c.width = Math.min(4096, Math.ceil(ctx.measureText(line).width));
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, c.width, 96);
  ctx.font = '800 66px Poppins, Arial, sans-serif';
  ctx.fillStyle = text;
  ctx.textBaseline = 'middle';
  ctx.fillText(line, 0, 51);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  // A whole number of times round, so the words meet (0: the band counts its own).
  if (length) t.repeat.x = Math.max(1, Math.round((length / height) * (96 / c.width))) / length;
  t.anisotropy = 8;
  return t;
}

/** A lit band of running words: Madrid's screen under the roof, and the ribbons on the balconies. */
function LedBand({ geometry, faces, high, speed, live, clock, cut }: { geometry: THREE.BufferGeometry; /** [back, text, words]: every day, and when you score. */ faces: [[string, string, string], [string, string, string]]; high: number; speed: number; live: RefObject<GroundLive>; clock: () => number; cut: Cut }) {
  const maps = useMemo(() => {
    const length = geometry.userData.length as number;
    return faces.map(([back, text, line]) => words(back, text, line, high, length));
  }, [geometry, faces, high]);
  const material = useMemo(() => withCut(new THREE.MeshBasicMaterial({ toneMapped: false }), cut), [cut]);
  const dark = useMemo(() => withCut(new THREE.MeshBasicMaterial({ color: '#1b222c', side: THREE.BackSide }), cut), [cut]);
  /** How far along the picture one unit round the ground is. */
  const step = (geometry.userData.step as number | undefined) ?? maps[0].repeat.x;
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => maps.forEach((m) => m.dispose()), [maps]);
  useEffect(() => () => {
    material.dispose();
    dark.dispose();
  }, [material, dark]);
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const m = mesh.current?.material as THREE.MeshBasicMaterial | undefined;
    if (!m) return;
    const on = live.current.party[0] > 0.5;
    const map = maps[on ? 1 : 0];
    if (m.map !== map) {
      m.map = map;
      m.needsUpdate = true;
    }
    m.color.setScalar(0.25 + 0.75 * live.current.lit);
    m.map.offset.x = (clock() * (on ? 9 : speed) * step) % 1;
  });
  return (
    <>
      <mesh ref={mesh} geometry={geometry} material={material} />
      <mesh geometry={geometry} material={dark} />
    </>
  );
}

const RING_FACES: [[string, string, string], [string, string, string]] = [['#1c56b8', '#ffffff', 'QUIZBALL   ●   QUIZBALL   ●   '], ['#f1f4ff', '#1b2f7a', 'GOAL!   ●   GOAL!   ●   ']];
type Band = Pick<Parameters<typeof LedBand>[0], 'live' | 'clock' | 'cut'> & { ground: Ground };
function ScreenRing({ ground, ...rest }: Band) {
  const geometry = useMemo(() => {
    const shape = ground.sides.far;
    const roof = ground.roofs.far!;
    const y = roofY(roof, shape, edgesOf('far')[0])[1];
    // Deepest at the corners and the ends, slimmer along the middle of the sides.
    const deep = (e: Edge) => 4.2 + 1.5 * Math.min(1, Math.abs(e.x + e.nx * 12) / (CORE_X + 12)) ** 2;
    return bandOf(loopEdges(), (e) => innerOf(roof, backOf(roof, shape), e) - 0.1, (e) => y - 0.2 - deep(e), y - 0.2);
  }, [ground]);
  return <LedBand geometry={geometry} faces={RING_FACES} high={4.8} speed={2.4} {...rest} />;
}

const RIBBON_H = 0.95;
/** About how long the ribbon's words are; each stand and corner carries them a whole number of times, so they are never cut
 * where two meet. */
const RIBBON_WORDS = 14;
function Ribbons({ ground, ...rest }: Band) {
  const high = ground.ribbon!.high ?? RIBBON_H;
  const geometry = useMemo(() => {
    const bend = bendOf(ground.oval);
    const parts = [...SIDES, ...CORNERS].flatMap((part) => {
      const shape = part in ground.sides ? ground.sides[part as Side] : ground.corners[part as Corner];
      const span = ground.span?.[part as Side];
      const rows = rowsOf(shape);
      return ground.ribbon!.tiers.flatMap((tier) => {
        const front = rows.find((q) => q.tier === tier);
        if (!front) return [];
        const g = bandOf(edgesOf(part, 1, span), front.out - 0.56, front.y + 0.45 - high, front.y + 0.45, bend);
        const length = g.userData.length as number;
        const times = Math.max(1, Math.round(length / RIBBON_WORDS)) / length;
        const uv = g.getAttribute('uv');
        for (let i = 0; i < uv.count; i += 1) uv.setX(i, uv.getX(i) * times);
        return [g];
      });
    });
    const all = mergeGeometries(parts)!;
    parts.forEach((g) => g.dispose());
    all.userData = { length: 0, step: 1 / RIBBON_WORDS };
    return all;
  }, [ground, high]);
  const faces = useMemo<[[string, string, string], [string, string, string]]>(() => {
    const { back, text } = ground.ribbon!;
    return [[back, text, 'QUIZBALL      ●      QUIZBALL      ●      '], [text, back, 'GOAL!    ●    GOAL!    ●    GOAL!    ●    ']];
  }, [ground]);
  return <LedBand geometry={geometry} faces={faces} high={high} speed={1.4} {...rest} />;
}

export function GroundShell({ ground, places, map, live, clock, cut, away, yourEnd, score }: {
  ground: Ground;
  places: GroundPlaces;
  /** The fans' sheet, once it is drawn. */
  map: RefObject<THREE.Texture | null>;
  live: RefObject<GroundLive>;
  clock: () => number;
  cut: Cut;
  away: string[] | null;
  yourEnd: 1 | -1;
  /** Null: 'VS' on the screens; false: no screens (a big one of the page's own hangs there). */
  score?: [number, number] | null | false;
}) {
  const { built, seats } = useMemo(() => readyGround(ground, places), [ground, places]);
  const materials = useMemo(() => {
    const solid = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const shining = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
    const clear = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.3, depthWrite: false });
    return { solid: solid(), solidNear: withCut(solid(), cut), lit: shining(), litNear: withCut(shining(), cut), glow: shining(), glowNear: withCut(shining(), cut), glass: clear(), glassNear: withCut(clear(), cut) };
  }, [cut]);
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);
  const shine = useRef(materials);
  useEffect(() => {
    shine.current = materials;
  }, [materials]);
  useFrame((_, delta) => {
    const { lit, litNear, glow, glowNear } = shine.current;
    litNear.color.copy(lit.color.setScalar(0.25 + 0.75 * live.current.lit));
    const beat = live.current.party[0] ? 1.5 + 0.6 * Math.sin(clock() * 9) : 1;
    glowNear.color.copy(glow.color.setScalar(THREE.MathUtils.damp(glow.color.r, beat, 12, Math.min(delta, 0.1))));
  });
  const halo = useMemo(() => glowTexture(), []);
  useEffect(() => () => halo.dispose(), [halo]);
  const halos = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(built.lamps.flat(), 3));
    return g;
  }, [built]);
  useEffect(() => () => halos.dispose(), [halos]);
  return (
    <group>
      <Pieces pieces={built.solid} material={materials.solid} near={materials.solidNear} />
      <Pieces pieces={built.lit} material={materials.lit} near={materials.litNear} />
      <Pieces pieces={built.glow} material={materials.glow} near={materials.glowNear} />
      <Pieces pieces={built.glass} material={materials.glass} near={materials.glassNear} />
      {ground.time !== 'day' && built.lamps.length > 0 && (
        <points geometry={halos}>
          <pointsMaterial map={halo} color="#fff2cc" size={ground.extras.includes('lampTowers') ? 7 : 3.6} transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
        </points>
      )}
      <Fans ground={ground} seats={seats} map={map} live={live} clock={clock} away={away} yourEnd={yourEnd} />
      {score !== false && <Screens ground={ground} score={score} cut={cut} />}
      {ground.extras.includes('screenRing') && <ScreenRing ground={ground} live={live} clock={clock} cut={cut} />}
      {ground.ribbon && <Ribbons ground={ground} live={live} clock={clock} cut={cut} />}
      <Moments ground={ground} seats={seats} live={live} clock={clock} />
    </group>
  );
}
