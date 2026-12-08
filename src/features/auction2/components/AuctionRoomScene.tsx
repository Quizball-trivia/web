'use client';

import { useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * The auction house in 3D: the room, the lectern and gavel, a lit spot for
 * each manager. The managers themselves are the app's 2D full-body avatars,
 * drawn over the canvas by AuctionRoom and pinned to these spots every frame.
 */

/** Where the four managers stand (x across, z towards the camera), in metres: in a line on a wide screen. */
export const ROOM_SPOTS: [number, number][] = [[-4.0, 2.2], [-1.7, 1.4], [1.7, 1.4], [4.0, 2.2]];
/** On a tall (phone) screen: shoulder to shoulder, so all four fit the width. */
/** On a wide, low screen (a phone on its side): the line moves right, the lot hangs beside it instead of above. */
const ROOM_SPOTS_SHORT: [number, number][] = [[-1.8, 2.2], [0.5, 1.4], [3.9, 1.4], [6.2, 2.2]];
const ROOM_SPOTS_TALL: [number, number][] = [[-2.4, 1.8], [-0.8, 1.8], [0.8, 1.8], [2.4, 1.8]];
export const ROOM_AVATAR_HEIGHT = 1.85;
/** A frame on the back wall: centre and size, in metres. */
export interface WallRect { x: number; y: number; width: number; height: number }
export const ROOM_WALL_Z = -4.27;
/** What hangs on the wall: the lot, and on a wide screen the manager's squad beside it. */
export interface RoomLayout { display: WallRect; squad: WallRect | null }
const LAYOUT_WIDE: RoomLayout = {
  display: { x: -3.7, y: 4.6, width: 5.2, height: 3.25 },
  // The squad is the bigger board: it is what a manager reads between bids. It hangs clear of the lectern and low,
  // just over the heads of the two managers in front of it.
  squad: { x: 4.4, y: 5.15, width: 7.0, height: 6.9 },
};
/** Wide but low: the lot alone, low on the wall to the left of the managers. */
const LAYOUT_SHORT: RoomLayout = { display: { x: -6.6, y: 2.3, width: 4.8, height: 3.0 }, squad: null };
const LAYOUT_TALL: RoomLayout = { display: { x: 0, y: 5.1, width: 6.4, height: 4.0 }, squad: null };

export type Project = (x: number, y: number, z: number) => { x: number; y: number };

/** What the scene reads every frame; AuctionRoom writes it. Times are performance.now() milliseconds. */
export interface RoomStage {
  colors: string[];
  /** Screen space covered by the squad panel (right) and the controls (bottom): the room is framed in what is left. */
  insetRight: number;
  insetBottom: number;
  /** Screen space the header and the clock cover at the top. */
  insetTop?: number;
  /** Height of the name plates under the managers' feet, kept clear of the controls. */
  labelReserve?: number;
  leader: number;
  out: boolean[];
  /** The seat that just bid, and when. */
  bidIndex: number;
  bidAt: number;
  /** When the hammer started to fall; 0 when it is at rest. */
  soldAt: number;
  /** Called every frame with where the managers stand. */
  onFrame: (project: Project, spots: [number, number][], now: number, layout: RoomLayout) => void;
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

function Rig({ stage }: { stage: RefObject<RoomStage> }) {
  const size = useThree((three) => three.size);
  const gavel = useRef<THREE.Group>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const lamps = useRef<(THREE.SpotLight | null)[]>([]);
  const point = useMemo(() => new THREE.Vector3(), []);
  /** The screen the camera was last framed for. */
  const framed = useRef('');
  const groups = useRef<(THREE.Group | null)[]>([]);
  const frames = useRef<(THREE.Group | null)[]>([]);
  const lectern = useRef<THREE.Group>(null);
  const targets = useMemo(() => ROOM_SPOTS.map(() => { const o = new THREE.Object3D(); o.position.set(0, 1, 0); return o; }), []);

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
    const tall = (size.width - s.insetRight) / Math.max(1, size.height - s.insetBottom) < 1.05;
    // The squad hangs on the wall only when it would be big enough to read.
    const short = !tall && availH < 400;
    const spots = tall ? ROOM_SPOTS_TALL : short ? ROOM_SPOTS_SHORT : ROOM_SPOTS;
    const layout = tall ? LAYOUT_TALL : short ? LAYOUT_SHORT : LAYOUT_WIDE;
    [layout.display, layout.squad].forEach((rect, index) => {
      const frame = frames.current[index];
      if (!frame) return;
      frame.visible = rect !== null;
      if (rect) { frame.position.set(rect.x, rect.y, 0); frame.scale.set(rect.width, rect.height, 1); }
    });
    // On a tall screen the lectern stands behind the line, raised so the gavel shows over their heads.
    if (lectern.current) lectern.current.position.set((spots[0][0] + spots[3][0]) / 2, tall ? 0.9 : 0, tall ? -2.6 : -1.2);
    const key = `${size.width}:${size.height}:${s.insetRight}:${top}:${bottom}`;
    if (framed.current !== key) {
      framed.current = key;
      const rects = [layout.display, layout.squad].filter((rect): rect is WallRect => rect !== null);
      const roof = Math.max(...rects.map((rect) => rect.y + rect.height * 0.55)) + 0.15;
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
        const xs = [at(spots[0][0] - pad, 1, front).x, at(spots[3][0] + pad, 1, front).x, ...rects.flatMap((rect) => [at(rect.x - rect.width * 0.55, rect.y, ROOM_WALL_Z).x, at(rect.x + rect.width * 0.55, rect.y, ROOM_WALL_Z).x])];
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
    spots.forEach(([x, z], index) => {
      groups.current[index]?.position.set(x, 0, z);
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
      if (lamp) lamp.intensity = out ? 6 : leading ? 46 : 20 + justBid * 30;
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
      {ROOM_SPOTS.map((_, index) => (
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

      {/* The gold frames on the wall: the lot, and the squad. Sized every frame from the layout. */}
      {[0, 1].map((index) => (
        <group key={index} ref={(group) => { frames.current[index] = group; }}>
          <mesh position={[0, 0, -4.36]} scale={[1.07, 1.1, 1]}>
            <boxGeometry args={[1, 1, 0.16]} />
            <meshStandardMaterial color="#d7a53a" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, -4.27]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial color="#0d1418" />
          </mesh>
        </group>
      ))}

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
export function Room({ level }: { level?: RefObject<number> }) {
  const ambient = useRef<THREE.AmbientLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const wall = useRef<THREE.MeshBasicMaterial>(null);
  const dark = useMemo(() => new THREE.Color('#0b1d19'), []);
  const lit = useMemo(() => new THREE.Color('#1f4a3f'), []);
  // The search screen keeps the house lights low until the table is full.
  useFrame(() => {
    if (!level) return;
    const k = level.current;
    if (ambient.current) ambient.current.intensity = 0.95 * k;
    if (sun.current) sun.current.intensity = 0.9 * k;
    if (lamp.current) lamp.current.intensity = 60 * k;
    wall.current?.color.lerpColors(dark, lit, k);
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
      {/* Back wall: plain, one colour. */}
      <mesh position={[0, 5, -4.6]}>
        <boxGeometry args={[80, 30, 0.3]} />
        <meshBasicMaterial ref={wall} color="#1f4a3f" />
      </mesh>
    </>
  );
}

export default function AuctionRoomScene({ stage }: { stage: RefObject<RoomStage> }) {
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, 1.5]}
      camera={{ position: [0, 2.35, 9], fov: FOV, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#0c1a17']} />
      <fog attach="fog" args={['#0c1a17', 14, 34]} />
      <Room />
      <Rig stage={stage} />
    </Canvas>
  );
}
