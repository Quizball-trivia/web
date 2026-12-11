"use client";

/**
 * The shop's ball previews: one WebGL canvas laid over the shop's scroll area draws every ball card's design, spinning,
 * into its slot (browsers cap live WebGL contexts at ~16, so not one canvas per card). The match ball's designs in the
 * house toon style (features/balls/toonBall).
 */

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

import type { BallStyle } from "@/features/zone-match/zoneMatch3d.balls";
import { TOON_EXTENT, addToonLights, createToonGradient, disposeToonBall, makeToonBall } from "@/features/balls/toonBall";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";

export type BallSlots = Map<HTMLElement, BallStyle>;

interface View {
  scene: THREE.Scene;
  ball: THREE.Group;
}

const CLEAR = new THREE.Color("#000000");

function Balls({ slots }: { slots: BallSlots }) {
  const views = useRef(new Map<BallStyle, View>());
  const geometry = useRef<THREE.SphereGeometry | null>(null);
  // This canvas's toon light steps, shared by its balls and freed with it.
  const steps = useRef<THREE.DataTexture | null>(null);
  const [camera] = useState(() => {
    const c = new THREE.OrthographicCamera(-TOON_EXTENT, TOON_EXTENT, TOON_EXTENT, -TOON_EXTENT, 0.1, 20);
    c.position.set(0, 0, 5);
    return c;
  });
  // Still balls with reduced motion (the canvas still draws every frame: it follows the cards as they scroll).
  const reduce = usePrefersReducedMotion();
  useEffect(() => {
    const all = views.current;
    return () => {
      all.forEach((v) => disposeToonBall(v.ball));
      geometry.current?.dispose();
      steps.current?.dispose();
      geometry.current = null;
      steps.current = null;
      all.clear();
    };
  }, []);
  const viewOf = (style: BallStyle): View => {
    let view = views.current.get(style);
    if (!view) {
      geometry.current ??= new THREE.SphereGeometry(1, 64, 48);
      steps.current ??= createToonGradient();
      const scene = new THREE.Scene();
      addToonLights(scene);
      const ball = makeToonBall(style, geometry.current, steps.current);
      ball.rotation.set(0.35, 0, 0.1);
      scene.add(ball);
      view = { scene, ball };
      views.current.set(style, view);
    }
    return view;
  };
  useFrame(({ gl }, dt) => {
    const box = gl.domElement.getBoundingClientRect();
    gl.setScissorTest(false);
    gl.setClearColor(CLEAR, 0);
    gl.clear();
    gl.setScissorTest(true);
    const spun = new Set<BallStyle>();
    slots.forEach((style, el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.bottom < box.top || r.top > box.bottom || r.right < box.left || r.left > box.right) return;
      const view = viewOf(style);
      if (!reduce && !spun.has(style)) {
        view.ball.rotation.y += dt * 0.9;
        spun.add(style);
      }
      const x = r.left - box.left;
      const y = box.bottom - r.bottom;
      gl.setViewport(x, y, r.width, r.height);
      gl.setScissor(x, y, r.width, r.height);
      gl.render(view.scene, camera);
    });
    gl.setScissorTest(false);
  }, 1);
  return null;
}

/** `paused`: a confirm is open over the shop (its tap preview draws its own ball): nothing drawn meanwhile. */
export default function BallSpinCanvas({ slots, paused = false }: { slots: BallSlots; paused?: boolean }) {
  return (
    <Canvas
      frameloop={paused ? "never" : "always"}
      className="!pointer-events-none !absolute inset-0"
      style={{ zIndex: 5 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      // No tone mapping: the toon balls' flat colours come out as picked.
      flat
      onCreated={({ gl }) => {
        gl.autoClear = false;
      }}
    >
      <Balls slots={slots} />
    </Canvas>
  );
}
