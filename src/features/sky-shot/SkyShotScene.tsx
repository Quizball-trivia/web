"use client";

/**
 * Sky Shot's 3D scene: the player's own footballer strikes the ball straight up and the camera rides with it, past
 * the stand, through the clouds and out to orbit. How high is decided before the kick (the answer's rarity tier); the
 * scene only plays it. Everything here is drawn from primitives: the only downloads are the shared footballer and ball.
 */

import { Component, Suspense, useCallback, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useMatchBallGeometry, useMatchBallTexture, usePitchTurf } from "@/features/mini-games/components/footballVisuals";
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { celebratePose, FULL_GROUND, FULL_H, FULL_W, idlePose, strikePose, type FullBodyPose } from "@/features/zone-match/zoneMatch.fullBody";
import type { AvatarCustomization } from "@/types/game";
import { cn } from "@/lib/utils";
import { flightOf, metresAt, type BallSkin } from "./skyShot.logic";

const BALL_RADIUS = 0.13;
/** The scene height of the highest kick: the altitude gauge runs from the grass to here. */
const TOP_Y = 96;
/** Kicks that clear the stand (scene height) get a celebration. */
const CELEBRATE_FROM_Y = 15;
/** The boot meets the ball this long after the kick starts. */
const KICK_LEAD_S = 0.45;
/** The strike pose's own clock: its boot meets the ball at 0.8, and it is back in its stance by 1.5. */
const STRIKE_CONTACT = 0.8;
const STRIKE_END = 1.5;
/** The player's avatar is drawn over the canvas (the app's own avatar art) and pinned to this spot on the grass. */
const FIGURE_X = -0.46;
/** World height of the avatar's whole frame; its soles stand at FULL_GROUND of it. */
const FIGURE_H = 2.0;
const FIGURE_W_PX = 200;
const FIGURE_H_PX = FIGURE_W_PX * (FULL_H / FULL_W);
const CAMERA_HOME = new THREE.Vector3(0.9, 1.25, 5.7);
/** Below the player's waist: in a tall phone frame he stands in the upper middle, clear of the answer bar. */
const LOOK_HOME = new THREE.Vector3(0, 0.86, 0);
/** At rest the camera looks a little to the player's side, so he stands right of the lobby's title. */
const REST_LOOK_X = -0.42;

/** The sky by camera height (scene units), as [height, horizon, zenith]: a floodlit dusk at the grass, black above the air. */
const SKY_STOPS: ReadonlyArray<readonly [number, string, string]> = [
  [0, "#ff8f5a", "#2a2f9c"], [16, "#ffa877", "#2c3aa8"], [34, "#9fc4ff", "#2148b8"], [56, "#3f63d8", "#0a1144"], [76, "#18266e", "#02030b"], [96, "#0a0f3a", "#000004"],
];

