import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";

import { createToonGradient, disposeToonBall, makeToonBall } from "../toonBall";
import { makeRoadBall } from "@/features/season-road/art/roadBallMaterial";

const toonMaterialOf = (group: THREE.Object3D) => {
  let found: THREE.MeshToonMaterial | null = null;
  group.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshToonMaterial) found = o.material;
  });
  return found as THREE.MeshToonMaterial | null;
};

describe("toon ball light steps (one per canvas, freed with it)", () => {
  it("are a fresh texture per canvas, never a module-wide one", () => {
    const a = createToonGradient();
    const b = createToonGradient();
    expect(a).not.toBe(b);
    a.dispose();
    b.dispose();
  });

  it("are shared by a canvas's balls and left to the canvas: disposing a ball keeps them, the canvas frees them", () => {
    const geometry = new THREE.SphereGeometry(1, 8, 6);
    const steps = createToonGradient();
    // A renderer that drew with the texture listens for its disposal to free the GPU copy (WebGLTextures).
    const rendererListener = vi.fn();
    steps.addEventListener("dispose", rendererListener);
    const one = makeToonBall("classic", geometry, steps);
    const two = makeToonBall("aztec86", geometry, steps);
    expect(toonMaterialOf(one)?.gradientMap).toBe(steps);
    expect(toonMaterialOf(two)?.gradientMap).toBe(steps);
    disposeToonBall(one);
    expect(rendererListener).not.toHaveBeenCalled();
    disposeToonBall(two);
    steps.dispose();
    expect(rendererListener).toHaveBeenCalledTimes(1);
    geometry.dispose();
  });

  it("road balls take the canvas's steps too", () => {
    const geometry = new THREE.SphereGeometry(1, 8, 6);
    const steps = createToonGradient();
    const listener = vi.fn();
    steps.addEventListener("dispose", listener);
    for (const look of ["floodlight", "comet", "laurel"] as const) {
      const ball = makeRoadBall(look, geometry, steps);
      expect(toonMaterialOf(ball.group)?.gradientMap).toBe(steps);
      ball.dispose();
    }
    expect(listener).not.toHaveBeenCalled();
    steps.dispose();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
