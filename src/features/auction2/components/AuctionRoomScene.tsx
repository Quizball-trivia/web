'use client';

import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DEFAULT_WALL, PLAIN_WALLS, WALL_ART, wallTextures, type WallStyle } from './roomWalls';
import { ShirtFrames, TrophyCases } from './roomWallPieces';
import { WIDE_ROOM, roomSeating, type RoomLayout, type RoomSeating, type RoomShape, type RoomSpot, type WallRect } from '../roomLayout';
import { saleLamp } from '../saleMoment';

/**
 * The auction house in 3D: the room, the lectern and gavel, a lit spot for
 * each manager. The managers themselves are the app's 2D full-body avatars,
 * drawn over the canvas by AuctionRoom and pinned to these spots every frame.
 */

// Where the managers stand, and what hangs on the wall, for a table of any size: see roomLayout.ts.
export { ROOM_SPOTS, type RoomLayout, type RoomSpot, type WallRect } from '../roomLayout';
export const ROOM_AVATAR_HEIGHT = 1.85;
export const ROOM_WALL_Z = -4.27;

export type Project = (x: number, y: number, z: number) => { x: number; y: number };

/** What the scene reads every frame; AuctionRoom writes it. Times are performance.now() milliseconds. */
export interface RoomStage {
  colors: string[];
  /** Screen space covered by the squad panel (right) and the controls (bottom): the room is framed in what is left. */
  insetRight: number;
  insetBottom: number;
  /** Screen space the header and the clock cover at the top. */
  insetTop?: number;
  /** How much of insetBottom is the squad strip. It stands in for the squad on the wall, so it has no say in the room's shape: the two would take turns. */
  insetStrip?: number;
  /** Height of the name plates under the managers' feet, kept clear of the controls. */
  labelReserve?: number;
  /** A phone held upright: its managers stand shoulder to shoulder under the lot, however tall the controls grow. */
  upright?: boolean;
  /** The packs are being blocked: they hang over the picture, so the camera takes in the managers only and the gold frame is away. */
  drafting?: boolean;
  leader: number;
  out: boolean[];
  /** The seat that just bid, and when. */
  bidIndex: number;
  bidAt: number;
  /** When the hammer started to fall; 0 when it is at rest. */
  soldAt: number;
  /** The seat the lot was sold to (-1 while it is open): his lamp flares at the sale and the others dim. */
  winner?: number;
  /** A celebration has the camera: the room keeps its hands off it, and frames itself again afterwards. */
  cut?: boolean;
  /** Called every frame with where the managers stand. */
  onFrame: (project: Project, spots: RoomSpot[], now: number, layout: RoomLayout) => void;
}

const FOV = 34;
const smooth = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** The gavel's angle (radians; 0 = flat on the block) `t` seconds after the sale: two knocks, then back up. */
export function gavelAngle(t: number): number {
  const rest = -1.0;
  if (t < 0 || t > 1.1) return rest;
  if (t < 0.16) return rest + (0.06 - rest) * (t / 0.16) ** 2;
  if (t < 0.34) return 0.06 + (-0.6 - 0.06) * smooth((t - 0.16) / 0.18);
  if (t < 0.5) return -0.6 + (0.06 + 0.6) * ((t - 0.34) / 0.16) ** 2;
  return 0.06 + (rest - 0.06) * smooth((t - 0.5) / 0.6);
}

/** While the packs are being blocked the picture ends here: over a raised paddle. */
const DRAFT_ROOF = 3.7;

