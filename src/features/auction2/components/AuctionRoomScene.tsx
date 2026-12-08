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
const ROOM_SPOTS_TALL: [number, number][] = [[-2.4, 1.8], [-0.8, 1.8], [0.8, 1.8], [2.4, 1.8]];
export const ROOM_AVATAR_HEIGHT = 1.85;
/** A frame on the back wall: centre and size, in metres. */
export interface WallRect { x: number; y: number; width: number; height: number }
export const ROOM_WALL_Z = -4.27;
/** What hangs on the wall: the lot, and on a wide screen the manager's squad beside it. */
export interface RoomLayout { display: WallRect; squad: WallRect | null }
const LAYOUT_WIDE: RoomLayout = {
  display: { x: -2.9, y: 4.5, width: 4.8, height: 3.0 },
  squad: { x: 2.55, y: 4.5, width: 4.6, height: 4.5 },
};
const LAYOUT_TALL: RoomLayout = { display: { x: 0, y: 5.1, width: 6.4, height: 4.0 }, squad: null };

export type Project = (x: number, y: number, z: number) => { x: number; y: number };

/** What the scene reads every frame; AuctionRoom writes it. Times are performance.now() milliseconds. */
export interface RoomStage {
  colors: string[];
  /** Screen space covered by the squad panel (right) and the controls (bottom): the room is framed in what is left. */
  insetRight: number;
  insetBottom: number;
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
  const look = useRef(new THREE.Vector3(0, 2.95, 0));
  const point = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const frames = useRef<(THREE.Group | null)[]>([]);
  const lectern = useRef<THREE.Group>(null);
  const targets = useMemo(() => ROOM_SPOTS.map(() => { const o = new THREE.Object3D(); o.position.set(0, 1, 0); return o; }), []);

  useFrame((three) => {
    const camera = three.camera as THREE.PerspectiveCamera;
    const now = performance.now();
    const s = stage.current;
    const t = now / 1000;
    // The canvas fills the screen; the picture is centred in the part the panels leave free.
    const dx = Math.min(s.insetRight, size.width * 0.5) / 2;
    const dy = Math.min(s.insetBottom, size.height * 0.5) / 2;
    const fullW = size.width + 2 * dx;
    const fullH = size.height + 2 * dy;
    const free = (size.width - 2 * dx) / Math.max(1, size.height - 2 * dy);
    const spots = free < 1.05 ? ROOM_SPOTS_TALL : ROOM_SPOTS;
    const layout = free < 1.05 ? LAYOUT_TALL : LAYOUT_WIDE;
    [layout.display, layout.squad].forEach((rect, index) => {
      const frame = frames.current[index];
      if (!frame) return;
      frame.visible = rect !== null;
      if (rect) { frame.position.set(rect.x, rect.y, 0); frame.scale.set(rect.width, rect.height, 1); }
    });
    const view = camera.view;
    if (!view || view.fullWidth !== fullW || view.fullHeight !== fullH || view.offsetX !== 2 * dx || view.offsetY !== 2 * dy) {
      camera.aspect = fullW / fullH;
      camera.setViewOffset(fullW, fullH, 2 * dx, 2 * dy, size.width, size.height);
    }
    // Far enough back to keep all four managers, paddles included, inside the free width.
    // On a tall screen the lectern stands behind the line, raised so the gavel shows over their heads.
    if (lectern.current) lectern.current.position.set(0, layout.squad ? 0 : 0.9, layout.squad ? -1.2 : -2.6);
    const halfWidth = spots[3][0] + (layout.squad ? 1.5 : 1.25);
    const distance = Math.max(8.8, (halfWidth * fullW) / (Math.tan((FOV * Math.PI) / 360) * (fullW / fullH) * Math.max(1, size.width - 2 * dx)) + 1.8,
      // …and far enough to see from the managers' feet to the top of the boards.
      layout.squad ? (9 * fullH) / (2 * Math.tan((FOV * Math.PI) / 360) * Math.max(1, size.height - 2 * dy)) - 3 : 0);
    // On a narrow screen the camera stands far back; the haze moves with it so the room stays clear.
    const fog = three.scene.fog as THREE.Fog | null;
    if (fog) { fog.near = distance + 5; fog.far = distance + 25; }
    const sinceBid = (now - s.bidAt) / 1000;
    const pull = s.bidIndex >= 0 && sinceBid < 1.6 ? Math.sin(Math.min(1, sinceBid / 1.6) * Math.PI) : 0;
    const sinceSold = s.soldAt ? (now - s.soldAt) / 1000 : -1;
    // A knock of the hammer shakes the room for a moment.
    const knock = [0.16, 0.5].reduce((sum, at) => sum + (sinceSold >= at && sinceSold < at + 0.22 ? (1 - (sinceSold - at) / 0.22) : 0), 0);
    const focusX = s.bidIndex >= 0 ? spots[s.bidIndex][0] : 0;
    target.set(focusX * 0.16 * pull, layout.squad ? 2.95 : 3.4, 0);
    look.current.lerp(target, 0.08);
    camera.position.set(
      Math.sin(t * 0.22) * 0.45 + focusX * 0.1 * pull + Math.sin(t * 90) * 0.035 * knock,
      4.3 + Math.sin(t * 0.31) * 0.08 + Math.cos(t * 80) * 0.04 * knock,
      distance - 0.5 * pull,
    );
    camera.lookAt(look.current);
    camera.updateMatrixWorld();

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
