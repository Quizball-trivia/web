'use client';

import { useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Lectern, ROOM_SPOTS, Room, gavelAngle, type Project, type WallRect } from './AuctionRoomScene';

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
  /** When the last seat was taken; 0 while the search runs. */
  fullAt: number;
  onFrame: (project: Project, spots: [number, number][], now: number, board: WallRect) => void;
}

const FOV = 34;
const HOUSE_LIGHTS_LOW = 0.42;
const MAX_SEATS = ROOM_SPOTS.length;
const smooth = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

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

function Rig({ stage, levelRef }: { stage: RefObject<SearchStage>; levelRef: RefObject<number> }) {
  const size = useThree((three) => three.size);
  const gavel = useRef<THREE.Group>(null);
  const lectern = useRef<THREE.Group>(null);
  const frame = useRef<THREE.Group>(null);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const lamps = useRef<(THREE.SpotLight | null)[]>([]);
  const point = useMemo(() => new THREE.Vector3(), []);
  const targets = useMemo(() => ROOM_SPOTS.map(() => { const o = new THREE.Object3D(); o.position.set(0, 1, 0); return o; }), []);

  useFrame((three) => {
    const camera = three.camera as THREE.PerspectiveCamera;
    const now = performance.now();
    const t = now / 1000;
    const s = stage.current;
    const aspect = size.width / Math.max(1, size.height);
    const tall = aspect < 1.05;
    const spots = searchSpots(s.total, tall);
    const board: WallRect = tall ? { x: 0, y: 6.0, width: 5.6, height: 2.4 } : { x: 0, y: 4.5, width: 6.2, height: 2.0 };
    if (frame.current) { frame.current.position.set(board.x, board.y, 0); frame.current.scale.set(board.width, board.height, 1); }
    // With a manager in the middle the lectern stands behind the line, raised so the gavel shows over the heads.
    const raised = tall || spots.length % 2 === 1;
    lectern.current?.position.set(0, raised ? 0.9 : 0, raised ? -2.6 : -1.2);

    const sinceFull = s.fullAt ? (now - s.fullAt) / 1000 : -1;
    const swoop = sinceFull < 0 ? 0 : smooth(sinceFull / 1.6);
    levelRef.current += ((s.fullAt ? 1 : HOUSE_LIGHTS_LOW) - levelRef.current) * 0.06;

    // Far enough back to keep every manager, paddle included, inside the width, and from the feet to the top of the board inside the height.
    const halfWidth = spots[spots.length - 1][0] + (tall ? 1.15 : 1.5);
    const half = Math.tan((FOV * Math.PI) / 360);
    const distance = Math.max(tall ? 14.5 : 12.5, halfWidth / (half * aspect) + 1.8) - swoop * 0.5;
    const fog = three.scene.fog as THREE.Fog | null;
    if (fog) { fog.near = distance + 5; fog.far = distance + 25; }
    const knock = [0.16, 0.5].reduce((sum, at) => sum + (sinceFull >= at && sinceFull < at + 0.22 ? (1 - (sinceFull - at) / 0.22) : 0), 0);
    // The camera drifts across the room while it waits.
    camera.position.set(
      Math.sin(t * 0.2) * 1.1 * (1 - swoop * 0.7) + Math.sin(t * 90) * 0.035 * knock,
      3.2 + Math.sin(t * 0.31) * 0.1 + Math.cos(t * 80) * 0.04 * knock,
      distance,
    );
    camera.lookAt(0, tall ? 3.5 : 2.0, 0);
    camera.updateMatrixWorld();

    if (gavel.current) gavel.current.rotation.z = gavelAngle(sinceFull);
    for (let index = 0; index < MAX_SEATS; index += 1) {
      const group = groups.current[index];
      if (!group) continue;
      const spot = spots[index];
      group.visible = Boolean(spot);
      if (!spot) continue;
      group.position.set(spot[0], 0, spot[1]);
      const filled = Boolean(s.filled[index]);
      const ring = rings.current[index];
      if (ring) {
        const material = ring.material as THREE.MeshBasicMaterial;
        material.color.set(s.colors[index] ?? '#ffffff');
        // An empty seat's ring breathes: somebody is on the way.
        material.opacity = filled ? 0.75 : 0.16 + 0.1 * Math.sin(t * 2.2 + index);
      }
      const lamp = lamps.current[index];
      if (lamp) lamp.intensity += ((filled ? (s.fullAt ? 46 : 34) : 3) - lamp.intensity) * 0.08;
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

      {/* The gold frame on the wall that holds the search clock. */}
      <group ref={frame}>
        <mesh position={[0, 0, -4.36]} scale={[1.05, 1.14, 1]}>
          <boxGeometry args={[1, 1, 0.16]} />
          <meshStandardMaterial color="#d7a53a" metalness={0.75} roughness={0.3} emissive="#d7a53a" emissiveIntensity={0.25} />
        </mesh>
        <mesh position={[0, 0, -4.27]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial color="#080d10" />
        </mesh>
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

export default function AuctionSearchScene({ stage }: { stage: RefObject<SearchStage> }) {
  const level = useRef(stage.current.fullAt ? 1 : HOUSE_LIGHTS_LOW);
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, 1.5]}
      camera={{ position: [0, 4.3, 12], fov: FOV, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#060d0c']} />
      <fog attach="fog" args={['#060d0c', 16, 36]} />
      <Room level={level} />
      <Rig stage={stage} levelRef={level} />
    </Canvas>
  );
}
