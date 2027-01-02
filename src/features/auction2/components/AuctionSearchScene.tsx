'use client';

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Lectern, ROOM_SPOTS, Room, gavelAngle, type Project, type WallRect } from './AuctionRoomScene';
import type { WallStyle } from './roomWalls';
import { gavelTap, type SearchFx } from './searchFx';

/**
 * The auction house while the table fills: the same room as the auction, the
 * house lights low, one lamp per seat. A lamp comes up as its manager walks in;
 * with the table full the lights go up, the camera moves in and the hammer
 * knocks twice. The managers and the board on the wall are drawn over the
 * canvas by Auction2Search and pinned to the room every frame.
 */

/** What the scene reads every frame; Auction2Search writes it. Times are performance.now() milliseconds. */
export interface SearchStage {
  total: number;
  colors: string[];
  filled: boolean[];
  /** When the last seat was taken (with walk-ins, when the last manager reaches his spot); 0 while the search runs. */
  fullAt: number;
  fx: SearchFx;
  /** Walk-ins: when each seat's manager reaches his spot (0: nobody on the way). */
  arrivals: number[];
  /** The showdown: when each manager's card comes up over his head (his lamp flares), and when the camera moves in on the table. */
  cardsAt?: number[];
  zoomAt?: number;
  /** The showdown: when the managers close up into a tight line for the close-up. */
  gatherAt?: number;
  onFrame: (project: Project, spots: [number, number][], now: number, board: WallRect) => void;
}

const FOV = 34;
/** Narrower than this the managers stand shoulder to shoulder. */
export const TALL_ASPECT = 1.05;
const HOUSE_LIGHTS_LOW = 0.42;
const MAX_SEATS = ROOM_SPOTS.length;
const smooth = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

export const GATHER_MS = 700;

/** The showdown's tighter line: closer together and level, so the camera can come in on all of them. */
export function gatheredSpots(spots: [number, number][], at: number): [number, number][] {
  if (at <= 0) return spots;
  return spots.map(([x, z]) => [x * (1 - 0.3 * at), z + (1.5 - z) * 0.7 * at]);
}

/** How far the gather has got at `now`: 0 before it starts, 1 once everyone is in. */
export function gatherProgress(gatherAt: number | undefined, now: number): number {
  return gatherAt && now >= gatherAt ? smooth((now - gatherAt) / GATHER_MS) : 0;
}

/** Where the managers stand: in a line on a wide screen, shoulder to shoulder on a tall one. */
export function searchSpots(total: number, tall: boolean): [number, number][] {
  const count = Math.max(1, Math.min(MAX_SEATS, total));
  if (!tall && count === MAX_SEATS) return ROOM_SPOTS;
  const gap = tall ? 1.35 : 3.3;
  return Array.from({ length: count }, (_, index): [number, number] => {
    const x = (index - (count - 1) / 2) * gap;
    return [x, tall ? 1.8 : 1.5 + Math.abs(x) * 0.2];
  });
}

// High enough on the wall to clear the managers' cards.
const BOARD_WIDE: WallRect = { x: 0, y: 5.5, width: 5.2, height: 1.5 };
const BOARD_TALL: WallRect = { x: 0, y: 9.3, width: 5.6, height: 2.0 };

/** A rectangle with round corners, centred on the origin. */
function roundedRect(width: number, height: number, radius: number): THREE.Shape {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/** The board's frame at its real size (scaling would stretch the round corners): blue slab, yellow line, navy face. */
function BoardFrame({ width, height }: { width: number; height: number }) {
  const shapes = useMemo(() => ({
    slab: new THREE.ExtrudeGeometry(roundedRect(width + 0.4, height + 0.4, 0.5), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 16 }),
    line: new THREE.ShapeGeometry(roundedRect(width + 0.1, height + 0.1, 0.34), 16),
    face: new THREE.ShapeGeometry(roundedRect(width, height, 0.3), 16),
  }), [width, height]);
  useEffect(() => () => { shapes.slab.dispose(); shapes.line.dispose(); shapes.face.dispose(); }, [shapes]);
  return (
    <>
      <mesh geometry={shapes.slab} position={[0, 0, -4.44]}>
        <meshStandardMaterial color="#1645FF" metalness={0.2} roughness={0.45} emissive="#1645FF" emissiveIntensity={0.55} />
      </mesh>
      <mesh geometry={shapes.line} position={[0, 0, -4.245]}>
        <meshBasicMaterial color="#FFE500" />
      </mesh>
      <mesh geometry={shapes.face} position={[0, 0, -4.24]}>
        <meshBasicMaterial color="#061033" />
      </mesh>
    </>
  );
}

