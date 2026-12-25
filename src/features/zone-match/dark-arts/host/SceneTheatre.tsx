'use client';

/**
 * A stage of its own for a Dark Art where the game has no 3D scene on screen: the pitch, the stands, the two players.
 * It is mounted for the moment and fills its parent.
 */

import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type { StandTeams } from '@/features/stadium/Stadium3D';
import { StadiumPitch } from '@/features/stadium/StadiumLab';
import { LiteStands } from '@/features/stage/LiteStands';
import { SceneDriver, type ScenePlace } from './SceneDriver';
import { SceneLayer } from './SceneLayer';
import type { SceneHost } from './sceneHost';

const PLACE: ScenePlace = { x: 0, y: 0, z: 2.4, scale: 1, cut: true };
const NONE = () => null;

/** Tells once the first picture is up: the scene waits for it. */
function Painted({ onReady }: { onReady?: () => void }) {
  const told = useRef(false);
  useFrame(() => { if (!told.current) { told.current = true; requestAnimationFrame(() => onReady?.()); } });
  return null;
}

export default function SceneTheatre({ host, colors, onReady, open, zoom }: { host: SceneHost; colors: StandTeams['colors']; onReady?: () => void; open?: ScenePlace['open']; zoom?: number }) {
  const [teams] = useState<StandTeams>(() => ({ colors, yourEnd: -1 }));
  useEffect(() => () => host.stop(), [host]);
  return (
    <div className="absolute inset-0 isolate overflow-hidden bg-surface-page">
      <Canvas className="!absolute inset-0" dpr={[1, 1.75]} shadows camera={{ position: [0, 4, 14], fov: 36, near: 0.1, far: 200 }} gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}>
        <color attach="background" args={['#07111d']} />
        <fog attach="fog" args={['#07111d', 40, 120]} />
        <ambientLight intensity={0.35} color="#C7DBFF" />
        <hemisphereLight args={['#EAF5FF', '#163b2d', 1.1]} />
        <directionalLight position={[6, 22, 18]} intensity={2.3} color="#FFF8DF" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.0002} />
        <directionalLight position={[-10, 8, 6]} intensity={0.9} color="#9FC8FF" />
        <StadiumPitch />
        <LiteStands teams={teams} tifo={NONE} />
        <SceneDriver host={host} place={() => ({ ...PLACE, open, zoom })} />
        <Painted onReady={onReady} />
      </Canvas>
      <SceneLayer host={host} className="z-10" />
    </div>
  );
}
