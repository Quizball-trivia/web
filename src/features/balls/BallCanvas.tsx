"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import { makeBallMaterial } from "@/features/zone-match/zoneMatch3d.balls";
import type { BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { useWebGL } from "@/features/zone-match/zoneMatch3d.webgl";
import { ballImage } from "@/features/zone-match/zoneMatch.ballSkin";
import { TOON_EXTENT, addToonLights, createToonGradient, disposeToonBall, makeToonBall } from "./toonBall";

export type BallLook = "toon" | "real";

function Ball({ id, look, spin, roll }: { id: BallStyle; look: BallLook; spin: boolean; roll?: MutableRefObject<number> }) {
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);
  const ball = useRef<THREE.Object3D | null>(null);
  /** Rolls about the view axis; the ball inside it keeps its tilt (rolling it directly would wobble). */
  const holder = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const geometry = new THREE.SphereGeometry(1, 64, 48);
    const steps = look === "toon" ? createToonGradient() : null;
    const object: THREE.Object3D = steps ? makeToonBall(id, geometry, steps) : new THREE.Mesh(geometry, makeBallMaterial(id));
    const lights = new THREE.Group();
    if (look === "toon") {
      addToonLights(lights);
    } else {
      // The store's spinning-ball lights (BallSpinCanvas), for a fair side-by-side.
      lights.add(new THREE.HemisphereLight("#ffffff", "#3a4a40", 1.5));
      const sun = new THREE.DirectionalLight("#ffffff", 1.5);
      sun.position.set(-3, 4, 5);
      lights.add(sun);
    }
    object.rotation.set(0.35, 0, 0.1);
    const group = new THREE.Group();
    group.add(object);
    scene.add(lights, group);
    ball.current = object;
    holder.current = group;
    invalidate();
    return () => {
      scene.remove(lights, group);
      ball.current = null;
      holder.current = null;
      if (object instanceof THREE.Group) disposeToonBall(object);
      else ((object as THREE.Mesh).material as THREE.Material).dispose();
      steps?.dispose();
      geometry.dispose();
    };
  }, [scene, invalidate, id, look]);

  // A still ball renders only when its roll changes (the canvas draws on demand).
  useEffect(() => {
    if (!roll) return;
    let raf = 0;
    let last = NaN;
    const watch = () => {
      raf = requestAnimationFrame(watch);
      if (roll.current === last || !holder.current) return;
      last = roll.current;
      holder.current.rotation.z = last;
      invalidate();
    };
    watch();
    return () => cancelAnimationFrame(raf);
  }, [roll, invalidate]);

  useFrame(({ camera, size }, dt) => {
    // The canvas's frustum is in pixels (r3f): zoomed so the ball and its outline just fit.
    if (size.width > 0 && camera instanceof THREE.OrthographicCamera) {
      const zoom = size.width / (2 * TOON_EXTENT);
      if (camera.zoom !== zoom) {
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
    }
    if (spin && ball.current) ball.current.rotation.y += dt * 0.9;
  });
  return null;
}

/**
 * One ball in its own small canvas (dev page, the tap preview). `roll`: radians about the view axis. A ball that doesn't
 * spin draws only when it rolls.
 * The real look uses the store's perspective camera; the toon look an orthographic one, so its outline stays even.
 * Without WebGL, the ball's picture.
 */
export function BallCanvas({ id, look, spin = true, roll, className, capture = false }: {
  id: BallStyle;
  look: BallLook;
  spin?: boolean;
  roll?: MutableRefObject<number>;
  className?: string;
  /** Keep the drawing readable (toDataURL): the dev page renders ballImage's pictures with it. */
  capture?: boolean;
}) {
  const webgl = useWebGL();
  if (webgl === false) {
    // eslint-disable-next-line @next/next/no-img-element -- the ball's small static picture.
    return <img src={ballImage(id)} alt="" draggable={false} className={className} aria-hidden />;
  }
  return (
    <div className={className} aria-hidden>
      <Canvas
        orthographic={look === "toon"}
        // No tone mapping on the toon ball: its flat colours come out as picked.
        flat={look === "toon"}
        camera={look === "toon" ? { position: [0, 0, 5], near: 0.1, far: 20 } : { fov: 30, position: [0, 0, 3.86], near: 0.1, far: 20 }}
        frameloop={spin ? "always" : "demand"}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: capture }}
        style={{ width: "100%", height: "100%" }}
      >
        <Ball id={id} look={look} spin={spin} roll={roll} />
      </Canvas>
    </div>
  );
}
