'use client';

/** Your ground as the picture behind a screen (the coin toss): from the halfway line, the camera drifting in, the far
 * stand holding up its cards. */

import { useCallback, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';
import { findScene } from '../crowd/scenes';
import { useCanvasDpr } from '../canvasFrameBudget';
import { Stadium3D } from '../Stadium3D';
import { GroundGrass } from './Grass';
import { LabPitch } from './LabPitch';
import type { GroundKit } from './kit';
import { readMarks } from './marks';

const IDLE = findScene('idle');
const EXTERIOR = { skyRadius: 160, beams: 0.5, pool: 0.25 } as const;

/** `horizon`: where the grass meets the stands, as a share of the screen's height from the top. */
function Drift({ horizon, still }: { horizon: number; still: boolean }) {
  const [from] = useState(() => performance.now());
  useFrame(({ camera, size }) => {
    const lens = camera as THREE.PerspectiveCamera;
    const t = still ? 1 : Math.min(1, (performance.now() - from) / 7000);
    const k = 1 - (1 - t) * (1 - t);
    const fov = size.width < size.height ? 62 : 46;
    const y = 3.4;
    lens.position.set((1 - k) * 5, y, 19 - 3 * k);
    // The far boards sit on the horizon asked for.
    const down = Math.atan2(y - 0.6, lens.position.z + 18);
    const lift = Math.atan((horizon - 0.5) * 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
    lens.rotation.set(lift - down, 0, 0);
    if (lens.fov !== fov) {
      lens.fov = fov;
      lens.updateProjectionMatrix();
    }
  });
  return null;
}

/** ~30 pictures a second is plenty for a slow drift, and none once the match is being built underneath. */
const FRAME_MS = 1000 / 30;
function Pace({ on }: { on: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!on) return;
    let raf = 0;
    let last = 0;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (ms - last < FRAME_MS - 4) return;
      last = ms;
      invalidate();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [on, invalidate]);
  return null;
}

export function GroundBackdrop({ kit, horizon, on }: { kit: GroundKit; horizon: number; /** False: the picture stands still. */ on: boolean }) {
  const { ground, light } = kit;
  const still = !!useReducedMotion();
  const dpr = useCanvasDpr();
  const clock = useCallback(() => (still ? 1 : performance.now() / 1000), [still]);
  const [marks] = useState(() => readMarks(ground.id));
  const [cards] = useState(() => {
    const at = performance.now();
    return () => THREE.MathUtils.clamp((performance.now() - at - 700) / 900, 0, 1);
  });
  return (
    <Canvas className="!absolute inset-0" frameloop="demand" dpr={dpr} camera={{ position: [0, 3.4, 19], fov: 46, near: 0.2, far: 300 }} gl={{ antialias: true }} aria-hidden>
      <color attach="background" args={[light.sky]} />
      <fog attach="fog" args={light.fog} />
      <hemisphereLight args={light.hemi} />
      <directionalLight color={light.sun[0]} intensity={light.sun[1]} position={light.sun[2]} />
      <directionalLight intensity={light.fill} position={[-20, 24, -18]} />
      <GroundGrass ground={ground} wear={0.35} marks={marks} />
      <LabPitch />
      <Stadium3D scene={IDLE} clock={clock} kit={kit} exterior exteriorOptions={EXTERIOR} hideNear cards={cards} score={null} />
      <Drift horizon={horizon} still={still} />
      <Pace on={on} />
    </Canvas>
  );
}