/** A visitor without an avatar of their own yet. */
const FALLBACK_AVATAR: AvatarCustomization = { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" };

export interface SkyShotKick {
  /** Changes with every kick: the same key never plays twice. */
  key: string;
  /** The answer's rarity tier; null for a kick that found nobody. */
  tier: number | null;
}

function seeded(initial: number) {
  let seed = initial;
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** How long the ball takes to reach scene height `y`: a tap-in is over in a second, orbit takes a few. */
const flightSeconds = (y: number) => 1.0 + y * 0.03;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

const SKY_VERTEX = "varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const SKY_FRAGMENT = "uniform vec3 uHorizon; uniform vec3 uZenith; varying vec3 vDir; void main() { float h = smoothstep(-0.12, 0.62, vDir.y); gl_FragColor = vec4(mix(uHorizon, uZenith, h), 1.0); }";

/** A dome that travels with the camera: warm at the horizon, deep overhead, darkening as the air runs out. */
function Sky() {
  const dome = useRef<THREE.Mesh>(null);
  const colours = useMemo(() => SKY_STOPS.map(([y, horizon, zenith]) => [y, new THREE.Color(horizon), new THREE.Color(zenith)] as const), []);
  const uniforms = useMemo(() => ({ uHorizon: { value: new THREE.Color(SKY_STOPS[0][1]) }, uZenith: { value: new THREE.Color(SKY_STOPS[0][2]) } }), []);
  const material = useRef<THREE.ShaderMaterial>(null);
  useFrame(({ camera }) => {
    if (!dome.current || !material.current) return;
    dome.current.position.copy(camera.position);
    const y = camera.position.y;
    let i = 1;
    while (i < colours.length - 1 && y > colours[i][0]) i += 1;
    const [lowY, lowHorizon, lowZenith] = colours[i - 1];
    const [highY, highHorizon, highZenith] = colours[i];
    const mix = THREE.MathUtils.clamp((y - lowY) / (highY - lowY), 0, 1);
    (material.current.uniforms.uHorizon.value as THREE.Color).copy(lowHorizon).lerp(highHorizon, mix);
    (material.current.uniforms.uZenith.value as THREE.Color).copy(lowZenith).lerp(highZenith, mix);
  });
  return (
    <mesh ref={dome} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[220, 24, 16]} />
      <shaderMaterial ref={material} args={[{ uniforms, vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT }]} side={THREE.BackSide} depthWrite={false} depthTest={false} />
    </mesh>
  );
}

/** The crowd as a texture: thousands of coloured dots on dark tiers, the same on every device. */
function useCrowdTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#141d3a"; ctx.fillRect(0, 0, 512, 128);
      const random = seeded(5);
      const shades = ["#ffd24a", "#ff5d5d", "#5db7ff", "#ffffff", "#7dffa0", "#ff9d4a", "#c9a6ff"];
      for (let row = 0; row < 18; row += 1) {
        ctx.fillStyle = "rgba(255,255,255,0.05)"; ctx.fillRect(0, row * 7 + 6, 512, 1);
        for (let x = 0; x < 512; x += 3) {
          if (random() < 0.22) continue;
          ctx.fillStyle = shades[Math.floor(random() * shades.length)];
          ctx.globalAlpha = 0.45 + random() * 0.5;
          ctx.fillRect(x + random(), row * 7 + 1 + random() * 2, 2, 3);
        }
      }
      ctx.globalAlpha = 1;
    }
    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = THREE.RepeatWrapping; map.repeat.set(7, 1); map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** Phone flashes in the stand: two sets that blink out of step. */
function Flashes() {
  const sets = useMemo(() => [41, 73].map((start) => {
    const random = seeded(start);
    const positions = new Float32Array(46 * 3);
    for (let i = 0; i < 46; i += 1) {
      const angle = random() * Math.PI * 2;
      const up = 0.8 + random() * 5.4;
      const radius = 23.2 + (up / 7) * 3.6;
      positions[i * 3] = Math.sin(angle) * radius; positions[i * 3 + 1] = up; positions[i * 3 + 2] = Math.cos(angle) * radius;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geometry;
  }), []);
  useEffect(() => () => sets.forEach((g) => g.dispose()), [sets]);
  const a = useRef<THREE.PointsMaterial>(null);
  const b = useRef<THREE.PointsMaterial>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (a.current) a.current.opacity = Math.max(0, Math.sin(t * 7.3)) ** 6;
    if (b.current) b.current.opacity = Math.max(0, Math.sin(t * 5.1 + 1.7)) ** 6;
  });
  return (
    <>
      <points geometry={sets[0]}><pointsMaterial ref={a} color="#ffffff" size={0.5} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} /></points>
      <points geometry={sets[1]}><pointsMaterial ref={b} color="#fff3c4" size={0.42} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} /></points>
    </>
  );
}

