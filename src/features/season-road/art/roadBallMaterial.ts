/**
 * The Road's three balls on the store's toon ball (features/balls): the same cel material, outline and rim, each with a
 * design of its own drawn over the shared panel shader. "floodlight" (L2): white, twelve floodlight flares on navy
 * discs, one on each pentagon. "comet" (L15): white, one bold gold comet sweeping round the ball, head to tail, that
 * glows and pulses. "laurel" (L40, its own ball, not the Season Set's): night navy, a gold laurel wreath round it.
 */

import * as THREE from "three";

import { applyBallDesign } from "@/features/zone-match/zoneMatch3d.balls";
import { TOON_INK, TOON_OUTLINE } from "@/features/balls/toonBall";
import type { RoadBallLook } from "../roadBalls";
import { roadBallGlow, roadBallShader } from "./roadBallDesign";

export type { RoadBallLook };

const RIM = 0.035;
const RIM_OPACITY = 0.16;

const TOON_HIGHLIGHT = `
  float ballHl = dot(normalize(normal), normalize(vec3(-0.5, 0.62, 0.6)));
  outgoingLight = mix(outgoingLight, vec3(1.0), 0.6 * step(0.978, ballHl));
  #include <opaque_fragment>`;

export interface RoadBallObject {
  group: THREE.Group;
  /** 0–1: how bright the night ball's gold glows (animated by the caller). */
  pulse: { value: number };
  dispose: () => void;
}

/** `gradient`: the canvas's createToonGradient (the caller disposes it, with the geometry). */
export function makeRoadBall(look: RoadBallLook, geometry: THREE.BufferGeometry, gradient: THREE.Texture): RoadBallObject {
  const pulse = { value: 0 };
  const glow = roadBallGlow(look);
  const material = new THREE.MeshToonMaterial({ gradientMap: gradient });
  // "season3" only supplies the shared panel shader; the colours and pattern are replaced below.
  applyBallDesign(material, "season3", {
    seamScale: 1.8,
    toon: true,
    extend: (shader) => {
      roadBallShader(look, pulse)(shader);
      shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", TOON_HIGHLIGHT);
    },
  });
  material.customProgramCacheKey = () => `road-ball-${look}`;

  const rim = new THREE.MeshBasicMaterial({ color: glow ? "#FFD23F" : "#ffffff", side: THREE.BackSide, transparent: true, opacity: RIM_OPACITY, depthWrite: false });
  const ink = new THREE.MeshBasicMaterial({ color: TOON_INK, side: THREE.BackSide });
  const hull = (scale: number, m: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, m);
    mesh.scale.setScalar(scale);
    return mesh;
  };
  const group = new THREE.Group();
  group.add(hull(1 + TOON_OUTLINE + RIM, rim), hull(1 + TOON_OUTLINE, ink), new THREE.Mesh(geometry, material));
  if (glow) group.userData.rim = rim;
  return {
    group,
    pulse,
    dispose: () => {
      material.dispose();
      rim.dispose();
      ink.dispose();
    },
  };
}