function Rig({ stage, count }: { stage: RefObject<RoomStage>; count: number }) {
  const size = useThree((three) => three.size);
  const gavel = useRef<THREE.Group>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const lamps = useRef<(THREE.SpotLight | null)[]>([]);
  const point = useMemo(() => new THREE.Vector3(), []);
  /** The screen the camera was last framed for. */
  const framed = useRef('');
  const groups = useRef<(THREE.Group | null)[]>([]);
  const frame = useRef<THREE.Group>(null);
  const lectern = useRef<THREE.Group>(null);
  const gallery = useRef<THREE.Group>(null);
  const targets = useMemo(() => Array.from({ length: count }, () => { const o = new THREE.Object3D(); o.position.set(0, 1, 0); return o; }), [count]);
  /** The seating last worked out, and the table and screen shape it is for. */
  const seated = useRef<{ key: string; seating: RoomSeating } | null>(null);

  useFrame((three) => {
    const camera = three.camera as THREE.PerspectiveCamera;
    const now = performance.now();
    const s = stage.current;
    const t = now / 1000;
    // The room is framed once for the space the panels leave free, then the camera stays put.
    const top = s.insetTop ?? 0;
    const bottom = s.insetBottom + (s.labelReserve ?? 0);
    const availW = Math.max(120, size.width - s.insetRight - 16);
    const availH = Math.max(120, size.height - top - bottom);
    const strip = s.insetStrip ?? 0;
    const tall = s.upright || (size.width - s.insetRight) / Math.max(1, size.height - s.insetBottom + strip) < WIDE_ROOM;
    // The squad hangs on the wall only when it would be big enough to read.
    const short = !tall && availH + strip < 400;
    const shape: RoomShape = tall ? 'tall' : short ? 'short' : 'wide';
    if (seated.current?.key !== `${count}:${shape}`) seated.current = { key: `${count}:${shape}`, seating: roomSeating(count, shape) };
    const { spots, layout, lectern: lecternAt, gallery: galleryAt } = seated.current.seating;
    // The gold frame the lot hangs in on the back wall, sized every frame from the layout.
    if (frame.current) {
      const rect = layout.display;
      frame.current.visible = rect !== null && !s.drafting;
      if (rect) { frame.current.position.set(rect.x, rect.y, 0); frame.current.scale.set(rect.width, rect.height, 1); }
    }
    // On a tall screen (or with someone standing in front of it) the lectern stands behind the line, raised so the gavel shows over their heads.
    if (lectern.current) lectern.current.position.set(lecternAt[0], lecternAt[1], lecternAt[2]);
    if (gallery.current) {
      gallery.current.visible = galleryAt !== null;
      if (galleryAt) {
        gallery.current.position.set(galleryAt.x, 0, galleryAt.z);
        gallery.current.scale.set(galleryAt.width, galleryAt.height, galleryAt.depth);
      }
    }
    const left = Math.min(...spots.map((spot) => spot[0]));
    const right = Math.max(...spots.map((spot) => spot[0]));
    const key = `${size.width}:${size.height}:${s.insetRight}:${top}:${bottom}:${count}:${shape}:${s.drafting ? 1 : 0}`;
    if (s.cut) framed.current = '';
    else if (framed.current !== key) {
      framed.current = key;
      camera.fov = FOV;
      const rects = s.drafting ? [] : [layout.display, layout.squad].filter((rect): rect is WallRect => rect !== null);
      const roof = s.drafting ? DRAFT_ROOF : Math.max(...rects.map((rect) => rect.y + rect.height * 0.55)) + 0.15;
      const pad = tall ? 1.0 : 1.5;
      const front = Math.max(...spots.map((spot) => spot[1]));
      const lookY = tall ? 3.4 : 2.95;
      const at = (x: number, y: number, z: number) => {
        point.set(x, y, z).project(camera);
        return { x: (point.x * 0.5 + 0.5) * size.width, y: (-point.y * 0.5 + 0.5) * size.height };
      };
      camera.clearViewOffset();
      camera.aspect = size.width / size.height;
      let distance = 12;
      let span = { top: 0, feet: 0, left: 0, right: 0 };
      // Back far enough to hold the managers, paddles included, and everything from their feet to the top of the boards.
      for (let step = 0; step < 12; step += 1) {
        camera.position.set(0, 4.3, distance);
        camera.lookAt(0, lookY, 0);
        camera.updateMatrixWorld();
        camera.updateProjectionMatrix();
        const xs = [at(left - pad, 1, front).x, at(right + pad, 1, front).x, ...rects.flatMap((rect) => [at(rect.x - rect.width * 0.55, rect.y, ROOM_WALL_Z).x, at(rect.x + rect.width * 0.55, rect.y, ROOM_WALL_Z).x])];
        span = { top: at(0, roof, ROOM_WALL_Z).y, feet: at(0, 0, front).y, left: Math.min(...xs), right: Math.max(...xs) };
        const over = Math.max((span.feet - span.top) / availH, (span.right - span.left) / availW);
        if (Math.abs(over - 1) < 0.005) break;
        distance = Math.max(6, Math.min(80, (distance - front) * over + front));
      }
      // The picture is slid, not turned, into the free space: feet just above the name plates, spare height mostly over the boards.
      const spare = Math.max(0, availH - (span.feet - span.top));
      camera.setViewOffset(
        size.width, size.height,
        (span.left + span.right) / 2 - (size.width - s.insetRight) / 2,
        span.feet - (size.height - bottom - spare * 0.3),
        size.width, size.height,
      );
      camera.updateMatrixWorld();
      // On a narrow screen the camera stands far back; the haze moves with it so the room stays clear.
      const fog = three.scene.fog as THREE.Fog | null;
      if (fog) { fog.near = distance + 5; fog.far = distance + 25; }
    }
    const sinceBid = (now - s.bidAt) / 1000;
    const sinceSold = s.soldAt ? (now - s.soldAt) / 1000 : -1;

    if (gavel.current) gavel.current.rotation.z = gavelAngle(sinceSold);
    spots.forEach(([x, z, y = 0], index) => {
      groups.current[index]?.position.set(x, y, z);
      const leading = s.leader === index;
      const out = s.out[index];
      const justBid = s.bidIndex === index && sinceBid < 0.6 ? 1 - sinceBid / 0.6 : 0;
      const ring = rings.current[index];
      if (ring) {
        const material = ring.material as THREE.MeshBasicMaterial;
        material.opacity = out ? 0.12 : leading ? 0.85 + Math.sin(t * 5) * 0.15 : 0.4;
        ring.scale.setScalar(1 + justBid * 0.35 + (leading ? Math.sin(t * 5) * 0.03 : 0));
      }
      const lamp = lamps.current[index];
      if (lamp) {
        const base = out ? 6 : leading ? 46 : 20 + justBid * 30;
        // Sold: the room dims around the winner, whose lamp flares.
        lamp.intensity = sinceSold >= 0 && (s.winner ?? -1) >= 0 ? saleLamp(base, sinceSold, s.winner === index) : base;
      }
    });

    const project: Project = (x, y, z) => {
      point.set(x, y, z).project(camera);
      return { x: (point.x * 0.5 + 0.5) * size.width, y: (-point.y * 0.5 + 0.5) * size.height };
    };
    s.onFrame(project, spots, now, layout);
  });

  const colors = stage.current.colors;
  return (
    <>
      {targets.map((_, index) => (
        <group key={index} ref={(group) => { groups.current[index] = group; }}>
          <primitive object={targets[index]} />
          <spotLight
            ref={(light) => { lamps.current[index] = light; if (light) light.target = targets[index]; }}
            position={[0, 6.4, 2.2]}
            angle={0.32}
            penumbra={0.7}
            distance={14}
            color="#fff1d6"
          />
          {/* Blob shadow and the manager's ring. */}
          <mesh position={[0, 0.012, 0]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.62, 32]} />
            <meshBasicMaterial color="#000000" transparent opacity={0.42} />
          </mesh>
          <mesh ref={(mesh) => { rings.current[index] = mesh; }} position={[0, 0.016, 0]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.78, 0.92, 48]} />
            <meshBasicMaterial color={colors[index] ?? '#ffffff'} transparent opacity={0.4} />
          </mesh>
        </group>
      ))}

      {/* The lot's gold frame on the wall. */}
      <group ref={frame}>
        <mesh position={[0, 0, -4.36]} scale={[1.07, 1.1, 1]}>
          <boxGeometry args={[1, 1, 0.16]} />
          <meshStandardMaterial color="#d7a53a" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, -4.27]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial color="#0d1418" />
        </mesh>
      </group>

      {/* The gallery a second row stands on when the screen is tall: sized every frame, hidden for a single row. */}
      <group ref={gallery} visible={false}>
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#3b2212" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.5, 0.505]}>
          <planeGeometry args={[0.97, 0.9]} />
          <meshStandardMaterial color="#58341c" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1, 0]} scale={[1.02, 0.03, 1.06]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#d7a53a" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>

      <Lectern groupRef={lectern} gavelRef={gavel} />
    </>
  );
}