function Ground() {
  const turf = usePitchTurf(10, 10);
  const crowd = useCrowdTexture();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial map={turf.map} bumpMap={turf.bumpMap} bumpScale={0.02} roughness={0.95} />
      </mesh>
      {/* The centre circle the kick is taken from. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <ringGeometry args={[2.9, 3.0, 64]} />
        <meshBasicMaterial color="#f4f7ff" transparent opacity={0.75} />
      </mesh>
      {/* The stand: a full bowl of people, with a lit rim for the ball to clear. */}
      <mesh position={[0, 3.5, 0]}>
        <cylinderGeometry args={[27, 23, 7, 64, 1, true]} />
        <meshBasicMaterial map={crowd} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 7, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[27, 0.14, 8, 64]} />
        <meshBasicMaterial color="#fff3c4" />
      </mesh>
      <Flashes />
      {[[-17, -17], [17, -17], [-19, 12], [19, 12]].map(([x, z]) => (
        <group key={`${x}:${z}`} position={[x, 0, z]}>
          <mesh position={[0, 6.5, 0]}>
            <boxGeometry args={[0.28, 13, 0.28]} />
            <meshStandardMaterial color="#6d7890" roughness={0.6} />
          </mesh>
          <mesh position={[0, 13.3, 0]}>
            <boxGeometry args={[2.6, 1.3, 0.3]} />
            <meshBasicMaterial color="#fffbe6" />
          </mesh>
          {/* The floodlight's beam, leaning in over the pitch. */}
          <mesh position={[-x * 0.42, 6.9, -z * 0.42]} rotation={[Math.atan2(-z, 13.5) * 0.92, 0, Math.atan2(x, 13.5) * 0.92]}>
            <coneGeometry args={[5.2, 15.5, 20, 1, true]} />
            <meshBasicMaterial color="#fff1c9" transparent opacity={0.055} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Puffs of cloud between the stadium and the thin air, placed the same on every device. */
function Clouds() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const puffs = useMemo(() => {
    const random = seeded(11);
    const out: Array<{ position: [number, number, number]; scale: [number, number, number] }> = [];
    for (let cloud = 0; cloud < 22; cloud += 1) {
      // Off to the sides and behind the ball's line: it flies past them, never through one.
      const side = cloud % 2 === 0 ? -1 : 1;
      const cx = side * (3.4 + random() * 14);
      const cy = 27 + random() * 20;
      const cz = -7 - random() * 24;
      for (let puff = 0; puff < 4; puff += 1) {
        const size = 1.3 + random() * 1.5;
        out.push({ position: [cx + (puff - 1.5) * 1.35, cy + (random() - 0.5) * 0.7, cz + (random() - 0.5) * 1.2], scale: [size * 1.35, size * 0.62, size] });
      }
    }
    return out;
  }, []);
  useEffect(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    const matrix = new THREE.Matrix4();
    const rotation = new THREE.Quaternion();
    puffs.forEach((puff, i) => instanced.setMatrixAt(i, matrix.compose(new THREE.Vector3(...puff.position), rotation, new THREE.Vector3(...puff.scale))));
    instanced.instanceMatrix.needsUpdate = true;
  }, [puffs]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, puffs.length]} frustumCulled={false}>
      <sphereGeometry args={[1, 14, 10]} />
      <meshStandardMaterial color="#ffffff" emissive="#ffd9c8" emissiveIntensity={0.6} roughness={1} transparent opacity={0.94} />
    </instancedMesh>
  );
}

/** Stars come out as the air runs out. */
function Stars() {
  const material = useRef<THREE.PointsMaterial>(null);
  const geometry = useMemo(() => {
    const random = seeded(29);
    const positions = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i += 1) {
      positions[i * 3] = (random() - 0.5) * 150;
      positions[i * 3 + 1] = 52 + random() * 95;
      positions[i * 3 + 2] = -12 - random() * 70;
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ camera }) => {
    if (material.current) material.current.opacity = THREE.MathUtils.clamp((camera.position.y - 46) / 26, 0, 1);
  });
  return (
    <points geometry={geometry} frustumCulled={false}>
      <pointsMaterial ref={material} color="#ffffff" size={0.34} sizeAttenuation transparent opacity={0} depthWrite={false} />
    </points>
  );
}

