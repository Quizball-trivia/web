/**
 * The Road's three balls on the store's toon ball (features/balls): the same cel material, outline and rim, each with a
 * design of its own drawn over the shared panel shader. "floodlight" (L2): white, twelve floodlight flares on navy
 * discs, one on each pentagon. "comet" (L15): white, one bold gold comet sweeping round the ball, head to tail, that
 * glows and pulses. "laurel" (L40, its own ball, not the Season Set's): night navy, a gold laurel wreath round it.
 */

import * as THREE from "three";

import { applyBallDesign } from "@/features/zone-match/zoneMatch3d.balls";
import { TOON_INK, TOON_OUTLINE } from "@/features/balls/toonBall";
import type { RoadBallLook } from "../road";

export type { RoadBallLook };

const RIM = 0.035;
const RIM_OPACITY = 0.16;

const LOOK: Record<RoadBallLook, { base: string; disc: string; gold: string; core: string; seam: string; glow: number }> = {
  floodlight: { base: "#F6F7FA", disc: "#14275E", gold: "#FFC83A", core: "#FFF8DE", seam: "#1B2A55", glow: 0 },
  comet: { base: "#F6F7FA", disc: "#14275E", gold: "#FFC83A", core: "#FFF8DE", seam: "#1B2A55", glow: 1 },
  laurel: { base: "#12224F", disc: "#0A1636", gold: "#FFC83A", core: "#FFE9A6", seam: "#3B5196", glow: 0 },
};

const vec = (hex: string) => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};

function flareGlsl(look: RoadBallLook): string {
  const l = LOOK[look];
  const seamLine = `
  // The classic 32-panel seams (the borrowed design drew its own).
  seam = 1.0 - smoothstep(uSeamW * 0.6, uSeamW, best - second);`;
  if (look === "laurel") {
    // Two gold laurel wreaths, one round the front of the ball and one round the back, each open at the top: a stem
    // with a leaf either side of it in every step, leaning along the stem, each leaf with a light midrib.
    return `
  float roadGold = 0.0;${seamLine}
  {
    vec3 ax = normalize(vec3(0.05, 0.35, 0.94));
    vec3 e1 = normalize(vec3(0.0, 1.0, 0.0) - ax * ax.y);
    vec3 e2 = cross(ax, e1);
    col = ${vec(l.base)};
    for (int w = 0; w < 2; w++) {
      float lat = w == 0 ? 0.6 : -0.6;
      float r = sqrt(1.0 - lat * lat);
      float lv = dot(bn, ax) - lat;
      float ang = angle2(vec2(dot(bn, e1), dot(bn, e2)));
      if (abs(lv) > 0.2 || abs(ang) < 0.5) continue;
      float lt = ang * 18.0 / PI2;
      float lu = (fract(lt) - 0.5) * PI2 * r / 18.0;
      // Leaves lean away from the open top on both branches.
      float dir = ang > 0.0 ? 1.0 : -1.0;
      for (int side = 0; side < 2; side++) {
        float sd = side == 0 ? 1.0 : -1.0;
        vec2 lp = rot2(vec2(lu, lv - sd * 0.07), sd * dir * 0.55);
        float leaf = (lp.x * lp.x) / (0.125 * 0.125) + (lp.y * lp.y) / (0.05 * 0.05);
        if (leaf < 1.4) col = ${vec(l.disc)};
        if (leaf < 1.0) { col = ${vec(l.gold)}; roadGold = 1.0; }
        if (leaf < 1.0 && abs(lp.y) < 0.007 && abs(lp.x) < 0.09) col = ${vec(l.core)};
      }
      if (abs(lv) < 0.012) { col = ${vec(l.gold)}; roadGold = 1.0; }
    }
  }
  diffuseColor.rgb = mix(col, ${vec(l.seam)}, seam * (1.0 - roadGold));`;
  }
  if (look === "comet") {
    return `
  float roadGold = 0.0;${seamLine}
  {
    vec3 head = normalize(vec3(0.15, 0.2, 1.0));
    vec3 ax = normalize(cross(head, vec3(1.0, 0.35, 0.0)));
    vec3 v = cross(ax, head);
    float a = atan(dot(bn, v), dot(bn, head));
    float tail = a < 0.0 ? -a : 99.0;
    float k = 1.0 - clamp(tail / 4.2, 0.0, 1.0);
    float h = dot(bn, ax) + 0.05 * sin(tail * 4.0) * (1.0 - k);
    float w = 0.035 + 0.25 * k * k;
    col = ${vec(l.base)};
    if (tail < 4.2 && abs(h) < w + 0.04) col = ${vec(l.disc)};
    if (tail < 4.2 && abs(h) < w) { col = ${vec(l.gold)}; roadGold = 1.0; }
    float hd = angleTo(bn, head);
    if (hd < 0.42) col = ${vec(l.disc)};
    if (hd < 0.36) { col = ${vec(l.gold)}; roadGold = 1.0; }
    if (hd < 0.15) { col = ${vec(l.core)}; roadGold = 1.0; }
  }
  diffuseColor.rgb = mix(col, ${vec(l.seam)}, seam * (1.0 - roadGold));`;
  }
  return `
  float roadGold = 0.0;${seamLine}
  {
    vec3 pc = nearPent(bn);
    vec2 q = around(bn, pc, upFor(pc));
    float r = length(q);
    float a = angle2(q);
    float rays = pow(abs(cos(a * 4.0)), 12.0) + 0.55 * pow(abs(cos(a * 4.0 + 0.7854)), 12.0);
    col = ${vec(l.base)};
    if (r < 0.31) col = ${vec(l.disc)};
    if (r < 0.065 + 0.24 * rays && r < 0.36) { col = ${vec(l.gold)}; roadGold = 1.0; }
    if (r < 0.07) { col = ${vec(l.core)}; roadGold = 1.0; }
  }
  diffuseColor.rgb = mix(col, ${vec(l.seam)}, seam);`;
}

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
  const glow = LOOK[look].glow;
  const material = new THREE.MeshToonMaterial({ gradientMap: gradient });
  // "season3" only supplies the shared panel shader; the colours and pattern are replaced below.
  applyBallDesign(material, "season3", {
    seamScale: 1.8,
    toon: true,
    extend: (shader) => {
      shader.uniforms.uRoadPulse = pulse;
      shader.fragmentShader = shader.fragmentShader
        .replace("uniform float uToon;", "uniform float uToon; uniform float uRoadPulse;")
        .replace("diffuseColor.rgb = mix(col, uSeam, seam);", flareGlsl(look))
        .replace("vec3 ballGlow = uGlow * glow;", `vec3 ballGlow = uGlow * glow + vec3(1.0, 0.72, 0.12) * roadGold * ${glow.toFixed(1)} * (0.35 + 0.65 * uRoadPulse);`)
        .replace("#include <opaque_fragment>", TOON_HIGHLIGHT);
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