function Rig({ stage, levelRef }: { stage: RefObject<SearchStage>; levelRef: RefObject<number> }) {
  const size = useThree((three) => three.size);
  const gavel = useRef<THREE.Group>(null);
  const lectern = useRef<THREE.Group>(null);
  const frame = useRef<THREE.Group>(null);
  const frameWide = useRef<THREE.Group>(null);
  const frameTall = useRef<THREE.Group>(null);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const lamps = useRef<(THREE.SpotLight | null)[]>([]);
  const lit = useRef<boolean[]>([]);
  const point = useMemo(() => new THREE.Vector3(), []);
  const targets = useMemo(() => ROOM_SPOTS.map(() => { const o = new THREE.Object3D(); o.position.set(0, 1, 0); return o; }), []);

  useFrame((three) => {
    const camera = three.camera as THREE.PerspectiveCamera;
    const now = performance.now();
    const t = now / 1000;
    const s = stage.current;
    const aspect = size.width / Math.max(1, size.height);
    const tall = aspect < TALL_ASPECT;
    const lined = searchSpots(s.total, tall);
    const spots = gatheredSpots(lined, gatherProgress(s.gatherAt, now));
    const board: WallRect = tall ? BOARD_TALL : BOARD_WIDE;
    if (frame.current) frame.current.position.set(board.x, board.y, 0);
    if (frameWide.current) frameWide.current.visible = !tall;
    if (frameTall.current) frameTall.current.visible = tall;
    // With a manager in the middle the lectern stands behind the line, raised so the gavel shows over the heads.
    const raised = tall || spots.length % 2 === 1;
    lectern.current?.position.set(0, raised ? 0.9 : 0, raised ? -2.6 : -1.2);

    const sinceFull = s.fullAt ? (now - s.fullAt) / 1000 : -1;
    const isFull = sinceFull >= 0;
    const swoop = sinceFull < 0 ? 0 : smooth(sinceFull / 1.6);
    levelRef.current += ((isFull ? 1 : HOUSE_LIGHTS_LOW) - levelRef.current) * 0.06;

    // Far enough back to keep every manager, paddle included, inside the width, and from the feet to the top of the board inside the height.
    // (Two friends on a tall screen: framed as three, or the board hangs cut in half over them.)
    const halfWidth = Math.max(tall ? 1.35 : 0, lined[lined.length - 1][0]) + (tall ? 1.15 : 1.5);
    const half = Math.tan((FOV * Math.PI) / 360);
    const zoom = s.zoomAt && now >= s.zoomAt ? smooth((now - s.zoomAt) / 1500) : 0;
    const framed = Math.max(tall ? 14.5 : 12.5, halfWidth / (half * aspect) + 1.8);
    // The showdown's close-up: in on the managers and their cards, the board left above the frame.
    // As close as still keeps the whole closed-up line in the width, and boots to cards in the height of a low screen.
    const edge = Math.max(tall ? 0.95 : 0, ...spots.map(([x]) => Math.abs(x))) + (tall ? 0.85 : 1.05);
    const close = Math.max(tall ? 0 : 8.6, edge / (half * aspect) + Math.max(...spots.map(([, z]) => z)) + 0.4);
    const far = framed - swoop * 0.5;
    const distance = far - zoom * Math.max(0, far - close);
    const fog = three.scene.fog as THREE.Fog | null;
    if (fog) { fog.near = distance + 5; fog.far = distance + 25; }
    const knock = [0.16, 0.5].reduce((sum, at) => sum + (sinceFull >= at && sinceFull < at + 0.22 ? (1 - (sinceFull - at) / 0.22) : 0), 0);
    // The camera drifts across the room while it waits.
    camera.position.set(
      Math.sin(t * 0.2) * 0.6 * (1 - swoop * 0.7) * (1 - zoom) + Math.sin(t * 90) * 0.035 * knock,
      3.2 - zoom * 0.9 + Math.sin(t * 0.31) * 0.1 + Math.cos(t * 80) * 0.04 * knock,
      distance,
    );
    camera.lookAt(0, (tall ? 3.9 : 2.3) + zoom * (tall ? -0.1 : -0.4), 0);
    camera.updateMatrixWorld();

    if (gavel.current) gavel.current.rotation.z = !isFull && s.fx.walkIn ? gavelTap((now - s.arrivals.reduce((last, at) => (at <= now && at > last ? at : last), 0)) / 1000) : gavelAngle(sinceFull);
    for (let index = 0; index < MAX_SEATS; index += 1) {
      const group = groups.current[index];
      if (!group) continue;
      const spot = spots[index];
      group.visible = Boolean(spot);
      if (!spot) continue;
      group.position.set(spot[0], 0, spot[1]);
      // A walking manager's lamp waits for him to reach his spot, then snaps on.
      const filled = Boolean(s.filled[index]) && (!s.fx.walkIn || now >= (s.arrivals[index] ?? 0));
      const ring = rings.current[index];
      if (ring) {
        const material = ring.material as THREE.MeshBasicMaterial;
        material.color.set(s.colors[index] ?? '#ffffff');
        // An empty seat's ring breathes: somebody is on the way.
        material.opacity = filled ? 0.75 : 0.16 + 0.1 * Math.sin(t * 2.2 + index);
      }
      const lamp = lamps.current[index];
      if (lamp) {
        const cardAt = s.cardsAt?.[index] ?? 0;
        const flare = cardAt && now >= cardAt ? Math.max(0, 1 - (now - cardAt) / 700) : 0;
        const target = (filled ? (isFull ? 46 : 34) : 3) + flare * 60;
        if (s.fx.walkIn && filled && !lit.current[index]) lamp.intensity = target * 1.5;
        else lamp.intensity += (target - lamp.intensity) * 0.08;
        lit.current[index] = filled;
      }
    }

    const project: Project = (x, y, z) => {
      point.set(x, y, z).project(camera);
      return { x: (point.x * 0.5 + 0.5) * size.width, y: (-point.y * 0.5 + 0.5) * size.height };
    };
    s.onFrame(project, spots, now, board);
  });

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
            intensity={3}
            color="#fff1d6"
          />
          <mesh position={[0, 0.012, 0]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.62, 32]} />
            <meshBasicMaterial color="#000000" transparent opacity={0.42} />
          </mesh>
          <mesh ref={(mesh) => { rings.current[index] = mesh; }} position={[0, 0.016, 0]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.78, 0.92, 48]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.2} />
          </mesh>
        </group>
      ))}

      {/* The board on the wall that holds the search clock: Quizball blue, a yellow line round a deep navy face. */}
      <group ref={frame}>
        <group ref={frameWide}><BoardFrame width={BOARD_WIDE.width} height={BOARD_WIDE.height} /></group>
        <group ref={frameTall} visible={false}><BoardFrame width={BOARD_TALL.width} height={BOARD_TALL.height} /></group>
      </group>

      {/* A phone's camera stands far back: the floor runs on under it. */}
      <mesh position={[0, -0.01, 20]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[80, 60]} />
        <meshStandardMaterial color="#4a2d18" roughness={0.5} metalness={0.05} />
      </mesh>

      <Lectern groupRef={lectern} gavelRef={gavel} />
      {/* A lamp of its own, so the hammer is never lost in the dark. */}
      <pointLight position={[0, 3.2, 0.4]} intensity={9} distance={7} color="#ffd9a0" />
    </>
  );
}

export default function AuctionSearchScene({ stage, wall }: { stage: RefObject<SearchStage>; wall?: WallStyle }) {
  const level = useRef(stage.current.fullAt ? 1 : HOUSE_LIGHTS_LOW);
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, 2]}
      camera={{ position: [0, 4.3, 12], fov: FOV, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#040818']} />
      <fog attach="fog" args={['#040818', 16, 36]} />
      <Room level={level} wall={wall} stillWithin={4} />
      <Rig stage={stage} levelRef={level} />
    </Canvas>
  );
}