/** Things to fly past on the way up: a weather balloon in the thin air, a satellite and the moon in orbit. */
function Landmarks() {
  const satellite = useRef<THREE.Group>(null);
  const plane = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (satellite.current) satellite.current.rotation.y += dt * 0.35;
    if (plane.current) plane.current.position.x = ((clock.elapsedTime * 2.4) % 44) - 22;
  });
  return (
    <group>
      {/* A hot-air balloon just over the stand. */}
      <group position={[-3.4, 19.5, -4]}>
        <mesh scale={[1, 1.18, 1]}>
          <sphereGeometry args={[1.5, 24, 18]} />
          <meshStandardMaterial color="#ff5d4a" emissive="#ff8a3c" emissiveIntensity={0.35} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.2, 0]} scale={[1.01, 0.34, 1.01]}>
          <sphereGeometry args={[1.5, 24, 8]} />
          <meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={0.3} roughness={0.6} />
        </mesh>
        <mesh position={[0, -2.25, 0]}>
          <boxGeometry args={[0.5, 0.4, 0.5]} />
          <meshStandardMaterial color="#7a4a22" />
        </mesh>
      </group>
      {/* An airliner cruising through the cloud tops. */}
      <group ref={plane} position={[0, 39, -9]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.32, 3.2, 6, 12]} />
          <meshStandardMaterial color="#f4f7ff" emissive="#ffffff" emissiveIntensity={0.2} roughness={0.4} />
        </mesh>
        <mesh position={[0.1, 0, 0]}>
          <boxGeometry args={[0.9, 0.06, 4.6]} />
          <meshStandardMaterial color="#dfe6f3" roughness={0.4} />
        </mesh>
        <mesh position={[-1.7, 0.45, 0]}>
          <boxGeometry args={[0.5, 0.9, 0.06]} />
          <meshStandardMaterial color="#ff5d4a" />
        </mesh>
      </group>
      <group position={[2.9, 61, -2.5]}>
        <mesh>
          <sphereGeometry args={[1.1, 24, 18]} />
          <meshStandardMaterial color="#f3f0e8" roughness={0.5} />
        </mesh>
        <mesh position={[0, -1.9, 0]}>
          <boxGeometry args={[0.28, 0.28, 0.28]} />
          <meshStandardMaterial color="#c9ced8" />
        </mesh>
        <mesh position={[0, -1.25, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 1.1, 6]} />
          <meshBasicMaterial color="#d8dce4" />
        </mesh>
      </group>
      <group ref={satellite} position={[-2.7, 94, -1.5]} rotation={[0.3, 0.4, 0.2]}>
        <mesh>
          <boxGeometry args={[0.7, 0.5, 0.5]} />
          <meshStandardMaterial color="#d9c27a" metalness={0.6} roughness={0.35} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 1.05, 0, 0]}>
            <boxGeometry args={[1.3, 0.04, 0.55]} />
            <meshStandardMaterial color="#2c4fa3" metalness={0.4} roughness={0.4} />
          </mesh>
        ))}
      </group>
      <mesh position={[11, 104, -34]}>
        <sphereGeometry args={[4.2, 32, 24]} />
        <meshStandardMaterial color="#d9dbe0" roughness={1} emissive="#8f939c" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

/** Streaks of air that sweep down past the camera while the ball climbs: the only thing that says "fast" in an empty sky. */
function Streaks({ motion }: { motion: RefObject<{ y: number; speed: number }> }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const seeds = useMemo(() => {
    const random = seeded(97);
    return Array.from({ length: 46 }, () => ({ x: (random() - 0.5) * 9, z: -4 + random() * 6.5, offset: random() * STREAK_SPAN, length: 0.7 + random() * 1.6 }));
  }, []);
  const scratch = useMemo(() => ({ matrix: new THREE.Matrix4(), position: new THREE.Vector3(), rotation: new THREE.Quaternion(), scale: new THREE.Vector3() }), []);
  useFrame(({ camera }) => {
    const instanced = mesh.current;
    if (!instanced || !material.current) return;
    const { y, speed } = motion.current;
    const strength = THREE.MathUtils.clamp((speed - 4) / 22, 0, 1);
    material.current.opacity = strength * 0.5;
    instanced.visible = strength > 0.01;
    if (!instanced.visible) return;
    seeds.forEach((streak, index) => {
      // Fixed in the air: as the ball (and the camera) climb, each one falls through the frame and wraps round.
      const wrapped = ((((streak.offset - y * 1.4) % STREAK_SPAN) + STREAK_SPAN) % STREAK_SPAN) - STREAK_SPAN / 2;
      scratch.position.set(Math.abs(streak.x) < 0.7 ? streak.x + 1.4 : streak.x, camera.position.y + wrapped, streak.z);
      scratch.scale.set(1, streak.length * (0.6 + strength * 1.8), 1);
      instanced.setMatrixAt(index, scratch.matrix.compose(scratch.position, scratch.rotation, scratch.scale));
    });
    instanced.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, seeds.length]} frustumCulled={false} visible={false}>
      <boxGeometry args={[0.022, 1, 0.022]} />
      <meshBasicMaterial ref={material} color="#ffffff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
    </instancedMesh>
  );
}
const STREAK_SPAN = 14;