/** Lectern, sound block and gavel. */
export function Lectern({ groupRef, gavelRef }: { groupRef?: RefObject<THREE.Group | null>; gavelRef?: RefObject<THREE.Group | null> }) {
  return (
    <group ref={groupRef} position={[0, 0, -1.2]} scale={1.05}>
      <mesh position={[0, 0.56, 0]}>
        <boxGeometry args={[1.25, 1.12, 0.7]} />
        <meshStandardMaterial color="#3b2212" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.56, 0.36]}>
        <boxGeometry args={[0.95, 0.8, 0.03]} />
        <meshStandardMaterial color="#58341c" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <boxGeometry args={[1.4, 0.07, 0.82]} />
        <meshStandardMaterial color="#2a170b" roughness={0.45} />
      </mesh>
      <mesh position={[-0.2, 1.22, 0.05]}>
        <cylinderGeometry args={[0.2, 0.22, 0.08, 24]} />
        <meshStandardMaterial color="#7a4a22" roughness={0.4} />
      </mesh>
      <group ref={gavelRef} position={[0.5, 1.3, 0.05]} rotation-z={-1}>
        <mesh position={[-0.33, 0, 0]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.03, 0.035, 0.7, 12]} />
          <meshStandardMaterial color="#8a5a2b" roughness={0.45} />
        </mesh>
        <mesh position={[-0.7, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.34, 20]} />
          <meshStandardMaterial color="#5b3416" roughness={0.35} />
        </mesh>
        {[-0.15, 0.15].map((y) => (
          <mesh key={y} position={[-0.7, y, 0]}>
            <cylinderGeometry args={[0.118, 0.118, 0.035, 20]} />
            <meshStandardMaterial color="#d7a53a" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** The room itself: its lights, floor, carpet and back wall. */
export function Room({ level, wall: style = DEFAULT_WALL, stillWithin }: { level?: RefObject<number>; wall?: WallStyle; stillWithin?: number }) {
  const ambient = useRef<THREE.AmbientLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const wall = useRef<THREE.MeshBasicMaterial>(null);
  // Round a painted wall (where the floor and the painting end) the room is just dark.
  const [darkColor, litColor] = PLAIN_WALLS[style] ?? ['#0a0d16', '#0f1420'];
  const dark = useMemo(() => new THREE.Color(darkColor), [darkColor]);
  const lit = useMemo(() => new THREE.Color(litColor), [litColor]);
  const art = useMemo(() => wallTextures(style), [style]);
  useEffect(
    () => () => {
      art?.base.dispose();
      art?.glow.dispose();
    },
    [art],
  );
  const painted = useRef<THREE.MeshBasicMaterial>(null);
  const shaded = useMemo(() => new THREE.Color('#5f5f5f'), []);
  const white = useMemo(() => new THREE.Color('#ffffff'), []);
  // The search screen keeps the house lights low until the table is full.
  useFrame(() => {
    if (!level) return;
    const k = level.current;
    if (ambient.current) ambient.current.intensity = 0.95 * k;
    if (sun.current) sun.current.intensity = 0.9 * k;
    if (lamp.current) lamp.current.intensity = 60 * k;
    wall.current?.color.lerpColors(dark, lit, k);
    painted.current?.color.lerpColors(shaded, white, k);
  });
  return (
    <>
      <ambientLight ref={ambient} intensity={0.95} color="#ffe6c4" />
      <directionalLight ref={sun} position={[2, 8, 9]} intensity={0.9} color="#fff3df" />
      <pointLight ref={lamp} position={[0, 5.4, -1]} intensity={60} distance={18} color="#ffd9a0" />
      {/* Floor and carpet. */}
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[40, 26]} />
        <meshStandardMaterial color="#4a2d18" roughness={0.5} metalness={0.05} />
      </mesh>
      {Array.from({ length: 14 }, (_, index) => (
        <mesh key={index} position={[-13 + index * 2, 0.004, 2]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.03, 20]} />
          <meshBasicMaterial color="#2a180c" />
        </mesh>
      ))}
      <mesh position={[0, 0.008, 0.6]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[12.4, 4.6]} />
        <meshStandardMaterial color="#c9a04a" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.01, 0.6]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[12, 4.2]} />
        <meshStandardMaterial color="#7a1626" roughness={0.9} />
      </mesh>
      {/* Back wall: one colour, or painted (its lamps glow on top, never dimmed). */}
      <mesh position={[0, 5, -4.6]}>
        <boxGeometry args={[80, 30, 0.3]} />
        <meshBasicMaterial ref={wall} color={litColor} />
      </mesh>
      {art && (
        <>
          <mesh position={[0, WALL_ART.height / 2, -4.44]}>
            <planeGeometry args={[WALL_ART.width, WALL_ART.height]} />
            <meshBasicMaterial ref={painted} map={art.base} />
          </mesh>
          <mesh position={[0, WALL_ART.height / 2, -4.43]}>
            <planeGeometry args={[WALL_ART.width, WALL_ART.height]} />
            <meshBasicMaterial map={art.glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </>
      )}
      {style === 'gallery' && <ShirtFrames level={level} stillWithin={stillWithin} />}
      {style === 'trophies' && <TrophyCases />}
    </>
  );
}

export default function AuctionRoomScene({ stage, count = 4, wall = 'brown', children }: { stage: RefObject<RoomStage>; count?: number; wall?: WallStyle; children?: ReactNode }) {
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, 1.5]}
      camera={{ position: [0, 2.35, 9], fov: FOV, near: 0.1, far: 100 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#060c22']} />
      <fog attach="fog" args={['#060c22', 14, 34]} />
      {/* Bidding: a plain wall, one colour. */}
      <Room wall={wall} />
      <Rig stage={stage} count={count} />
      {children}
    </Canvas>
  );
}
