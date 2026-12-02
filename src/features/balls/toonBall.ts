/**
 * The match-ball designs in the house style (owner, 12-01: "3D, but in our style"): the toon material
 * (zoneMatch3d.balls' makeToonBallMaterial), its lights, a dark outline (an inverted hull) and, outside it, a faint
 * light rim so the ball separates from the store's dark cards.
 */

import * as THREE from "three";

import { createToonGradient, makeToonBallMaterial } from "@/features/zone-match/zoneMatch3d.balls";

export { createToonGradient };
import type { BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";

/** The flat art's outline colour (flair frames' INK). */
export const TOON_INK = "#0A1620";
/** Outline and rim thickness, shares of the ball's radius. */
export const TOON_OUTLINE = 0.075;
const RIM = 0.035;
/** The light rim's strength (owner can ask for it stronger). */
const RIM_OPACITY = 0.16;
/** How far from the centre the ball's drawing reaches (ball + outline + rim), in ball radii: cameras frame this. */
export const TOON_EXTENT = 1 + TOON_OUTLINE + RIM + 0.005;

/** Lit = the design's own colours (ambient + sun ≈ π with the toon gradient's top step), the shade one clear band. */
export function addToonLights(scene: THREE.Object3D) {
  scene.add(new THREE.AmbientLight("#ffffff", 1.0));
  const sun = new THREE.DirectionalLight("#ffffff", 2.15);
  sun.position.set(-3, 4, 5);
  scene.add(sun);
}

const hull = (geometry: THREE.BufferGeometry, scale: number, material: THREE.Material) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.setScalar(scale);
  return mesh;
};

/**
 * The ball (radius 1), its outline and rim. Dispose with disposeToonBall; the geometry and `gradient` (the canvas's
 * createToonGradient, shared by its balls) are the caller's to dispose.
 */
export function makeToonBall(style: BallStyle, geometry: THREE.BufferGeometry, gradient: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const rim = new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.BackSide, transparent: true, opacity: RIM_OPACITY, depthWrite: false });
  group.add(
    hull(geometry, 1 + TOON_OUTLINE + RIM, rim),
    hull(geometry, 1 + TOON_OUTLINE, new THREE.MeshBasicMaterial({ color: TOON_INK, side: THREE.BackSide })),
    new THREE.Mesh(geometry, makeToonBallMaterial(style, gradient)),
  );
  return group;
}

export function disposeToonBall(group: THREE.Group) {
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose();
  });
}
