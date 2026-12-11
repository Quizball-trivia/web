"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import { addToonLights, createToonGradient, TOON_EXTENT } from "@/features/balls/toonBall";
import { useWebGL } from "@/features/zone-match/zoneMatch3d.webgl";
import { cn } from "@/lib/utils";
import { makeRoadBall, type RoadBallLook } from "./roadBallMaterial";
import { roadBallImage } from "../road";

/** Pictures of each ball (rendered from this canvas on /dev/season-road), for tiles and the store strip. */
export { roadBallImage };

function Ball({ look, spin }: { look: RoadBallLook; spin: boolean }) {
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const ball = useRef<ReturnType<typeof makeRoadBall> | null>(null);
  const phase = useRef(0);
  useEffect(() => {
    const geometry = new THREE.SphereGeometry(1, 64, 48);
    const steps = createToonGradient();
    const made = makeRoadBall(look, geometry, steps);
    made.group.rotation.set(0.35, 0, 0.1);
    const lights = new THREE.Group();
    addToonLights(lights);
    scene.add(lights, made.group);
    ball.current = made;
    invalidate();
    return () => {
      scene.remove(lights, made.group);
      made.dispose();
      steps.dispose();
      geometry.dispose();
      ball.current = null;
    };
  }, [scene, invalidate, look]);

  useFrame(({ camera, size }, frameDt) => {
    // On demand a still ball renders rarely, so the first delta after it starts spinning can be seconds long.
    const dt = Math.min(frameDt, 1 / 30);
    if (size.width > 0 && camera instanceof THREE.OrthographicCamera) {
      const zoom = Math.min(size.width, size.height) / (2 * TOON_EXTENT);
      if (camera.zoom !== zoom) {
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
    }
    const b = ball.current;
    if (!b) return;
    if (spin) b.group.rotation.y += dt * 0.9;
    if (look === "comet" && spin) {
      // The pulse starts from the still ball's look (no glow), so a ball that starts spinning doesn't flash.
      phase.current += dt;
      b.pulse.value = 0.5 - 0.5 * Math.cos(phase.current * 2.2);
      const rim = b.group.userData.rim as THREE.MeshBasicMaterial | undefined;
      if (rim) rim.opacity = 0.16 + 0.74 * b.pulse.value;
    }
  });
  return null;
}

/** A Road ball in its own small canvas (the hero: one canvas). Without WebGL, its picture. */
export function RoadBall3D({ look, spin = true, capture = false, className }: { look: RoadBallLook; spin?: boolean; capture?: boolean; className?: string }) {
  const webgl = useWebGL();
  if (webgl === false) {
    // eslint-disable-next-line @next/next/no-img-element -- the ball's static picture
    return <img src={roadBallImage(look)} alt="" draggable={false} className={cn("aspect-square object-contain", className)} aria-hidden />;
  }
  return (
    <div className={cn("aspect-square", className)} aria-hidden data-road-ball={look}>
      <Canvas
        orthographic
        flat
        camera={{ position: [0, 0, 5], near: 0.1, far: 20 }}
        frameloop={spin ? "always" : "demand"}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: capture }}
        style={{ width: "100%", height: "100%" }}
      >
        <Ball look={look} spin={spin} />
      </Canvas>
    </div>
  );
}