function Stage({ onFigure, kick, skin, onAltitude, onApex, onContact }: {
  /** The avatar's pose for this frame and where to draw it (null: out of frame). */
  onFigure: (pose: FullBodyPose, transform: string | null) => void; kick: SkyShotKick | null; skin: BallSkin;
  onAltitude?: (metres: number, progress: number) => void; onApex?: (key: string) => void; onContact?: (key: string) => void;
}) {
  const ballTexture = useMatchBallTexture();
  const ballGeometry = useMatchBallGeometry(BALL_RADIUS);
  const ball = useRef<THREE.Mesh>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.PointLight>(null);
  const trail = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const timeline = useRef<{ start: number | null }>({ start: null });
  const playing = useRef<{ key: string; height: number; apexSent: boolean; contactSent: boolean } | null>(null);
  const lookAt = useRef(LOOK_HOME.clone().setX(REST_LOOK_X));
  const handlers = useRef({ onAltitude, onApex, onContact });
  useEffect(() => { handlers.current = { onAltitude, onApex, onContact }; });
  const lastMetres = useRef(-1);
  const motion = useRef({ y: 0, speed: 0 });

  const figureShadow = useRef<THREE.Mesh>(null);
  const scratch = useMemo(() => ({ foot: new THREE.Vector3(), side: new THREE.Vector3(), right: new THREE.Vector3() }), []);
  // A cone that hangs below the ball: wide at the ball, a point one unit under it.
  const trailGeometry = useMemo(() => new THREE.ConeGeometry(BALL_RADIUS * 0.7, 1, 14, 1, true).rotateX(Math.PI).translate(0, -0.5, 0), []);
  useEffect(() => () => trailGeometry.dispose(), [trailGeometry]);
  const trailColour = skin.id === "match" ? "#fff3c4" : skin.glow;

  useFrame(({ clock, camera, size }, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const now = clock.elapsedTime;
    // A new kick starts the taker's strike; no kick puts the ball back on its spot.
    if (kick && playing.current?.key !== kick.key) {
      playing.current = { key: kick.key, height: flightOf(kick.tier).y, apexSent: false, contactSent: false };
      timeline.current.start = now;
    } else if (!kick && playing.current) {
      playing.current = null;
      timeline.current.start = null;
    }

    let y = 0;
    let sinceContact = -1;
    const run = playing.current;
    const start = timeline.current.start;
    if (run && start !== null) {
      const t = now - start - KICK_LEAD_S;
      const duration = flightSeconds(run.height);
      if (t > 0) {
        sinceContact = t;
        if (!run.contactSent) { run.contactSent = true; handlers.current.onContact?.(run.key); }
        y = run.height * easeOut(Math.min(1, t / duration));
        // At the top the ball hangs, drifting a little, until the next kick is called.
        if (t >= duration) {
          y += (1 - Math.cos((t - duration) * 1.6)) * Math.min(0.2, run.height * 0.02);
          if (!run.apexSent) {
            run.apexSent = true;
            handlers.current.onApex?.(run.key);
          }
        }
      }
    }
    const speed = dt > 0 ? Math.max(0, (y - motion.current.y) / dt) : 0;
    motion.current.speed = THREE.MathUtils.damp(motion.current.speed, speed, 12, dt);
    motion.current.y = y;
    const ballScale = 1 + Math.min(1.5, y * 0.07);
    if (ball.current) {
      ball.current.position.set(0, BALL_RADIUS + y, 0);
      // Not to scale either: the ball grows as the camera pulls back, so it stays the thing to watch.
      ball.current.scale.setScalar(ballScale);
      if (y > 0.01) { ball.current.rotation.x -= dt * 9; ball.current.rotation.z += dt * 2.2; }
    }
    if (glow.current) glow.current.position.set(0, BALL_RADIUS + y, 0.4);
    if (trail.current) {
      // A tail of light below the ball, as long as it is fast.
      const length = Math.min(4.5, motion.current.speed * 0.12);
      trail.current.visible = length > 0.08;
      trail.current.position.set(0, BALL_RADIUS + y, 0);
      trail.current.scale.set(ballScale, length, ballScale);
      (trail.current.material as THREE.MeshBasicMaterial).opacity = Math.min(0.42, motion.current.speed * 0.02);
    }
    if (ring.current) {
      // The strike sends a ring out across the grass.
      const age = sinceContact;
      ring.current.visible = age >= 0 && age < 0.7;
      if (ring.current.visible) {
        ring.current.scale.setScalar(0.3 + age * 7);
        (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - age / 0.7);
      }
    }
    if (shadow.current) {
      const material = shadow.current.material as THREE.MeshBasicMaterial;
      material.opacity = 0.32 * Math.max(0, 1 - y / 4);
    }
    // The counter stops at the kick's own height: the hang at the top is not more altitude.
    const counted = run ? Math.min(y, run.height) : y;
    const metres = Math.round(metresAt(counted));
    if (metres !== lastMetres.current) { lastMetres.current = metres; handlers.current.onAltitude?.(metres, counted / TOP_Y); }

    // The camera rides a little above the ball and pulls back as the ground falls away; at rest it drifts, so the
    // scene is never a still picture.
    const up = Math.max(0, y - 0.6);
    const resting = up <= 0;
    const sway = resting ? Math.sin(now * 0.35) * 0.55 : 0;
    const shake = sinceContact >= 0 && sinceContact < 0.4 ? (1 - sinceContact / 0.4) * 0.07 : 0;
    const targetY = CAMERA_HOME.y + up;
    const targetZ = CAMERA_HOME.z + Math.min(3.6, up * 0.16);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, CAMERA_HOME.x + sway, resting ? 1.4 : 4, dt) + Math.sin(now * 91) * shake;
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, up > 0 ? 9 : 3.2, dt) + Math.cos(now * 77) * shake;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 4, dt);
    // While the ball is still climbing fast the camera looks ahead of it, at what is coming.
    const ahead = Math.min(1.6, motion.current.speed * 0.05);
    // Once it hangs at the top, the view drops a little: the ball sits above the middle, clear of the result panel.
    const hang = sinceContact >= 0 ? (1 - Math.min(1, motion.current.speed / 6)) * 0.85 : 0;
    lookAt.current.y = THREE.MathUtils.damp(lookAt.current.y, LOOK_HOME.y + Math.max(0, y - 0.1) + ahead - hang, up > 0 ? 10 : 3.6, dt);
    lookAt.current.x = THREE.MathUtils.damp(lookAt.current.x, resting ? REST_LOOK_X : 0, 5, dt);
    camera.lookAt(lookAt.current);
    camera.updateMatrixWorld();

    // The avatar: its pose for this moment, then pinned to its spot on the grass as the camera sees it.
    const sinceStart = run && start !== null ? now - start : -1;
    const strikeClock = sinceStart * (STRIKE_CONTACT / KICK_LEAD_S);
    const celebrates = run !== null && run.apexSent && run.height >= CELEBRATE_FROM_Y;
    let jump = 0;
    let pose = idlePose(now);
    if (sinceStart >= 0 && strikeClock < STRIKE_END) pose = strikePose(strikeClock);
    else if (celebrates) {
      pose = celebratePose(now);
      const beat = (now % 0.85) / 0.85;
      if (beat >= 0.25 && beat < 0.8) jump = Math.sin(((beat - 0.25) / 0.55) * Math.PI) * 0.32;
    }
    const foot = scratch.foot.set(FIGURE_X, jump, 0).project(camera);
    const fx = ((foot.x + 1) / 2) * size.width;
    const fy = ((1 - foot.y) / 2) * size.height;
    scratch.right.setFromMatrixColumn(camera.matrixWorld, 0);
    const side = scratch.side.set(FIGURE_X, jump, 0).add(scratch.right).project(camera);
    const pxPerUnit = Math.hypot(((side.x - foot.x) / 2) * size.width, ((side.y - foot.y) / 2) * size.height);
    const scale = (FIGURE_H * pxPerUnit) / FIGURE_H_PX;
    // Out of frame once the camera has left with the ball: nothing to draw.
    const gone = foot.z > 1 || fy - FIGURE_H_PX * scale > size.height;
    onFigure(pose, gone ? null : `translate3d(${(fx - (FIGURE_W_PX / 2) * scale).toFixed(1)}px, ${(fy - FIGURE_H_PX * FULL_GROUND * scale).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`);
    if (figureShadow.current) figureShadow.current.scale.setScalar(1 - jump);
  });

  return (
    <>
      <Sky />
      <hemisphereLight args={["#cfdcff", "#27543a", 1.0]} />
      {/* The low sun from one side, the floodlights' cool fill from the other. */}
      <directionalLight position={[7, 9, 8]} intensity={2.3} color="#ffd9b0" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-normalBias={0.025} />
      <directionalLight position={[-8, 12, -4]} intensity={0.9} color="#bcd4ff" />
      <Ground />
      <Clouds />
      <Stars />
      <Landmarks />
      <Streaks motion={motion} />
      {/* The avatar's shadow on the grass (the avatar itself is drawn over the canvas). */}
      <mesh ref={figureShadow} rotation={[-Math.PI / 2, 0, 0]} position={[FIGURE_X, 0.011, 0]}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#020906" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh ref={ball} geometry={ballGeometry} position={[0, BALL_RADIUS, 0]} castShadow>
        <meshStandardMaterial map={ballTexture} color={skin.tint} emissive={skin.glow} emissiveIntensity={skin.id === "match" ? 0.12 : 0.4} roughness={0.48} metalness={skin.id === "gold" ? 0.45 : 0.03} />
      </mesh>
      <mesh ref={trail} visible={false}>
        <primitive object={trailGeometry} attach="geometry" />
        <meshBasicMaterial color={trailColour} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      {skin.id !== "match" && <pointLight ref={glow} color={skin.glow} intensity={2.4} distance={5} />}
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} visible={false}>
        <ringGeometry args={[0.82, 1, 48]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.17, 16]} />
        <meshBasicMaterial color="#020906" transparent opacity={0.32} depthWrite={false} />
      </mesh>
    </>
  );
}

