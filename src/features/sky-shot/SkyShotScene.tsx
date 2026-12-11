"use client";

/**
 * Sky Shot's 3D scene: the player's own avatar strikes the ball straight up and the camera rides with it, past the
 * stand, through the clouds and out to orbit. The climb is one journey: after each kick the avatar flies up to the ball
 * on a jetpack and takes the next one from there, picking up one more thing at every mark on the way: goggles, a scarf,
 * a hot-air balloon, wings, a space helmet, a flying saucer to stand on, boosters under it, a rocket to ride, and at the very top, by the Moon, a spaceship of its own. How far each kick goes is decided before it (the answer's points); the scene only plays it.
 */

import { Component, Suspense, useCallback, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useMatchBallGeometry, useMatchBallTexture, usePitchTurf } from "@/features/mini-games/components/footballVisuals";
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { celebratePose, FULL_GROUND, FULL_H, FULL_W, idlePose, STAND, strikePose, type FullBodyPose } from "@/features/zone-match/zoneMatch.fullBody";
import type { AvatarCustomization } from "@/types/game";
import { cn } from "@/lib/utils";
import { heightOfScore, metresAt, gearLevelAt, MISS_HOP_Y, TOP_Y, type BallSkin } from "./skyShot.logic";

const BALL_RADIUS = 0.13;
/** Kicks that climb at least this far (scene units) get a celebration. */
const CELEBRATE_FROM_CLIMB = 11;
/** The gear level that hangs the avatar under a hot-air balloon, and how far the camera steps back for it. */
const BALLOON_LEVEL = 2;
const BALLOON_BACK = 3.2;
/** From this gear level the avatar stands on a flying saucer (it no longer hangs under the jetpack). */
const SAUCER_LEVEL = 5;
/** The saucer gets rocket boosters; one level on, the avatar rides a rocket instead. */
const BOOSTER_LEVEL = 6;
const ROCKET_LEVEL = 7;
/** At the very top the avatar flies a spaceship: everything else it wore is inside. */
const SHIP_LEVEL = 8;
/** A miss: the ball hops and is back at the boot after this long. */
const MISS_HOP_S = 0.9;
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
/** How far above the avatar's soles the pilot holds the ball (world units; SHIP_BALL in the ship's art). */
const HELD_BALL_Y = ((FULL_GROUND * FULL_H - 66) / FULL_H) * FIGURE_H;
const FIGURE_H_PX = FIGURE_W_PX * (FULL_H / FULL_W);
const CAMERA_HOME = new THREE.Vector3(0.9, 1.25, 5.7);
const FOV = 42;
/** World units the view spans top to bottom, per unit of distance. */
const VIEW_SPAN = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
/** The share of the screen's top the HUD keeps (the pips and the altitude counter). */
const HUD_TOP = 0.16;
/** The height the avatar needs to celebrate in (world units): itself and its jump. */
const FIGURE_ROOM = 2.6;
/** Below the player's waist: in a tall phone frame he stands in the upper middle, clear of the answer bar. */
const LOOK_HOME = new THREE.Vector3(0, 0.86, 0);
/** At rest the camera looks a little to the player's side, so he stands right of the lobby's title. */
const REST_LOOK_X = -0.42;
/** In play the ball is the middle of the picture: the camera stands this far back and looks straight at it. */
const PLAY_Z = 7.6;
const PLAY_LOOK_Y = BALL_RADIUS;

/** The sky by camera height (scene units), as [height, horizon, zenith]: a floodlit dusk at the grass, black above the air. */
const SKY_STOPS: ReadonlyArray<readonly [number, string, string]> = [
  [0, "#ff8f5a", "#2a2f9c"], [16, "#ffa877", "#2c3aa8"], [34, "#9fc4ff", "#2148b8"], [56, "#3f63d8", "#0a1144"], [76, "#18266e", "#02030b"], [96, "#0a0f3a", "#000004"], [115, "#0b0a2e", "#000002"], [TOP_Y, "#120a30", "#000000"],
];

