'use client';

/**
 * The showdown's backdrop (prototype): Kick Off's 3D stadium as the search screen leaves it once the opponent is found:
 * empty stands under bright floodlights, the camera low on the pitch, still. Without WebGL, the search screen's sky-and-grass gradient.
 */

import { useEffect, useLayoutEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Stadium3D } from '@/features/stadium/Stadium3D';
import { StadiumPitch } from '@/features/stadium/StadiumLab';
import { useCanvasDpr } from '@/features/stadium/canvasFrameBudget';
import { findScene } from '@/features/stadium/crowd/scenes';
import { useWebGL } from '@/features/zone-match/zoneMatch3d.webgl';

const BACKDROP = 'linear-gradient(180deg, #0b1430 0%, #17213f 34%, #24304f 44%, #1f7a35 47%, #2c9440 100%)';
/** Standing still: low on the pitch facing the stands on wide screens, high above the halfway line on phones. */
function Camera({ phone }: { phone: boolean }) {
  const camera = useThree((st) => st.camera);
  useLayoutEffect(() => {
    // Phones look down at the pitch so the grass fills the tall screen and the stands sit only along the top.
    if (phone) camera.position.set(0, 18, 26);
    else camera.position.set(0, 5, 22);
    if (phone) camera.lookAt(0, 0, -6);
    else camera.lookAt(0, 5.5, -6);
  }, [camera, phone]);
  return null;
}

const SETTLE_MS = 1_500;

export function ShowdownStadium3D({ phone }: { phone: boolean }) {
  const webgl = useWebGL();
  const dpr = useCanvasDpr();
  // A stopped clock: the LED boards and everything else in the stadium hold still behind the players.
  const [clock] = useState(() => () => 0);
  const [empty] = useState(() => () => 0);
  const [bright] = useState(() => () => 1);
  const [glow] = useState(() => () => 1.4);
  const scene = findScene('scarf-twirl');
  // Nothing moves: after its first moments (textures still arriving) the stadium is drawn again only when asked.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(true), SETTLE_MS);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div className="absolute inset-0" style={{ background: BACKDROP }} aria-hidden data-showdown-stadium3d>
      {webgl !== false && (
        <Canvas camera={{ position: [0, 5, 22], fov: phone ? 52 : 42, near: 0.1, far: 400 }} gl={{ antialias: true }} dpr={dpr} resize={{ offsetSize: true }} frameloop={settled ? 'demand' : 'always'}>
          <color attach="background" args={['#0b1430']} />
          <fog attach="fog" args={['#1a2442', 55, 190]} />
          <hemisphereLight args={['#a9bcff', '#123a1c', 1.2]} />
          <directionalLight position={[20, 40, 25]} color="#fff0d8" intensity={1.8} />
          <StadiumPitch />
          <Stadium3D scene={scene} text="" clock={clock} brightness={bright} fill={empty} exterior glow={glow} cutaway />
          <Camera phone={phone} />
        </Canvas>
      )}
    </div>
  );
}