/**
 * A model or texture that fails to load (or WebGL that cannot start) must cost the picture only: the prompt, the
 * answer box and the result card stay usable while the server's kick clock runs. The play screen shows the result on
 * its own timer when the scene never reports the ball's height.
 */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <div className="size-full bg-gradient-to-b from-[#0b1b52] via-[#2a62c4] to-[#4f9eea]" data-sky-shot-scene-failed />;
    return this.props.children;
  }
}

/**
 * The scene alone, sized by its parent. `kick` plays once per key; clearing it puts the ball back for the next one.
 * `onAltitude` is called from the render loop (write it to the DOM, not to React state).
 */
export function SkyShotScene({ customization, seed, kick, skin, onAltitude, onApex, onContact, className }: {
  customization: AvatarCustomization | null;
  /** Picks the look of a player without a saved avatar. */
  seed: number;
  kick: SkyShotKick | null;
  skin: BallSkin;
  /** `progress`: 0 at the grass, 1 at the height of the highest kick. */
  onAltitude?: (metres: number, progress: number) => void;
  onApex?: (key: string) => void;
  /** The boot meets the ball. */
  onContact?: (key: string) => void;
  className?: string;
}) {
  const figure = useRef<{ root: HTMLDivElement | null; body: FullBodyEls | null }>({ root: null, body: null });
  const keepRoot = useCallback((el: HTMLDivElement | null) => { figure.current.root = el; }, []);
  const keepBody = useCallback((els: FullBodyEls) => { figure.current.body = els; }, []);
  const onFigure = useCallback((pose: FullBodyPose, transform: string | null) => {
    const { root, body } = figure.current;
    if (body) applyFullBodyPose(body, pose);
    if (!root) return;
    root.style.opacity = transform ? "1" : "0";
    if (transform) root.style.transform = transform;
  }, []);
  return (
    <div className={cn("overflow-hidden", className)}>
      <SceneBoundary>
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 1.5]}
        camera={{ position: CAMERA_HOME.toArray(), fov: 42, near: 0.1, far: 520 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        onCreated={({ camera }) => camera.lookAt(REST_LOOK_X, LOOK_HOME.y, 0)}
      >
        <Suspense fallback={null}>
          <Stage onFigure={onFigure} kick={kick} skin={skin} onAltitude={onAltitude} onApex={onApex} onContact={onContact} />
        </Suspense>
      </Canvas>
      </SceneBoundary>
      {/* The player's own avatar, as the app draws it everywhere (their skin, hair, shirt and everything they wear),
          standing over the ball: placed and posed every frame by the scene. */}
      <div ref={keepRoot} className="pointer-events-none absolute left-0 top-0 origin-top-left opacity-0 will-change-transform" style={{ width: FIGURE_W_PX }} data-sky-shot-avatar>
        <AvatarFullBody customization={customization ?? FALLBACK_AVATAR} seed={seed % 6} onEls={keepBody} style={{ width: "100%" }} />
      </div>
    </div>
  );
}