/** A visitor without an avatar of their own yet. */
const FALLBACK_AVATAR: AvatarCustomization = { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" };

export interface SkyShotKick {
  /** Changes with every kick: the same key never plays twice. */
  key: string;
  /** What the kick adds to the run's score: the ball climbs that much further. 0 for a kick that found nobody. */
  points: number;
}

/** What the avatar wears and how hard its jetpack burns, for this frame. */
export interface FigureGear { /** How many gear levels the avatar has reached (skyShot.logic GEAR_LEVELS). */ level: number; /** 0 on the grass, 1 in the air. */ air: number; /** 0 hovering, 1 climbing flat out. */ thrust: number; now: number }

/** Hanging under a jetpack: knees soft, legs swaying a little out of step. */
function hoverPose(now: number): FullBodyPose {
  const s = Math.sin(now * 2.1);
  return {
    ...STAND,
    hipL: STAND.hipL + 14 + 5 * s, kneeL: STAND.kneeL + 34 + 8 * s, ankleL: STAND.ankleL - 16,
    hipR: STAND.hipR + 6 - 5 * s, kneeR: STAND.kneeR + 20 - 8 * s, ankleR: STAND.ankleR - 16,
    lean: 1.5 * s,
  };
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

const STAR_COUNT = 1_000;
/** Stars come out as the air runs out. */
function Stars() {
  const material = useRef<THREE.PointsMaterial>(null);
  const geometry = useMemo(() => {
    const random = seeded(29);
    const positions = new Float32Array(STAR_COUNT * 3);
    for (let i = 0; i < STAR_COUNT; i += 1) {
      positions[i * 3] = (random() - 0.5) * 150;
      positions[i * 3 + 1] = 52 + random() * (TOP_Y - 52 + 50);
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

/** Things to fly past on the way up: a weather balloon in the thin air, a satellite in orbit, rocks in deep space, the Moon at the top. */
function Landmarks() {
  const satellite = useRef<THREE.Group>(null);
  const plane = useRef<THREE.Group>(null);
  const rocks = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (satellite.current) satellite.current.rotation.y += dt * 0.35;
    if (rocks.current) for (const rock of rocks.current.children) { rock.rotation.x += dt * 0.25; rock.rotation.y += dt * 0.18; }
    if (plane.current) plane.current.position.x = ((clock.elapsedTime * 2.4) % 44) - 22;
  });
  return (
    <group>
      {/* A hot-air balloon just over the stand. */}
      <group position={[-4.6, 13.5, -6]}>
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
      <group position={[3.7, 62, -3]}>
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
      <group ref={satellite} position={[-3.7, 92, -2]} rotation={[0.3, 0.4, 0.2]}>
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
      {/* Rocks tumbling through deep space, off to the sides of the ball's line. */}
      <group ref={rocks}>
        {ROCKS.map(([x, y, z, size]) => (
          <mesh key={`${x}:${y}`} position={[x, y, z]} rotation={[x, y, z]}>
            <dodecahedronGeometry args={[size, 0]} />
            <meshStandardMaterial color="#8d8478" roughness={1} emissive="#4a443c" emissiveIntensity={0.5} flatShading />
          </mesh>
        ))}
      </group>
      {/* The Moon: where a perfect run ends. */}
      <group position={[5.5, TOP_Y + 5, -30]}>
        <mesh>
          <sphereGeometry args={[6.5, 40, 28]} />
          <meshStandardMaterial color="#d9dbe0" roughness={1} emissive="#8f939c" emissiveIntensity={0.3} />
        </mesh>
        {MOON_CRATERS.map(([x, y, size]) => (
          <mesh key={`${x}:${y}`} position={[x, y, Math.sqrt(Math.max(0, 6.5 ** 2 - x * x - y * y)) + 0.02]} rotation={[-Math.asin(y / 6.5), Math.asin(x / 6.5), 0]}>
            <circleGeometry args={[size, 20]} />
            <meshBasicMaterial color="#a9acb5" transparent opacity={0.7} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Deep-space rocks as [x, y, z, size]. */
const ROCKS: ReadonlyArray<readonly [number, number, number, number]> = [[-4.4, 106, -5, 0.5], [3.9, 110, -7, 0.8], [-6.2, 114, -10, 1.1], [5.4, 118, -4, 0.45], [-3.6, 121, -8, 0.7], [7.2, 124, -12, 1.3]];
/** Craters on the Moon's near side as [x, y, radius] on its disc. */
const MOON_CRATERS: ReadonlyArray<readonly [number, number, number]> = [[-2.6, 1.8, 1.2], [1.4, 3.2, 0.7], [2.4, -1.2, 1.5], [-1.2, -2.8, 0.9], [-4.2, -1.0, 0.6], [0.2, 0.4, 0.5]];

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

function Stage({ onFigure, rest, kick, cover, intro, skin, onAltitude, onApex, onContact }: {
  /** The avatar's pose for this frame, where to draw it (null: out of frame) and what it wears. */
  onFigure: (pose: FullBodyPose, transform: string | null, gear: FigureGear) => void; rest: number; kick: SkyShotKick | null; cover: number; intro: boolean; skin: BallSkin;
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
  const playing = useRef<{ key: string; from: number; to: number; miss: boolean; apexSent: boolean; contactSent: boolean } | null>(null);
  /** Where the ball and the avatar are (scene height), carried from frame to frame. */
  const heights = useRef({ ball: 0, figure: 0 });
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
    // A new kick starts the taker's strike from wherever the run has climbed to; no kick leaves the ball waiting there.
    const restY = heightOfScore(rest);
    if (kick && playing.current?.key !== kick.key) {
      playing.current = { key: kick.key, from: restY, to: heightOfScore(rest + kick.points), miss: kick.points <= 0, apexSent: false, contactSent: false };
      timeline.current.start = now;
    } else if (!kick && playing.current) {
      playing.current = null;
      timeline.current.start = null;
    }

    let y: number;
    let sinceContact = -1;
    const run = playing.current;
    const start = timeline.current.start;
    if (run && start !== null) {
      const t = now - start - KICK_LEAD_S;
      const climb = run.to - run.from;
      const duration = run.miss ? MISS_HOP_S : flightSeconds(climb);
      y = run.from;
      if (t > 0) {
        sinceContact = t;
        if (!run.contactSent) { run.contactSent = true; handlers.current.onContact?.(run.key); }
        if (run.miss) y += MISS_HOP_Y * Math.sin(Math.PI * Math.min(1, t / duration));
        else {
          y += climb * easeOut(Math.min(1, t / duration));
          // At the top the ball hangs, drifting a little, until the next kick is called.
          if (t >= duration) y += (1 - Math.cos((t - duration) * 1.6)) * Math.min(0.2, climb * 0.02);
        }
        if (t >= duration && !run.apexSent) {
          run.apexSent = true;
          handlers.current.onApex?.(run.key);
        }
      }
    } else {
      // Between kicks the ball waits where the run has got to (a run picked up again floats up to its height).
      y = Math.abs(heights.current.ball - restY) < 0.002 ? restY : THREE.MathUtils.damp(heights.current.ball, restY, 5, dt);
    }
    heights.current.ball = y;

    // The avatar takes the kick where it stands, then flies up after the ball and waits beside it.
    const sinceStart = run && start !== null ? now - start : -1;
    const strikeClock = sinceStart * (STRIKE_CONTACT / KICK_LEAD_S);
    const striking = sinceStart >= 0 && strikeClock < STRIKE_END;
    const before = heights.current.figure;
    let figureY = before;
    if (run && (striking || run.miss)) figureY = THREE.MathUtils.damp(before, run.from, 6, dt);
    else figureY = Math.abs(before - y) < 0.002 ? y : THREE.MathUtils.damp(before, y, run ? 2.4 : 4, dt);
    if (figureY < 0.004) figureY = 0;
    heights.current.figure = figureY;
    const air = THREE.MathUtils.clamp(figureY / 0.5, 0, 1);
    const thrust = dt > 0 ? THREE.MathUtils.clamp((figureY - before) / dt / 9, 0, 1) : 0;
    // How far the ball is above the avatar: the camera pulls back for that, not for the altitude itself.
    const lift = Math.max(0, y - figureY);
    // In the spaceship the ball is up in the pilot's hand: that is where the picture's centre goes.
    const held = gearLevelAt(figureY) >= SHIP_LEVEL && lift < 0.5;
    const speed = dt > 0 ? Math.max(0, (y - motion.current.y) / dt) : 0;
    motion.current.speed = THREE.MathUtils.damp(motion.current.speed, speed, 12, dt);
    motion.current.y = y;
    const ballScale = 1 + Math.min(1.5, lift * 0.07);
    if (ball.current) {
      // In the spaceship the pilot holds the ball up (it is drawn with the ship, over the canvas).
      ball.current.visible = !held;
      ball.current.position.set(0, BALL_RADIUS + y, 0);
      // Not to scale either: the ball grows as the camera pulls back, so it stays the thing to watch.
      ball.current.scale.setScalar(ballScale);
      if (lift > 0.01) { ball.current.rotation.x -= dt * 9; ball.current.rotation.z += dt * 2.2; }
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
      if (ring.current.visible && run) {
        ring.current.position.y = run.from + 0.02;
        ring.current.scale.setScalar(0.3 + age * 7);
        (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - age / 0.7);
      }
    }
    if (shadow.current) {
      const material = shadow.current.material as THREE.MeshBasicMaterial;
      material.opacity = 0.32 * Math.max(0, 1 - y / 4);
    }
    // The counter stops at the kick's own height: the hang at the top is not more altitude.
    const counted = run ? Math.min(y, Math.max(run.from, run.to)) : y;
    const metres = Math.round(metresAt(counted));
    if (metres !== lastMetres.current) { lastMetres.current = metres; handlers.current.onAltitude?.(metres, counted / TOP_Y); }

    // The camera rides a little above the ball and pulls back as the ground falls away; at rest it drifts, so the
    // scene is never a still picture.
    const up = Math.max(0, lift - 0.6);
    const resting = up <= 0;
    const sway = resting ? Math.sin(now * 0.35) * 0.55 : 0;
    const shake = sinceContact >= 0 && sinceContact < 0.4 ? (1 - sinceContact / 0.4) * 0.07 : 0;
    // The lobby poses the avatar beside the title; from the first prompt on the ball is the centre of the picture.
    // Under the hot-air balloon the camera stands further back: the whole balloon fits over the avatar's head.
    const homeZ = intro ? CAMERA_HOME.z : PLAY_Z + (gearLevelAt(figureY) === BALLOON_LEVEL ? BALLOON_BACK : 0);
    const lookBase = intro ? LOOK_HOME.y : PLAY_LOOK_Y + (held ? HELD_BALL_Y : 0);
    const targetY = CAMERA_HOME.y + figureY + up;
    // Once the ball hangs at its height a panel rises over the bottom of the screen (`cover` of it): the camera steps
    // back and looks lower, so the avatar arrives and celebrates in the band that is left above the panel.
    const settle = sinceContact >= 0 ? 1 - Math.min(1, motion.current.speed / 6) : 0;
    const band = Math.max(0.2, 1 - cover - HUD_TOP);
    const settleZ = Math.max(homeZ, FIGURE_ROOM / (band * VIEW_SPAN));
    const flightZ = homeZ + Math.min(3.6, up * 0.16);
    const targetZ = flightZ + (Math.max(flightZ, settleZ) - flightZ) * settle;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, CAMERA_HOME.x + sway, resting ? 1.4 : 4, dt) + Math.sin(now * 91) * shake;
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, up > 0 ? 9 : 3.2, dt) + Math.cos(now * 77) * shake;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 4, dt);
    const hang = settle * (lookBase - FIGURE_ROOM / 2 + (0.5 - HUD_TOP - band / 2) * settleZ * VIEW_SPAN);
    lookAt.current.y = THREE.MathUtils.damp(lookAt.current.y, lookBase + figureY + (intro ? Math.max(0, lift - 0.1) : lift) - hang, up > 0 ? 10 : 3.6, dt);
    lookAt.current.x = THREE.MathUtils.damp(lookAt.current.x, resting && intro ? REST_LOOK_X : 0, 5, dt);
    camera.lookAt(lookAt.current);
    camera.updateMatrixWorld();

    // The avatar: its pose for this moment, then pinned to its spot beside the ball as the camera sees it.
    const celebrates = run !== null && run.apexSent && run.to - run.from >= CELEBRATE_FROM_CLIMB;
    let jump = 0;
    let pose: FullBodyPose;
    if (striking) pose = strikePose(strikeClock);
    else if (celebrates) {
      pose = celebratePose(now);
      const beat = (now % 0.85) / 0.85;
      if (beat >= 0.25 && beat < 0.8) jump = Math.sin(((beat - 0.25) / 0.55) * Math.PI) * 0.32;
    } else pose = air > 0.5 && gearLevelAt(figureY) < SAUCER_LEVEL ? hoverPose(now) : idlePose(now);
    // Under a jetpack nobody stands still.
    jump += figureY + air * Math.sin(now * 2.3) * 0.045;
    const foot = scratch.foot.set(FIGURE_X, jump, 0).project(camera);
    const fx = ((foot.x + 1) / 2) * size.width;
    const fy = ((1 - foot.y) / 2) * size.height;
    scratch.right.setFromMatrixColumn(camera.matrixWorld, 0);
    const side = scratch.side.set(FIGURE_X, jump, 0).add(scratch.right).project(camera);
    const pxPerUnit = Math.hypot(((side.x - foot.x) / 2) * size.width, ((side.y - foot.y) / 2) * size.height);
    const scale = (FIGURE_H * pxPerUnit) / FIGURE_H_PX;
    // Out of frame once the camera has left with the ball: nothing to draw.
    const gone = foot.z > 1 || fy - FIGURE_H_PX * scale > size.height;
    onFigure(pose, gone ? null : `translate3d(${(fx - (FIGURE_W_PX / 2) * scale).toFixed(1)}px, ${(fy - FIGURE_H_PX * FULL_GROUND * scale).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`, { level: gearLevelAt(figureY), air, thrust, now });
    if (figureShadow.current) {
      figureShadow.current.scale.setScalar(Math.max(0.2, 1 - jump * 0.5));
      (figureShadow.current.material as THREE.MeshBasicMaterial).opacity = 0.3 * Math.max(0, 1 - figureY / 3);
    }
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
    if (this.state.failed) return <div className="size-full" style={{ background: "linear-gradient(to bottom, #0b1b52, #2a62c4, #4f9eea)" }} data-sky-shot-scene-failed />;
    return this.props.children;
  }
}

/* ── what the avatar wears on the way up (drawn in the upper body's own art units, so it moves with the body) ── */

const GEAR_BOX = "pointer-events-none absolute inset-x-0 top-0 overflow-visible";
/** Gear drawn in the whole figure's units (under or over all of it). */
const ROOT_GEAR_BOX = "pointer-events-none absolute inset-0 size-full overflow-visible";
const GEAR_FADE = { transition: "opacity 0.35s ease" } as const;

/** Behind the body: a hot-air balloon overhead, swept wings, then the jetpack's two tanks at the shoulders and what comes out of them. */
function BackGearArt() {
  return (
    <>
      <svg viewBox="0 0 496 543" className={GEAR_BOX} style={{ ...GEAR_FADE, opacity: 0 }} data-gear="balloon" aria-hidden>
        {/* A hot-air balloon, roped to the shoulders: the avatar hangs under it, legs free for the kick. */}
        <g data-gear-balloon style={{ transformOrigin: "248px 270px" }}>
          <path d="M150 272 L176 -96 M346 272 L320 -96 M214 -60 L196 -96 M282 -60 L300 -96" fill="none" stroke="#6b3f1d" strokeWidth="6" strokeLinecap="round" />
          <path d="M248 -396 C96 -396 76 -250 110 -190 C136 -144 176 -120 190 -92 L306 -92 C320 -120 360 -144 386 -190 C420 -250 400 -396 248 -396 Z" fill="#ff5d4a" />
          <path d="M248 -396 C176 -396 162 -250 180 -190 C194 -144 214 -120 220 -92 L276 -92 C282 -120 302 -144 316 -190 C334 -250 320 -396 248 -396 Z" fill="#ffd24a" />
          <path d="M248 -396 C226 -396 222 -250 228 -190 C232 -144 238 -120 240 -92 L256 -92 C258 -120 264 -144 268 -190 C274 -250 270 -396 248 -396 Z" fill="#ff5d4a" />
          <path d="M132 -300 Q150 -366 206 -384" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="12" strokeLinecap="round" />
          <rect x="186" y="-98" width="124" height="18" rx="9" fill="#6b3f1d" />
          <rect x="226" y="-66" width="44" height="26" rx="6" fill="#4a5063" />
          <path d="M234 -66 Q232 -96 248 -116 Q264 -96 262 -66 Z" data-gear-burner fill="#ffb02e" style={{ transformOrigin: "248px -66px" }} />
        </g>
      </svg>
      <svg viewBox="0 0 496 543" className={GEAR_BOX} style={{ ...GEAR_FADE, opacity: 0 }} data-gear="wings" aria-hidden>
        {[1, -1].map((side) => (
          <g key={side} transform={side === 1 ? undefined : "translate(496 0) scale(-1 1)"}>
            <g data-gear-wing style={{ transformOrigin: "190px 320px" }}>
              <path d="M200 262 L-150 196 Q-196 206 -176 248 L-60 330 L200 378 Z" fill="#f4f7ff" />
              <path d="M200 330 L-60 300 L-60 330 L200 378 Z" fill="#c9d2e3" />
              <path d="M-150 196 Q-196 206 -176 248 L-124 284 L-96 206 Z" fill="#ff5d4a" />
              <path d="M-40 218 L-14 223 L-22 316 L-52 304 Z" fill="#ff5d4a" />
            </g>
          </g>
        ))}
      </svg>
      <svg viewBox="0 0 496 543" className={GEAR_BOX} style={{ ...GEAR_FADE, opacity: 0 }} data-gear="pack" aria-hidden>
        {[92, 404].map((x) => (
          <g key={x}>
            <g data-gear-flame style={{ transformOrigin: `${x}px 470px` }}>
              <path d={`M${x - 30} 468 Q${x - 34} 560 ${x} 640 Q${x + 34} 560 ${x + 30} 468 Z`} data-gear-flame-outer fill="#ff7a1a" />
              <path d={`M${x - 15} 468 Q${x - 17} 530 ${x} 580 Q${x + 17} 530 ${x + 15} 468 Z`} fill="#fff3b0" />
            </g>
            <path d={`M${x - 26} 440 L${x + 26} 440 L${x + 34} 476 L${x - 34} 476 Z`} fill="#4a5063" />
            <rect x={x - 40} y={196} width={80} height={250} rx={38} fill="#d9dee8" />
            <rect x={x - 40} y={196} width={30} height={250} rx={15} fill="#b4bccb" />
            <rect x={x - 40} y={292} width={80} height={26} fill="#ff5d4a" />
            <rect x={x - 12} y={174} width={24} height={30} rx={8} fill="#8a92a6" />
          </g>
        ))}
        <rect x={120} y={262} width={256} height={34} rx={12} fill="#4a5063" />
      </svg>
    </>
  );
}

/** Over the body: a pilot's goggles, then a scarf, then a glass helmet in their place. */
function HeadGearArt() {
  return (
    <>
      <svg viewBox="0 0 496 543" className={GEAR_BOX} style={{ ...GEAR_FADE, opacity: 0 }} data-gear="scarf" aria-hidden>
        {/* The scarf, its tail in the wind. */}
        <g data-gear-scarf style={{ transformOrigin: "196px 244px" }}>
          <path d="M200 228 Q110 210 20 262 Q70 262 96 296 Q140 254 204 266 Z" fill="#ff5d4a" />
          <path d="M132 226 Q104 232 84 246 L104 272 Q124 256 146 250 Z" fill="#f4f7ff" />
        </g>
        <path d="M190 226 Q236 262 290 228 L292 256 Q236 294 188 256 Z" fill="#ff5d4a" />
      </svg>
      <svg viewBox="0 0 496 543" className={GEAR_BOX} style={{ ...GEAR_FADE, opacity: 0 }} data-gear="goggles" aria-hidden>
        {/* A leather strap round the head, two brass-rimmed lenses over the eyes. */}
        <path d="M128 118 Q236 62 350 84 L352 110 Q238 90 132 146 Z" fill="#6b3f1d" />
        <ellipse cx="236" cy="104" rx="44" ry="38" fill="#d9a441" />
        <ellipse cx="318" cy="96" rx="34" ry="34" fill="#d9a441" />
        <rect x="270" y="90" width="22" height="16" rx="6" fill="#b9852b" />
        <ellipse cx="236" cy="104" rx="33" ry="28" fill="#2f6fb5" />
        <ellipse cx="318" cy="96" rx="24" ry="25" fill="#2f6fb5" />
        <path d="M214 96 Q224 82 242 82" fill="none" stroke="#bfe6ff" strokeWidth="7" strokeLinecap="round" />
        <path d="M304 88 Q310 78 322 77" fill="none" stroke="#bfe6ff" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <svg viewBox="0 0 496 543" className={GEAR_BOX} style={{ ...GEAR_FADE, opacity: 0 }} data-gear="helmet" aria-hidden>
        <circle cx="240" cy="112" r="158" data-gear-glass fill="rgba(170,215,255,0.2)" stroke="#f4f7ff" strokeWidth="9" />
        <path d="M118 70 Q150 -4 232 -22" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="13" strokeLinecap="round" />
        <path d="M104 112 Q106 98 112 86" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="11" strokeLinecap="round" />
        {/* The collar the glass sits in. */}
        <ellipse cx="240" cy="258" rx="118" ry="30" fill="#c9ced8" />
        <ellipse cx="240" cy="252" rx="118" ry="26" data-gear-collar fill="#f4f7ff" />
        <rect x="216" y="240" width="48" height="22" rx="8" fill="#ff5d4a" />
      </svg>
    </>
  );
}

const SAUCER_LIGHTS = [70, 132, 194, 248, 302, 364, 426];
/** Under the boots, in the whole figure's units: a flying saucer to stand on. */
function SaucerArt() {
  return (
    <svg viewBox={`0 0 ${FULL_W} ${FULL_H}`} className={ROOT_GEAR_BOX} style={{ ...GEAR_FADE, opacity: 0 }} data-gear="saucer" aria-hidden>
      <path d="M150 880 L346 880 L420 1040 L76 1040 Z" data-gear-beam fill="#9dffe0" opacity="0.32" />
      <ellipse cx="248" cy="868" rx="120" ry="30" fill="#4a5063" />
      <ellipse cx="248" cy="846" rx="250" ry="44" fill="#8a92a6" />
      <ellipse cx="248" cy="836" rx="250" ry="40" fill="#d9dee8" />
      <ellipse cx="248" cy="828" rx="170" ry="22" fill="#f4f7ff" />
      {SAUCER_LIGHTS.map((x, i) => <circle key={x} cx={x} cy={850 + Math.sin((i / 6) * Math.PI) * 14} r="11" data-gear-light fill="#ffd24a" />)}
    </svg>
  );
}

const BOOSTERS = [24, 472];
/** Under the saucer's rim, in the whole figure's units: a rocket booster each side, burning blue. */
function BoostersArt() {
  return (
    <svg viewBox={`0 0 ${FULL_W} ${FULL_H}`} className={ROOT_GEAR_BOX} style={{ ...GEAR_FADE, opacity: 0 }} data-gear="boosters" aria-hidden>
      {BOOSTERS.map((x) => (
        <g key={x}>
          <g data-gear-flame style={{ transformOrigin: `${x}px 1010px` }}>
            <path d={`M${x - 34} 1008 Q${x - 38} 1130 ${x} 1230 Q${x + 38} 1130 ${x + 34} 1008 Z`} fill="#4fc3ff" />
            <path d={`M${x - 16} 1008 Q${x - 18} 1080 ${x} 1150 Q${x + 18} 1080 ${x + 16} 1008 Z`} fill="#eafcff" />
          </g>
          <path d={`M${x - 30} 980 L${x + 30} 980 L${x + 40} 1016 L${x - 40} 1016 Z`} fill="#4a5063" />
          <path d={`M${x - 44} 880 Q${x - 44} 836 ${x} 836 Q${x + 44} 836 ${x + 44} 880 L${x + 44} 984 L${x - 44} 984 Z`} fill="#f4f7ff" />
          <path d={`M${x - 44} 880 Q${x - 44} 836 ${x - 14} 838 L${x - 14} 984 L${x - 44} 984 Z`} fill="#c9d2e3" />
          <rect x={x - 44} y={920} width={88} height={24} fill="#ff5d4a" />
        </g>
      ))}
    </svg>
  );
}

/** Under the boots, in the whole figure's units: a rocket to ride, standing on its nose. */
function RocketArt() {
  return (
    <svg viewBox={`0 0 ${FULL_W} ${FULL_H}`} className={ROOT_GEAR_BOX} style={{ ...GEAR_FADE, opacity: 0 }} data-gear="rocket" aria-hidden>
      <g data-gear-flame style={{ transformOrigin: "248px 1500px" }}>
        <path d="M168 1496 Q150 1700 248 1900 Q346 1700 328 1496 Z" fill="#4fc3ff" />
        <path d="M206 1496 Q198 1630 248 1760 Q298 1630 290 1496 Z" fill="#eafcff" />
      </g>
      {/* Fins. */}
      <path d="M116 1250 L-40 1440 L-40 1520 L120 1460 Z" fill="#ff5d4a" />
      <path d="M380 1250 L536 1440 L536 1520 L376 1460 Z" fill="#ff5d4a" />
      <path d="M176 1470 L320 1470 L340 1512 L156 1512 Z" fill="#4a5063" />
      {/* The body, from the nose under the boots down to the engine. */}
      <path d="M248 824 C150 850 108 960 108 1060 L108 1440 Q108 1476 144 1476 L352 1476 Q388 1476 388 1440 L388 1060 C388 960 346 850 248 824 Z" fill="#f4f7ff" />
      <path d="M248 824 C150 850 108 960 108 1060 L108 1440 Q108 1476 144 1476 L176 1476 L176 1060 C176 960 200 870 248 824 Z" fill="#d9dee8" />
      <path d="M248 824 C196 838 160 876 138 924 L358 924 C336 876 300 838 248 824 Z" fill="#ff5d4a" />
      <rect x="108" y="1330" width="280" height="44" fill="#ff5d4a" />
      <circle cx="248" cy="1090" r="58" fill="#ffd24a" />
      <circle cx="248" cy="1090" r="40" fill="#2148b8" />
      <path d="M224 1078 Q234 1062 254 1062" fill="none" stroke="#bfe6ff" strokeWidth="8" strokeLinecap="round" />
      {[1200, 1250].map((y) => <circle key={y} cx="248" cy={y} r="12" data-gear-light fill="#ffd24a" />)}
    </svg>
  );
}

const SHIP_ENGINES = [128, 248, 368];
/** Where the pilot holds the ball up (figure units): over the right hand, which is the ball's own spot in the scene. */
const SHIP_BALL = { x: 440, y: 66 };
/**
 * Over the whole figure at the very top: the avatar's own spaceship, seen from the front. The hull hides the body and
 * everything it wore; the head sits under the glass and the hands wave from the open sides of the cockpit.
 */
function ShipArt({ skin }: { skin: BallSkin }) {
  return (
    <svg viewBox={`0 0 ${FULL_W} ${FULL_H}`} className={ROOT_GEAR_BOX} style={{ ...GEAR_FADE, opacity: 0 }} data-gear="ship" aria-hidden>
      {SHIP_ENGINES.map((x) => (
        <g key={x} data-gear-flame style={{ transformOrigin: `${x}px 800px` }}>
          <path d={`M${x - 42} 798 Q${x - 46} 930 ${x} 1040 Q${x + 46} 930 ${x + 42} 798 Z`} fill="#4fc3ff" />
          <path d={`M${x - 20} 798 Q${x - 22} 880 ${x} 950 Q${x + 22} 880 ${x + 20} 798 Z`} fill="#eafcff" />
        </g>
      ))}
      {/* Fins. */}
      <path d="M70 470 L-150 720 L-150 820 L80 760 Z" fill="#ff5d4a" />
      <path d="M426 470 L646 720 L646 820 L416 760 Z" fill="#ff5d4a" />
      <path d="M-150 760 L-150 820 L80 760 L80 720 Z" fill="#c9412f" />
      <path d="M646 760 L646 820 L416 760 L416 720 Z" fill="#c9412f" />
      {SHIP_ENGINES.map((x) => <path key={x} d={`M${x - 46} 770 L${x + 46} 770 L${x + 56} 812 L${x - 56} 812 Z`} fill="#4a5063" />)}
      {/* The hull, up to the cockpit's rim under the chin. */}
      <path d="M38 300 Q38 262 90 258 L406 258 Q458 262 458 300 L474 700 Q474 784 390 784 L106 784 Q22 784 22 700 Z" fill="#f4f7ff" />
      <path d="M38 300 Q38 262 90 258 L150 258 L132 784 L106 784 Q22 784 22 700 Z" fill="#d9dee8" />
      <path d="M26 560 L470 560 L472 620 L24 620 Z" fill="#ff5d4a" />
      <circle cx="248" cy="430" r="62" fill="#ffd24a" />
      <circle cx="248" cy="430" r="44" fill="#2148b8" />
      <path d="M222 416 Q234 398 256 398" fill="none" stroke="#bfe6ff" strokeWidth="9" strokeLinecap="round" />
      {[96, 400].map((x) => <circle key={x} cx={x} cy="690" r="20" data-gear-light fill="#ffd24a" />)}
      {/* The glass over the pilot. */}
      <path d="M70 262 Q60 -70 248 -74 Q436 -70 426 262 Z" fill="rgba(170,215,255,0.2)" stroke="#f4f7ff" strokeWidth="10" />
      <path d="M112 120 Q118 -6 214 -36" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="14" strokeLinecap="round" />
      <rect x="52" y="246" width="392" height="30" rx="15" fill="#8a92a6" />
      {/* The ball, held up in the pilot's hand: it came all the way. */}
      <g transform={`translate(${SHIP_BALL.x} ${SHIP_BALL.y})`}>
        {skin.id !== "match" && <circle r="92" fill={skin.glow} opacity="0.35" />}
        <circle r="70" fill={skin.tint} stroke="#1c2233" strokeWidth="6" />
        <polygon points="0,-26 25,-8 15,21 -15,21 -25,-8" fill="#1c2233" />
        {[0, 72, 144, 216, 288].map((turn) => <path key={turn} transform={`rotate(${turn})`} d="M0 -26 L0 -48 M-17 -66 L0 -48 L17 -66" fill="none" stroke="#1c2233" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />)}
      </g>
    </svg>
  );
}

const UNDERLAY = <BackGearArt />;
const OVERLAY = <HeadGearArt />;

const GEAR_PARTS = ["pack", "balloon", "wings", "goggles", "scarf", "helmet", "saucer", "boosters", "rocket", "ship"] as const;
type GearPart = (typeof GEAR_PARTS)[number];
interface GearEls {
  parts: Record<GearPart, SVGElement | null>; flames: SVGElement[]; flameFills: SVGElement[]; scarf: SVGElement | null; wings: SVGElement[];
  lights: SVGElement[]; balloon: SVGElement | null; burner: SVGElement | null; shown: string;
}
const findGear = (root: HTMLElement): GearEls => {
  const all = (selector: string) => [...root.querySelectorAll<SVGElement>(selector)];
  return {
    parts: Object.fromEntries(GEAR_PARTS.map((part) => [part, root.querySelector<SVGElement>(`[data-gear="${part}"]`)])) as Record<GearPart, SVGElement | null>,
    flames: all("[data-gear-flame]"), flameFills: all("[data-gear-flame-outer]"), scarf: root.querySelector<SVGElement>("[data-gear-scarf]"), wings: all("[data-gear-wing]"),
    lights: all("[data-gear-light]"), balloon: root.querySelector<SVGElement>("[data-gear-balloon]"), burner: root.querySelector<SVGElement>("[data-gear-burner]"), shown: "",
  };
};

/** Dress the avatar for this frame: what shows fades by CSS, what burns, flaps, blinks and orbits is set here. */
function applyGear(els: GearEls, gear: FigureGear) {
  const flying = gear.air > 0.05;
  const level = flying ? gear.level : 0;
  const shown = `${flying ? 1 : 0}:${level}`;
  if (els.shown !== shown) {
    els.shown = shown;
    const ship = level >= SHIP_LEVEL;
    const helmet = level >= 4 && !ship;
    const rocket = level === ROCKET_LEVEL;
    const on: Record<GearPart, boolean> = {
      pack: flying && !ship, goggles: level >= 1 && level < 4, scarf: level >= 1 && level < 4, balloon: level === BALLOON_LEVEL, wings: level >= 3 && level < ROCKET_LEVEL,
      helmet, saucer: level >= SAUCER_LEVEL && level < ROCKET_LEVEL, boosters: level === BOOSTER_LEVEL, rocket, ship,
    };
    for (const part of GEAR_PARTS) { const el = els.parts[part]; if (el) el.style.opacity = on[part] ? "1" : "0"; }
    // Above the air the burn runs blue.
    for (const fill of els.flameFills) fill.setAttribute("fill", level >= 4 ? "#4fc3ff" : "#ff7a1a");
  }
  if (!flying) return;
  const flicker = 0.12 * Math.sin(gear.now * 31) + 0.08 * Math.sin(gear.now * 47);
  const burn = (0.42 + gear.thrust * 1.25 + flicker) * gear.air;
  for (const flame of els.flames) flame.style.transform = `scale(${(0.8 + gear.thrust * 0.3).toFixed(2)}, ${Math.max(0.1, burn).toFixed(2)})`;
  if (level >= 1 && els.scarf) els.scarf.style.transform = `rotate(${(Math.sin(gear.now * 9) * 7 - gear.thrust * 26).toFixed(1)}deg)`;
  // The wings sweep back on the climb and rock a little in a hover.
  if (level >= 3) for (const wing of els.wings) wing.style.transform = `rotate(${(Math.sin(gear.now * 1.7) * 2.5 - gear.thrust * 16).toFixed(1)}deg)`;
  if (level >= SAUCER_LEVEL) els.lights.forEach((light, i) => { light.style.opacity = (0.35 + 0.65 * Math.max(0, Math.sin(gear.now * 6 - i * 0.9))).toFixed(2); });
  // The balloon sways on its ropes, trails behind on the climb, and its burner roars with the jetpack.
  if (level === BALLOON_LEVEL) {
    if (els.balloon) els.balloon.style.transform = `rotate(${(Math.sin(gear.now * 1.3) * 3 - gear.thrust * 9).toFixed(1)}deg)`;
    if (els.burner) els.burner.style.transform = `scaleY(${(0.7 + gear.thrust * 1.1 + flicker).toFixed(2)})`;
  }
}

/**
 * The scene alone, sized by its parent. `kick` plays once per key; clearing it leaves the ball waiting at `rest`.
 * `onAltitude` is called from the render loop (write it to the DOM, not to React state).
 */
export function SkyShotScene({ customization, seed, rest = 0, kick, cover = 0.45, intro = false, skin, onAltitude, onApex, onContact, className }: {
  customization: AvatarCustomization | null;
  /** Picks the look of a player without a saved avatar. */
  seed: number;
  /** The score the run has banked before `kick`: the ball (and the avatar) wait at that height, and the kick climbs on from it. */
  rest?: number;
  kick: SkyShotKick | null;
  /** The share of the scene's height a panel covers from the bottom once a kick has landed: the avatar is framed above it. */
  cover?: number;
  /** The lobby's framing: the avatar posed beside the title. Without it the ball is the centre of the picture. */
  intro?: boolean;
  skin: BallSkin;
  /** `progress`: 0 at the grass, 1 at the top of a perfect run. */
  onAltitude?: (metres: number, progress: number) => void;
  onApex?: (key: string) => void;
  /** The boot meets the ball. */
  onContact?: (key: string) => void;
  className?: string;
}) {
  const figure = useRef<{ root: HTMLDivElement | null; body: FullBodyEls | null; gear: GearEls | null }>({ root: null, body: null, gear: null });
  const keepRoot = useCallback((el: HTMLDivElement | null) => { figure.current.root = el; figure.current.gear = null; }, []);
  const keepBody = useCallback((els: FullBodyEls) => { figure.current.body = els; }, []);
  const onFigure = useCallback((pose: FullBodyPose, transform: string | null, gear: FigureGear) => {
    const { root, body } = figure.current;
    if (body) applyFullBodyPose(body, pose);
    if (!root) return;
    applyGear((figure.current.gear ??= findGear(root)), gear);
    root.style.opacity = transform ? "1" : "0";
    if (transform) root.style.transform = transform;
  }, []);
  return (
    <div className={cn("overflow-hidden", className)}>
      <SceneBoundary>
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 1.5]}
        camera={{ position: CAMERA_HOME.toArray(), fov: FOV, near: 0.1, far: 520 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        onCreated={({ camera }) => camera.lookAt(REST_LOOK_X, LOOK_HOME.y, 0)}
      >
        <Suspense fallback={null}>
          <Stage onFigure={onFigure} rest={rest} kick={kick} cover={cover} intro={intro} skin={skin} onAltitude={onAltitude} onApex={onApex} onContact={onContact} />
        </Suspense>
      </Canvas>
      </SceneBoundary>
      {/* The player's own avatar, as the app draws it everywhere (their skin, hair, shirt and everything they wear),
          beside the ball: placed, posed and dressed every frame by the scene. */}
      <div ref={keepRoot} className="pointer-events-none absolute left-0 top-0 origin-top-left opacity-0 will-change-transform" style={{ width: FIGURE_W_PX }} data-sky-shot-avatar>
        <BoostersArt />
        <SaucerArt />
        <RocketArt />
        <AvatarFullBody customization={customization ?? FALLBACK_AVATAR} seed={seed % 6} onEls={keepBody} style={{ width: "100%" }} upperUnderlay={UNDERLAY} upperOverlay={OVERLAY} />
        <ShipArt skin={skin} />
      </div>
    </div>
  );
}
