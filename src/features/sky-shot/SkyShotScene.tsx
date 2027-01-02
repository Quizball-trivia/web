"use client";

/**
 * Sky Shot's 3D scene: the player's own avatar strikes the ball straight up and the camera rides with it, past the
 * stand, through the clouds and out to orbit. The climb is one journey: after each kick the avatar flies up to the ball
 * on a jetpack and takes the next one from there, picking up one more thing at every mark on the way: goggles, a scarf,
 * a hot-air balloon, wings, a space helmet, a flying saucer to stand on, boosters under it, a rocket to ride, and at the very top a landing on the Moon in a space suit, planting your country's flag. How far each kick goes is decided before it (the answer's points); the scene only plays it.
 */

import { Component, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import type { CardAnimationId } from "@/features/card-animations/catalog";
import { headTopOf, usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { BALL_R, idleFrame, moveFor, PIVOT, type CardFrame, type Move } from "@/features/card-animations/moves";
import { useMatchBallGeometry, useMatchBallTexture } from "@/features/mini-games/components/footballVisuals";
import { useMyCosmetics } from "@/features/play-redesign/cosmetics/quizMatchItems";
import { Stadium3D } from "@/features/stadium/Stadium3D";
import { StadiumPitch } from "@/features/stadium/StadiumLab";
import { SCENES } from "@/features/stadium/crowd/scenes";
import type { StadiumTheme, ThemeDetail } from "@/features/stadium/theme";
import type { GroundKit } from "@/features/stadium/ground/kit";
import { useGroundKit } from "@/features/stadium/ground/load";
import { detailForTier } from "@/features/stadiums/themes";
import { useMyStadium } from "@/features/stage/myLoadout";
import { initialTier, TIER_SPEC } from "@/features/stage/stageTier";
import { useSupports3D } from "@/lib/graphics/support3d";
import { BALL_STYLES, ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { celebratePose, FULL_GROUND, FULL_H, FULL_W, idlePose, STAND, strikePose, type FullBodyPose } from "@/features/zone-match/zoneMatch.fullBody";
import type { AvatarCustomization } from "@/types/game";
import { cn } from "@/lib/utils";
import { heightOfScore, metresAt, gearLevelAt, MISS_HOP_Y, TOP_Y } from "./skyShot.logic";
import { Earth, FlagArt, MoonSurface, moonFlag, SKY_BODY_AT, SuitArt, SUIT_KIT, SUIT_SHIRT_FILTER, type MoonDust } from "./moonLanding";
import { useAuthStore } from "@/stores/auth.store";
import { SceneSignal } from "@/lib/graphics/SceneSignal";
import { sceneReplaced } from "@/lib/graphics/graphicsView";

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
/** At the very top the avatar lands on the Moon in a space suit and plants its country's flag. */
const MOON_LEVEL = 8;
/** On the Moon the celebration's jumps are slow and high. */
const MOON_BEAT_S = 1.5;
const MOON_JUMP = 0.7;
/** On the Moon the camera centres between the flag and the ball, and keeps this many units of them in the picture's width. */
const MOON_LOOK_X = -0.6;
const MOON_SPAN = 3.1;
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
const FIGURE_H_PX = FIGURE_W_PX * (FULL_H / FULL_W);
/** Pixels per unit of the figure's art (the card animations' moves are planned in it). */
const ART_PX = FIGURE_W_PX / FULL_W;
/** The lobby's freestyle, played in turn: juggles, knees, chest, headers, the ball stalled on the neck, shoulder rolls. */
const FREESTYLE: readonly CardAnimationId[] = ["keepy-ups", "knee-juggle", "chest-trap", "header-juggle", "headphones", "shoulder-roll", "golden-juggle"];
/** A breath with the ball at the feet between two tricks. */
const TRICK_REST_S = 0.5;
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
export interface FigureGear { /** How many gear levels the avatar has reached (skyShot.logic GEAR_LEVELS). */ level: number; /** 0 on the grass, 1 in the air. */ air: number; /** 0 hovering, 1 climbing flat out. */ thrust: number; now: number; /** Standing on the Moon. */ landed?: boolean; /** How high a celebration has the avatar off its feet (the figure's own px): the planted flag stays down. */ hop?: number }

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
const smooth = (t: number) => { const c = THREE.MathUtils.clamp(t, 0, 1); return c * c * (3 - 2 * c); };

/** The last kick flies past the top by this much, so the Moon can come in under the ball. */
const MOON_OVER = 2.4;
const MOON_HOVER = 0.9;
/** The Moon starts coming in at this share of the climb, and takes this long to settle under the ball. */
const MOON_COMES_AT = 0.6;
const MOON_COMES_S = 1.7;
/** Then the ball drops onto it (slowly: Moon gravity) and bounces once. */
const MOON_FALL_S = 1.05;
const MOON_BOUNCE_S = 0.75;
const MOON_BOUNCE_Y = 0.38;

/**
 * The kick that reaches the very top, `t` seconds after contact: the ball flies past the top and hangs while the Moon
 * comes in under it (`approach`), then drops onto it and bounces once. `touched`: it has reached the ground; `done`: it rests.
 */
function moonFlight(t: number, from: number): { y: number; approach: number; touched: boolean; done: boolean } {
  const top = TOP_Y + MOON_OVER;
  const climb = flightSeconds(TOP_Y - from);
  const comes = climb * MOON_COMES_AT;
  // A long climb (a replay from the grass) outlasts the Moon's approach: it arrives once the ball is up, never before.
  const arrives = Math.max(climb, comes + MOON_COMES_S);
  const hover = (at: number) => top + (1 - Math.cos(Math.max(0, at - climb) * 1.6)) * 0.12;
  const approach = smooth((t - comes) / (arrives - comes));
  if (t < climb) return { y: from + (top - from) * easeOut(t / climb), approach, touched: false, done: false };
  if (t < arrives) return { y: hover(t), approach, touched: false, done: false };
  const fall = (t - arrives) / MOON_FALL_S;
  if (fall < 1) { const high = hover(arrives); return { y: high - (high - TOP_Y) * fall * fall, approach: 1, touched: false, done: false }; }
  const bounce = (t - arrives - MOON_FALL_S) / MOON_BOUNCE_S;
  if (bounce < 1) return { y: TOP_Y + MOON_BOUNCE_Y * 4 * bounce * (1 - bounce), approach: 1, touched: true, done: false };
  return { y: TOP_Y, approach: 1, touched: true, done: true };
}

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

/** The crowd idles in the stand: the kick is the show. */
const STAND_SCENE = SCENES.find((scene) => scene.id === "idle") ?? SCENES[0];
/** The ground's roof and floodlights, without its sky: Sky Shot draws its own, all the way to the Moon. */
const STAND_EXTERIOR = { sky: false, cull: "camera", beams: 0.45, pool: 0.25 } as const;
const standClock = () => performance.now() / 1000;
const standLamps = () => 0.9;

/** The pitch and the same stadium every 3D game draws: your own ground if you have one, the standard bowl if not. */
function Ground({ stadium }: { stadium: StadiumStage }) {
  return (
    <group>
      {stadium.kit ? <stadium.kit.Field ground={stadium.kit.ground} wear={0.12} tone={0.95} /> : <StadiumPitch />}
      <Stadium3D scene={STAND_SCENE} clock={standClock} glow={standLamps} time="dusk" cutaway exterior={stadium.exterior} exteriorOptions={STAND_EXTERIOR} kit={stadium.kit} theme={stadium.theme} detail={stadium.detail} holdAbove={stadium.holdAbove} sponsors="sky-shot" />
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

/** The envelope's outline, bottom (the mouth) to crown: a teardrop that is widest a little above its middle. */
const ENVELOPE = [
  [0.34, -1.95], [0.55, -1.6], [0.95, -1.05], [1.32, -0.35], [1.52, 0.35], [1.55, 0.85], [1.45, 1.35], [1.18, 1.82], [0.72, 2.16], [0, 2.3],
].map(([x, y]) => new THREE.Vector2(x, y));
const GORES = 12;
const GORE_COLOURS = ["#ff5d4a", "#ffd24a", "#2f6fe0", "#ffd24a"];
const BASKET_Y = -2.85;

/** A hot-air balloon: twelve striped panels, a gold band, ropes down to a wicker basket and the burner's glow. */
function HotAirBalloon() {
  const group = useRef<THREE.Group>(null);
  const flame = useRef<THREE.Mesh>(null);
  const gores = useMemo(() => Array.from({ length: GORES }, (_, i) => new THREE.LatheGeometry(ENVELOPE, 6, (i / GORES) * Math.PI * 2, (Math.PI * 2) / GORES)), []);
  useEffect(() => () => gores.forEach((g) => g.dispose()), [gores]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (group.current) { group.current.position.y = 18.5 + Math.sin(t * 0.5) * 0.35; group.current.rotation.y = t * 0.08; }
    if (flame.current) flame.current.scale.setScalar(0.8 + Math.max(0, Math.sin(t * 3.1)) * 0.5);
  });
  return (
    <group ref={group} position={[-7, 18.5, -18]} scale={1.35}>
      {gores.map((geometry, i) => (
        <mesh key={i} geometry={geometry}>
          <meshStandardMaterial color={GORE_COLOURS[i % GORE_COLOURS.length]} emissive={GORE_COLOURS[i % GORE_COLOURS.length]} emissiveIntensity={0.18} roughness={0.7} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* The band round its widest part. */}
      <mesh position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.56, 0.05, 8, 48]} />
        <meshStandardMaterial color="#fff3c4" roughness={0.5} />
      </mesh>
      {/* Ropes from the mouth down to the basket's corners. */}
      {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => {
        const top = new THREE.Vector3(x * 0.26, -1.9, z * 0.26);
        const bottom = new THREE.Vector3(x * 0.22, BASKET_Y + 0.2, z * 0.22);
        const mid = top.clone().add(bottom).multiplyScalar(0.5);
        const length = top.distanceTo(bottom);
        const tilt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bottom).normalize());
        return (
          <mesh key={`${x}:${z}`} position={mid} quaternion={tilt}>
            <cylinderGeometry args={[0.015, 0.015, length, 5]} />
            <meshBasicMaterial color="#5a3a1c" />
          </mesh>
        );
      })}
      {/* The burner's flame, flaring now and then. */}
      <mesh ref={flame} position={[0, -1.75, 0]}>
        <sphereGeometry args={[0.16, 12, 10]} />
        <meshBasicMaterial color="#ffb02e" transparent opacity={0.9} toneMapped={false} />
      </mesh>
      {/* A wicker basket with a darker rim. */}
      <mesh position={[0, BASKET_Y, 0]}>
        <cylinderGeometry args={[0.3, 0.24, 0.38, 10]} />
        <meshStandardMaterial color="#a8743d" roughness={0.95} />
      </mesh>
      <mesh position={[0, BASKET_Y + 0.19, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.3, 0.035, 6, 20]} />
        <meshStandardMaterial color="#6b4220" roughness={0.9} />
      </mesh>
    </group>
  );
}

/** The fuselage's outline, tail (-y) to nose (+y), turned onto the x axis so the plane flies nose-first along +x. */
const FUSELAGE = [
  [0, -2.25], [0.1, -2.15], [0.2, -1.8], [0.32, -1.05], [0.36, -0.3], [0.36, 1.35], [0.33, 1.8], [0.25, 2.08], [0.12, 2.26], [0, 2.3],
].map(([x, y]) => new THREE.Vector2(x, y));

function planform(points: ReadonlyArray<readonly [number, number]>, depth: number) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

/** Contrail segments behind each engine as [x, radius, opacity]. */
const CONTRAIL: ReadonlyArray<readonly [number, number, number]> = [[-1.2, 0.035, 0.45], [-2.8, 0.045, 0.3], [-4.4, 0.056, 0.17], [-6, 0.07, 0.07]];

/** A small airliner: rounded fuselage with a window line, swept wings with engines, a swept fin and tailplane, nav lights and two contrails. */
function Airliner() {
  const strobe = useRef<THREE.Mesh>(null);
  const parts = useMemo(() => ({
    fuselage: new THREE.LatheGeometry(FUSELAGE, 20),
    // Planforms drawn in (x, span); laid flat by the mesh's rotation.
    wing: planform([[0.55, 0.3], [-0.35, 0.3], [-1.05, 2.7], [-0.7, 2.7]], 0.07),
    tailplane: planform([[-1.55, 0.15], [-2.05, 0.15], [-2.35, 1.05], [-2.12, 1.05]], 0.05),
    fin: planform([[-1.3, 0.28], [-2.15, 0.28], [-2.42, 1.2], [-2.05, 1.2]], 0.06),
  }), []);
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts]);
  useFrame(({ clock }) => {
    if (strobe.current) strobe.current.visible = clock.elapsedTime % 1.2 < 0.08;
  });
  return (
    // Banked toward the camera so the wings read from the side.
    <group rotation={[0.38, 0, 0.04]} scale={1.15}>
      <mesh geometry={parts.fuselage} rotation={[0, 0, -Math.PI / 2]}>
        <meshStandardMaterial color="#f7f9ff" emissive="#ffffff" emissiveIntensity={0.15} roughness={0.35} />
      </mesh>
      {/* Window line and cockpit glass, both sides. */}
      <mesh position={[0.25, 0.09, 0]}>
        <boxGeometry args={[2.6, 0.07, 0.735]} />
        <meshStandardMaterial color="#1f3b73" roughness={0.3} />
      </mesh>
      <mesh position={[1.95, 0.12, 0]}>
        <boxGeometry args={[0.28, 0.09, 0.56]} />
        <meshStandardMaterial color="#1f3b73" roughness={0.2} />
      </mesh>
      {/* Brand stripe along the belly line. */}
      <mesh position={[-0.1, -0.12, 0]}>
        <boxGeometry args={[3.4, 0.05, 0.73]} />
        <meshStandardMaterial color="#2f6fe0" roughness={0.4} />
      </mesh>
      {[1, -1].map((side) => (
        <group key={side}>
          <mesh geometry={parts.wing} position={[0, -0.12, 0]} rotation={[(side * Math.PI) / 2, 0, 0]}>
            <meshStandardMaterial color="#dfe5ef" roughness={0.45} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={parts.tailplane} position={[0, 0.12, 0]} rotation={[(side * Math.PI) / 2, 0, 0]}>
            <meshStandardMaterial color="#dfe5ef" roughness={0.45} side={THREE.DoubleSide} />
          </mesh>
          {/* An engine under each wing, its intake dark. */}
          <group position={[0.15, -0.36, side * 1.05]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.17, 0.14, 0.7, 16]} />
              <meshStandardMaterial color="#c9d0dc" metalness={0.3} roughness={0.4} />
            </mesh>
            <mesh position={[0.351, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[0.15, 16]} />
              <meshBasicMaterial color="#2a2f3a" />
            </mesh>
            {/* Contrail: thin at the engine, widening and fading behind. */}
            {CONTRAIL.map(([x, radius, opacity]) => (
              <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[radius * 1.25, radius, 1.6, 8, 1, true]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={opacity} depthWrite={false} />
              </mesh>
            ))}
          </group>
          {/* Nav light: red on the left wingtip, green on the right. */}
          <mesh position={[-0.88, -0.12, side * 2.72]}>
            <sphereGeometry args={[0.06, 8, 6]} />
            <meshBasicMaterial color={side > 0 ? "#3dff7a" : "#ff3d3d"} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh geometry={parts.fin}>
        <meshStandardMaterial color="#ff5d4a" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={strobe} position={[-2.25, 1.22, 0]} visible={false}>
        <sphereGeometry args={[0.07, 8, 6]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
}

/** A latex weather balloon's outline, neck (-y) to crown. */
const LATEX = [
  [0, -1.25], [0.07, -1.2], [0.11, -1.1], [0.42, -0.86], [0.88, -0.42], [1.13, 0.12], [1.2, 0.55], [1.09, 0.98], [0.78, 1.34], [0.38, 1.52], [0, 1.57],
].map(([x, y]) => new THREE.Vector2(x, y));
const LATEX_SMOOTH = new THREE.SplineCurve(LATEX).getPoints(48);
/** A small parachute canopy, rim to top. */
const CANOPY = [[0.5, -0.08], [0.46, 0.06], [0.34, 0.18], [0.16, 0.25], [0, 0.27]].map(([x, y]) => new THREE.Vector2(x, y));

function rope(top: THREE.Vector3, bottom: THREE.Vector3) {
  return {
    position: top.clone().add(bottom).multiplyScalar(0.5),
    quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bottom).normalize()),
    length: top.distanceTo(bottom),
  };
}

/** A weather balloon: a pale latex envelope, a little orange parachute, and the instrument box with its antenna and beacon. */
function WeatherBalloon() {
  const group = useRef<THREE.Group>(null);
  const beacon = useRef<THREE.Mesh>(null);
  const parts = useMemo(() => ({
    latex: new THREE.LatheGeometry(LATEX_SMOOTH, 40),
    canopy: new THREE.LatheGeometry(CANOPY, 16),
    shrouds: [0, 1, 2, 3, 4, 5].map((i) => {
      const angle = (i / 6) * Math.PI * 2;
      return rope(new THREE.Vector3(Math.cos(angle) * 0.48, -2.55, Math.sin(angle) * 0.48), new THREE.Vector3(0, -3.1, 0));
    }),
  }), []);
  useEffect(() => () => { parts.latex.dispose(); parts.canopy.dispose(); }, [parts]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (group.current) { group.current.rotation.z = Math.sin(t * 0.6) * 0.06; group.current.position.y = 62 + Math.sin(t * 0.4) * 0.3; }
    if (beacon.current) beacon.current.visible = t % 1.4 < 0.15;
  });
  return (
    <group ref={group} position={[3.7, 62, -3]} scale={0.85}>
      <mesh geometry={parts.latex}>
        <meshStandardMaterial color="#fffaf0" emissive="#fff4e0" emissiveIntensity={0.28} roughness={0.2} transparent opacity={0.94} />
      </mesh>
      <mesh position={[0, -1.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.08, 0.03, 6, 14]} />
        <meshStandardMaterial color="#e6dcc8" roughness={0.6} />
      </mesh>
      <mesh position={[0, -1.85, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 1.2, 5]} />
        <meshBasicMaterial color="#e8ecf4" />
      </mesh>
      <mesh geometry={parts.canopy} position={[0, -2.55, 0]}>
        <meshStandardMaterial color="#ff7a3c" emissive="#ff5d2a" emissiveIntensity={0.2} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      {parts.shrouds.map(({ position, quaternion, length }, i) => (
        <mesh key={i} position={position} quaternion={quaternion}>
          <cylinderGeometry args={[0.006, 0.006, length, 4]} />
          <meshBasicMaterial color="#e8ecf4" />
        </mesh>
      ))}
      <mesh position={[0, -3.35, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 0.5, 5]} />
        <meshBasicMaterial color="#e8ecf4" />
      </mesh>
      {/* The instrument box: white foam with an orange band, a beacon on top and its antenna hanging below. */}
      <group position={[0, -3.82, 0]} rotation={[0, 0.5, 0]}>
        <mesh>
          <boxGeometry args={[0.34, 0.44, 0.24]} />
          <meshStandardMaterial color="#f4f6fa" roughness={0.85} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.345, 0.1, 0.245]} />
          <meshStandardMaterial color="#ff7a3c" roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.5, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.56, 4]} />
          <meshBasicMaterial color="#9aa3b5" />
        </mesh>
        <mesh ref={beacon} position={[0, 0.25, 0]} visible={false}>
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshBasicMaterial color="#ff4a3d" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/** Solar-cell grid for the satellite's panels: dark blue cells between silver lines. */
function solarCells() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#b9c2d4";
    context.fillRect(0, 0, 64, 128);
    for (let x = 0; x < 4; x++) for (let y = 0; y < 8; y++) {
      const gradient = context.createLinearGradient(0, y * 16, 0, y * 16 + 16);
      gradient.addColorStop(0, "#2a4ea8");
      gradient.addColorStop(1, "#142a66");
      context.fillStyle = gradient;
      context.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
/** Each wing's panels, outward from the body, as x centres. */
const PANELS = [1.0, 1.78, 2.56];
const DISH = [[0, 0], [0.18, 0.012], [0.34, 0.05], [0.48, 0.11], [0.56, 0.16]].map(([x, y]) => new THREE.Vector2(x, y));

/** A satellite: a gold-foil body, two wings of solar panels on booms, a dish antenna, whip antennas and a blinking light. */
function Satellite() {
  const group = useRef<THREE.Group>(null);
  const blink = useRef<THREE.Mesh>(null);
  const parts = useMemo(() => ({ cells: solarCells(), dish: new THREE.LatheGeometry(DISH, 24) }), []);
  useEffect(() => () => { parts.cells.dispose(); parts.dish.dispose(); }, [parts]);
  useFrame(({ clock }, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.25;
    if (blink.current) blink.current.visible = clock.elapsedTime % 1.1 < 0.1;
  });
  return (
    <group ref={group} position={[-3.7, 92, -2]} rotation={[0.25, 0.4, 0.15]}>
      {/* Body in gold foil, a silver deck on top and bottom. */}
      <mesh>
        <boxGeometry args={[0.7, 0.8, 0.7]} />
        <meshStandardMaterial color="#f2c45c" emissive="#9a6a14" emissiveIntensity={0.55} metalness={0.7} roughness={0.32} />
      </mesh>
      {[0.42, -0.42].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[0.76, 0.05, 0.76]} />
          <meshStandardMaterial color="#d6dbe5" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      {[1, -1].map((side) => (
        <group key={side} scale={[side, 1, 1]}>
          <mesh position={[0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, 0.5, 6]} />
            <meshStandardMaterial color="#c9d0dc" metalness={0.7} roughness={0.3} />
          </mesh>
          {PANELS.map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <mesh>
                <boxGeometry args={[0.74, 0.025, 1.02]} />
                <meshStandardMaterial color="#c9d0dc" metalness={0.6} roughness={0.35} />
              </mesh>
              {[0.014, -0.014].map((y) => (
                <mesh key={y} position={[0, y, 0]} rotation={[y > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[0.7, 0.98]} />
                  <meshStandardMaterial map={parts.cells} emissive="#14306e" emissiveIntensity={0.35} metalness={0.45} roughness={0.28} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}
      {/* Dish antenna facing out of the front, with its feed. */}
      <group position={[0, 0.05, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh geometry={parts.dish} position={[0, 0.14, 0]} rotation={[Math.PI, 0, 0]}>
          <meshStandardMaterial color="#f2f4f8" roughness={0.45} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.05, 0.06, 0.14, 10]} />
          <meshStandardMaterial color="#c9d0dc" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.06, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.36, 5]} />
          <meshStandardMaterial color="#9aa3b5" />
        </mesh>
      </group>
      {/* Whip antennas on the top deck. */}
      {[[-0.22, 0.15], [0.2, -0.18]].map(([x, z]) => (
        <mesh key={x} position={[x, 0.72, z]}>
          <cylinderGeometry args={[0.008, 0.008, 0.6, 4]} />
          <meshStandardMaterial color="#d6dbe5" metalness={0.6} />
        </mesh>
      ))}
      <mesh ref={blink} position={[-0.22, 1.03, 0.15]} visible={false}>
        <sphereGeometry args={[0.04, 8, 6]} />
        <meshBasicMaterial color="#ff4a3d" toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Things to fly past on the way up: a weather balloon in the thin air, a satellite in orbit, rocks in deep space, the Moon at the top. */
function Landmarks({ approach }: { approach: RefObject<number> }) {
  const plane = useRef<THREE.Group>(null);
  const rocks = useRef<THREE.Group>(null);
  const moon = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    // On the last kick the Moon leaves its place in the sky and comes in under the ball (MoonSurface draws it then).
    if (moon.current) moon.current.visible = approach.current <= 0.0005;
    if (rocks.current) for (const rock of rocks.current.children) { rock.rotation.x += dt * 0.25; rock.rotation.y += dt * 0.18; }
    if (plane.current) plane.current.position.x = ((clock.elapsedTime * 2.4) % 44) - 22;
  });
  return (
    <group>
      {/* A hot-air balloon drifting over the stadium roof. */}
      <HotAirBalloon />
      {/* An airliner cruising through the cloud tops. */}
      <group ref={plane} position={[0, 39, -9]}>
        <Airliner />
      </group>
      {/* A weather balloon in the thin air, its parachute and instrument box below. */}
      <WeatherBalloon />
      {/* A satellite turning slowly in orbit. */}
      <Satellite />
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
      <group ref={moon} position={SKY_BODY_AT}>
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

/** What the stand draws: your ground's theme (null: the standard bowl), how much of it, and the roof and floodlights. */
interface StadiumStage { theme: StadiumTheme | null; /** Your ground as the real one it is modelled on. */ kit: GroundKit | null; detail: ThemeDetail; exterior: boolean; holdAbove: number }

function ClassicBall() {
  const texture = useMatchBallTexture();
  const geometry = useMatchBallGeometry(BALL_RADIUS);
  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial map={texture} roughness={0.48} metalness={0.03} />
    </mesh>
  );
}

function PlainBall() {
  return (
    <mesh castShadow>
      <sphereGeometry args={[BALL_RADIUS, 20, 14]} />
      <meshStandardMaterial color="#f4f6fa" roughness={0.5} />
    </mesh>
  );
}

/** A ball picture that fails to load leaves the plain ball, not a broken scene. */
class BallBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <PlainBall /> : this.props.children;
  }
}

/** A design from the shop, drawn as its own picture (as every game draws it), spinning with the kick. */
function BallSprite({ style }: { style: BallStyle }) {
  const loaded = useLoader(THREE.TextureLoader, ballImage(style));
  const map = useMemo(() => {
    const texture = loaded.clone();
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [loaded]);
  useEffect(() => () => map.dispose(), [map]);
  const sprite = useRef<THREE.Sprite>(null);
  useFrame(() => {
    const s = sprite.current;
    if (s?.parent) (s.material as THREE.SpriteMaterial).rotation = s.parent.rotation.x;
  });
  return (
    <sprite ref={sprite} scale={BALL_RADIUS * 2.15}>
      <spriteMaterial map={map} transparent depthWrite={false} />
    </sprite>
  );
}

function Stage({ onFigure, rest, kick, cover, celebrateFrom, intro, ball: ballStyle, stadium, tricks, onAltitude, onApex, onContact }: {
  /** The avatar's pose for this frame, where to draw it (null: out of frame) and what it wears. */
  onFigure: (pose: FullBodyPose, transform: string | null, gear: FigureGear, trick: CardFrame | null) => void; rest: number; kick: SkyShotKick | null; cover: number; celebrateFrom: number; intro: boolean; ball: BallStyle; stadium: StadiumStage;
  /** The lobby's freestyle with the ball; empty: the avatar just stands. */
  tricks: readonly Move[];
  onAltitude?: (metres: number, progress: number) => void; onApex?: (key: string) => void; onContact?: (key: string) => void;
}) {
  const ball = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const trail = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const timeline = useRef<{ start: number | null }>({ start: null });
  const playing = useRef<{ key: string; from: number; to: number; miss: boolean; apexSent: boolean; contactSent: boolean; touched: boolean; grounded: boolean } | null>(null);
  /** Where the ball and the avatar are (scene height), carried from frame to frame. */
  const heights = useRef({ ball: 0, figure: 0 });
  const lookAt = useRef(LOOK_HOME.clone().setX(REST_LOOK_X));
  const handlers = useRef({ onAltitude, onApex, onContact });
  useEffect(() => { handlers.current = { onAltitude, onApex, onContact }; });
  const lastMetres = useRef(-1);
  const motion = useRef({ y: 0, speed: 0 });
  /** 0 in flight, 1 standing on the Moon. */
  const landing = useRef(0);
  /** The Moon on the last kick: 0 in its place in the sky, 1 in under the ball. */
  const approach = useRef(0);
  const dust = useRef<MoonDust>({ ball: -10, figure: -10 });

  const figureShadow = useRef<THREE.Mesh>(null);
  const scratch = useMemo(() => ({ foot: new THREE.Vector3(), side: new THREE.Vector3(), right: new THREE.Vector3() }), []);
  // A cone that hangs below the ball: wide at the ball, a point one unit under it.
  const trailGeometry = useMemo(() => new THREE.ConeGeometry(BALL_RADIUS * 0.7, 1, 14, 1, true).rotateX(Math.PI).translate(0, -0.5, 0), []);
  useEffect(() => () => trailGeometry.dispose(), [trailGeometry]);

  useFrame(({ clock, camera, size }, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const now = clock.elapsedTime;
    // A new kick starts the taker's strike from wherever the run has climbed to; no kick leaves the ball waiting there.
    const restY = heightOfScore(rest);
    if (kick && playing.current?.key !== kick.key) {
      playing.current = { key: kick.key, from: restY, to: heightOfScore(rest + kick.points), miss: kick.points <= 0, apexSent: false, contactSent: false, touched: false, grounded: false };
      timeline.current.start = now;
      // The end screen flies the whole climb again from the grass: cut back there (avatar, ball, camera), no fall.
      if (heights.current.figure - restY > 1) {
        heights.current = { ball: restY, figure: restY };
        motion.current = { y: restY, speed: 0 };
        landing.current = 0;
        approach.current = 0;
        camera.position.y = CAMERA_HOME.y + restY;
        lookAt.current.y = LOOK_HOME.y + restY;
      }
    } else if (!kick && playing.current) {
      playing.current = null;
      timeline.current.start = null;
    }

    let y: number;
    let sinceContact = -1;
    const run = playing.current;
    const start = timeline.current.start;
    // The kick that reaches the very top lands on the Moon.
    const toMoon = run !== null && !run.miss && run.to >= TOP_Y - 0.01;
    if (run && start !== null && toMoon) {
      const t = now - start - KICK_LEAD_S;
      const flight = moonFlight(Math.max(0, t), run.from);
      y = flight.y;
      approach.current = flight.approach;
      if (t > 0) {
        sinceContact = t;
        if (!run.contactSent) { run.contactSent = true; handlers.current.onContact?.(run.key); }
      }
      if (flight.touched && !run.touched) { run.touched = true; dust.current.ball = now; }
      // The result waits for the landing: it is the end of the run.
      if (flight.done && !run.apexSent) {
        run.apexSent = true;
        handlers.current.onApex?.(run.key);
      }
    } else if (run && start !== null) {
      approach.current = 0;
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
      // Between kicks the ball waits where the run has got to (a run picked up again floats up to its height); a run
      // that is over waits on the Moon.
      y = Math.abs(heights.current.ball - restY) < 0.002 ? restY : THREE.MathUtils.damp(heights.current.ball, restY, 5, dt);
      approach.current = restY >= TOP_Y - 0.01 ? 1 : 0;
    }
    heights.current.ball = y;
    // In the lobby, before the first kick, the avatar plays with the ball (drawn with the avatar, not in the scene).
    const tricking = intro && !run && tricks.length > 0 && heights.current.figure === 0;
    let trickFrame: CardFrame | null = null;
    if (tricking) {
      let t = now % tricks.reduce((sum, m) => sum + m.duration + TRICK_REST_S, 0);
      for (const move of tricks) {
        if (t < move.duration) { trickFrame = move.frame(t); break; }
        t -= move.duration;
        if (t < TRICK_REST_S) { trickFrame = idleFrame(now); break; }
        t -= TRICK_REST_S;
      }
    }

    // The avatar takes the kick where it stands, then flies up after the ball and waits beside it.
    const sinceStart = run && start !== null ? now - start : -1;
    const strikeClock = sinceStart * (STRIKE_CONTACT / KICK_LEAD_S);
    const striking = sinceStart >= 0 && strikeClock < STRIKE_END;
    const before = heights.current.figure;
    let figureY = before;
    // Down on the Moon the avatar stays on the ground while the ball bounces beside it.
    const standsOnMoon = run ? run.grounded : approach.current >= 1;
    // On the way to the Moon the avatar hovers just over where it will land, so the Moon stays in the picture while
    // the ball goes higher and comes back down.
    const follow = standsOnMoon ? Math.min(y, TOP_Y) : toMoon ? Math.min(y, TOP_Y + MOON_HOVER) : y;
    if (run && (striking || run.miss)) figureY = THREE.MathUtils.damp(before, run.from, 6, dt);
    else figureY = Math.abs(before - follow) < 0.002 ? follow : THREE.MathUtils.damp(before, follow, run ? 2.4 : 4, dt);
    if (figureY < 0.004) figureY = 0;
    heights.current.figure = figureY;
    // Touchdown: once the Moon is in place and the avatar has come down onto it (on the last kick, after the ball).
    if (run && toMoon && !run.grounded && run.touched && figureY - TOP_Y < 0.06) {
      run.grounded = true;
      dust.current.figure = now;
    }
    const grounded = run ? run.grounded : approach.current >= 1 && Math.abs(figureY - TOP_Y) < 0.06;
    landing.current = THREE.MathUtils.damp(landing.current, grounded ? 1 : 0, 3, dt);
    if (landing.current > 0.999) landing.current = 1;
    const air = THREE.MathUtils.clamp(figureY / 0.5, 0, 1);
    const thrust = dt > 0 ? THREE.MathUtils.clamp((figureY - before) / dt / 9, 0, 1) : 0;
    // How far the ball is above the avatar: the camera pulls back for that, not for the altitude itself.
    const lift = Math.max(0, y - figureY);
    const speed = dt > 0 ? Math.max(0, (y - motion.current.y) / dt) : 0;
    motion.current.speed = THREE.MathUtils.damp(motion.current.speed, speed, 12, dt);
    motion.current.y = y;
    const ballScale = 1 + Math.min(1.5, lift * 0.07);
    if (ball.current) {
      ball.current.visible = !tricking;
      ball.current.position.set(0, BALL_RADIUS + y, 0);
      // Not to scale either: the ball grows as the camera pulls back, so it stays the thing to watch.
      ball.current.scale.setScalar(ballScale);
      if (lift > 0.01) { ball.current.rotation.x -= dt * 9; ball.current.rotation.z += dt * 2.2; }
    }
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
      material.opacity = tricking ? 0 : 0.32 * Math.max(0, 1 - y / 4);
    }
    // The counter stops at the kick's own height: the hang at the top is not more altitude.
    const counted = run ? Math.min(y, Math.max(run.from, run.to)) : y;
    const metres = Math.round(metresAt(counted));
    if (metres !== lastMetres.current) { lastMetres.current = metres; handlers.current.onAltitude?.(metres, counted / TOP_Y); }

    // The camera rides a little above the ball and pulls back as the ground falls away; at rest it drifts, so the
    // scene is never a still picture.
    // On the way to the Moon the camera frames the landing, not the ball's overshoot, so the Moon stays in shot.
    const framed = toMoon ? Math.max(0, Math.min(y, TOP_Y) - figureY) : lift;
    const up = Math.max(0, framed - 0.6);
    const resting = up <= 0;
    const sway = resting ? Math.sin(now * 0.35) * 0.55 : 0;
    const shake = sinceContact >= 0 && sinceContact < 0.4 ? (1 - sinceContact / 0.4) * 0.07 : 0;
    // The lobby poses the avatar beside the title; from the first prompt on the ball is the centre of the picture.
    // Under the hot-air balloon the camera stands further back: the whole balloon fits over the avatar's head.
    const homeZ = intro ? CAMERA_HOME.z : PLAY_Z + (gearLevelAt(figureY) === BALLOON_LEVEL ? BALLOON_BACK : 0);
    const lookBase = intro ? LOOK_HOME.y : PLAY_LOOK_Y;
    const targetY = CAMERA_HOME.y + figureY + up;
    // Once the ball hangs at its height a panel rises over the bottom of the screen (`cover` of it): the camera steps
    // back and looks lower, so the avatar arrives and celebrates in the band that is left above the panel.
    const settle = sinceContact >= 0 ? 1 - Math.min(1, motion.current.speed / 6) : 0;
    const band = Math.max(0.2, 1 - cover - HUD_TOP);
    const settleZ = Math.max(homeZ, FIGURE_ROOM / (band * VIEW_SPAN));
    // On the Moon the picture is wide enough for the flag, the avatar and the ball, even on a narrow phone.
    const moon = landing.current;
    const moonZ = MOON_SPAN / (VIEW_SPAN * (size.width / size.height));
    const frameZ = settleZ + (Math.max(settleZ, moonZ) - settleZ) * moon;
    const flightZ = homeZ + Math.min(3.6, up * 0.16);
    const settledZ = flightZ + (Math.max(flightZ, frameZ) - flightZ) * settle;
    const targetZ = settledZ + (Math.max(settledZ, moonZ) - settledZ) * moon;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, CAMERA_HOME.x + (MOON_LOOK_X - CAMERA_HOME.x) * moon + sway, resting ? 1.4 : 4, dt) + Math.sin(now * 91) * shake;
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, up > 0 ? 9 : 3.2, dt) + Math.cos(now * 77) * shake;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 4, dt);
    const hang = settle * (lookBase - FIGURE_ROOM / 2 + (0.5 - HUD_TOP - band / 2) * frameZ * VIEW_SPAN);
    lookAt.current.y = THREE.MathUtils.damp(lookAt.current.y, lookBase + figureY + (intro ? Math.max(0, lift - 0.1) : framed) - hang, up > 0 ? 10 : 3.6, dt);
    lookAt.current.x = THREE.MathUtils.damp(lookAt.current.x, resting && intro ? REST_LOOK_X : MOON_LOOK_X * moon, 5, dt);
    camera.lookAt(lookAt.current);
    camera.updateMatrixWorld();

    // The avatar: its pose for this moment, then pinned to its spot beside the ball as the camera sees it.
    const celebrates = run !== null && run.apexSent && run.to - run.from >= celebrateFrom;
    let jump = 0;
    let pose: FullBodyPose;
    if (trickFrame) pose = trickFrame.body;
    else if (striking) pose = strikePose(strikeClock);
    else if (celebrates) {
      // On the Moon the same celebration, in its gravity: slower beats, higher jumps.
      const onMoon = landing.current > 0.98;
      const beatS = onMoon ? MOON_BEAT_S : 0.85;
      pose = celebratePose(onMoon ? now * (0.85 / MOON_BEAT_S) : now);
      const beat = (now % beatS) / beatS;
      if (beat >= 0.25 && beat < 0.8) jump = Math.sin(((beat - 0.25) / 0.55) * Math.PI) * (onMoon ? MOON_JUMP : 0.32);
    } else pose = air > 0.5 && gearLevelAt(figureY) < SAUCER_LEVEL ? hoverPose(now) : idlePose(now);
    const hop = jump;
    // Under a jetpack nobody stands still (on the Moon's ground the avatar stands).
    jump += figureY + air * (1 - landing.current) * Math.sin(now * 2.3) * 0.045;
    const foot = scratch.foot.set(FIGURE_X, jump, 0).project(camera);
    const fx = ((foot.x + 1) / 2) * size.width;
    const fy = ((1 - foot.y) / 2) * size.height;
    scratch.right.setFromMatrixColumn(camera.matrixWorld, 0);
    const side = scratch.side.set(FIGURE_X, jump, 0).add(scratch.right).project(camera);
    const pxPerUnit = Math.hypot(((side.x - foot.x) / 2) * size.width, ((side.y - foot.y) / 2) * size.height);
    const scale = (FIGURE_H * pxPerUnit) / FIGURE_H_PX;
    // Out of frame once the camera has left with the ball: nothing to draw.
    const gone = foot.z > 1 || fy - FIGURE_H_PX * scale > size.height;
    onFigure(pose, gone ? null : `translate3d(${(fx - (FIGURE_W_PX / 2) * scale).toFixed(1)}px, ${(fy - FIGURE_H_PX * FULL_GROUND * scale).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`, { level: approach.current >= 1 ? gearLevelAt(Math.max(figureY, TOP_Y)) : Math.min(gearLevelAt(figureY), ROCKET_LEVEL), air, thrust, now, landed: grounded, hop: (hop * FIGURE_H_PX) / FIGURE_H }, trickFrame);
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
      <Ground stadium={stadium} />
      <Clouds />
      <Stars />
      <Landmarks approach={approach} />
      <Earth landing={landing} />
      <MoonSurface approach={approach} landing={landing} dust={dust} figureX={FIGURE_X} />
      <Streaks motion={motion} />
      {/* The avatar's shadow on the grass (the avatar itself is drawn over the canvas). */}
      <mesh ref={figureShadow} rotation={[-Math.PI / 2, 0, 0]} position={[FIGURE_X, 0.011, 0]}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#020906" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <group ref={ball} position={[0, BALL_RADIUS, 0]}>
        {/* Each design loads behind a plain white ball, so the kick never flies without one. */}
        <BallBoundary key={ballStyle}>
          <Suspense fallback={<PlainBall />}>
            {ballStyle === "classic" ? <ClassicBall /> : <BallSprite style={ballStyle} />}
          </Suspense>
        </BallBoundary>
      </group>
      <mesh ref={trail} visible={false}>
        <primitive object={trailGeometry} attach="geometry" />
        <meshBasicMaterial color="#fff3c4" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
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
const PlainSky = () => <div className="size-full" style={{ background: "linear-gradient(to bottom, #0b1b52, #2a62c4, #4f9eea)" }} data-sky-shot-scene-failed />;

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { sceneReplaced("crash"); }
  render() {
    if (this.state.failed) return <PlainSky />;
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
  const id = useId();
  return (
    <svg viewBox={`0 0 ${FULL_W} ${FULL_H}`} className={ROOT_GEAR_BOX} style={{ ...GEAR_FADE, opacity: 0 }} data-gear="saucer" aria-hidden>
      <defs>
        <linearGradient id={`${id}beam`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c8fff0" stopOpacity="0.6" />
          <stop offset="1" stopColor="#7dffd8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f7ff" />
          <stop offset="0.55" stopColor="#c4cbd9" />
          <stop offset="1" stopColor="#7d859a" />
        </linearGradient>
        <linearGradient id={`${id}belly`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5d6578" />
          <stop offset="1" stopColor="#2c3140" />
        </linearGradient>
        <radialGradient id={`${id}deck`} cx="0.42" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d3d9e6" />
        </radialGradient>
        <radialGradient id={`${id}glow`}>
          <stop offset="0" stopColor="#eafff8" />
          <stop offset="0.5" stopColor="#7dffd8" stopOpacity="0.8" />
          <stop offset="1" stopColor="#7dffd8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* The tractor beam: a soft cone fading out, with rings travelling down it. */}
      <path d="M178 884 L318 884 L400 1090 L96 1090 Z" fill={`url(#${id}beam)`} />
      {[930, 985, 1040].map((y, i) => (
        <ellipse key={y} cx="248" cy={y} rx={92 + i * 40} ry={10 + i * 4} fill="none" stroke="#c8fff0" strokeWidth="3" opacity={0.45 - i * 0.12} />
      ))}
      {/* Belly, its glowing emitter, the rim and the deck the player stands on. */}
      <ellipse cx="248" cy="866" rx="200" ry="40" fill={`url(#${id}belly)`} />
      <ellipse cx="248" cy="884" rx="96" ry="22" fill={`url(#${id}glow)`} />
      <ellipse cx="248" cy="878" rx="56" ry="12" fill="#eafff8" />
      <ellipse cx="248" cy="846" rx="252" ry="44" fill={`url(#${id}rim)`} />
      <ellipse cx="248" cy="834" rx="246" ry="36" fill="#e6eaf2" />
      <ellipse cx="248" cy="828" rx="176" ry="22" fill={`url(#${id}deck)`} stroke="#b8c0cf" strokeWidth="3" />
      <path d="M40 840 Q120 812 220 808" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
      {SAUCER_LIGHTS.map((x, i) => (
        <g key={x} data-gear-light>
          <circle cx={x} cy={856 + Math.sin((i / 6) * Math.PI) * 12} r="20" fill="#ffd24a" opacity="0.3" />
          <circle cx={x} cy={856 + Math.sin((i / 6) * Math.PI) * 12} r="9" fill="#fff3c4" />
        </g>
      ))}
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

const UNDERLAY = <BackGearArt />;
const OVERLAY = <HeadGearArt />;

const GEAR_PARTS = ["pack", "balloon", "wings", "goggles", "scarf", "helmet", "saucer", "boosters", "rocket", "suit", "flag"] as const;
type GearPart = (typeof GEAR_PARTS)[number];
interface GearEls {
  parts: Record<GearPart, SVGElement | null>; flames: SVGElement[]; flameFills: SVGElement[]; scarf: SVGElement | null; wings: SVGElement[];
  lights: SVGElement[]; balloon: SVGElement | null; burner: SVGElement | null; flagDrop: SVGElement | null; root: HTMLElement; shown: string;
}
const findGear = (root: HTMLElement): GearEls => {
  const all = (selector: string) => [...root.querySelectorAll<SVGElement>(selector)];
  return {
    parts: Object.fromEntries(GEAR_PARTS.map((part) => [part, root.querySelector<SVGElement>(`[data-gear="${part}"]`)])) as Record<GearPart, SVGElement | null>,
    flames: all("[data-gear-flame]"), flameFills: all("[data-gear-flame-outer]"), scarf: root.querySelector<SVGElement>("[data-gear-scarf]"), wings: all("[data-gear-wing]"),
    lights: all("[data-gear-light]"), balloon: root.querySelector<SVGElement>("[data-gear-balloon]"), burner: root.querySelector<SVGElement>("[data-gear-burner]"),
    flagDrop: root.querySelector<SVGElement>("[data-gear-flag-drop]"), root, shown: "",
  };
};

/** Dress the avatar for this frame: what shows fades by CSS, what burns, flaps, blinks and orbits is set here. */
function applyGear(els: GearEls, gear: FigureGear) {
  const flying = gear.air > 0.05;
  const level = flying ? gear.level : 0;
  const shown = `${flying ? 1 : 0}:${level}:${gear.landed ? 1 : 0}`;
  if (els.shown !== shown) {
    els.shown = shown;
    const moon = level >= MOON_LEVEL;
    const on: Record<GearPart, boolean> = {
      pack: flying, goggles: level >= 1 && level < 4, scarf: level >= 1 && level < 4, balloon: level === BALLOON_LEVEL, wings: level >= 3 && level < ROCKET_LEVEL,
      helmet: level >= 4, saucer: level >= SAUCER_LEVEL && level < ROCKET_LEVEL, boosters: level === BOOSTER_LEVEL, rocket: level === ROCKET_LEVEL, suit: moon, flag: moon && !!gear.landed,
    };
    for (const part of GEAR_PARTS) { const el = els.parts[part]; if (el) el.style.opacity = on[part] ? "1" : "0"; }
    // The flag is planted: its pole drops into the dust.
    if (els.flagDrop) els.flagDrop.style.transform = moon && gear.landed ? "translateY(0px)" : "translateY(-420px)";
    // The shirt goes white under the suit.
    for (const img of els.root.querySelectorAll<HTMLImageElement>('[data-avatar-slot="jersey"] img')) img.style.filter = moon ? SUIT_SHIRT_FILTER : "";
    // Above the air the burn runs blue.
    for (const fill of els.flameFills) fill.setAttribute("fill", level >= 4 ? "#4fc3ff" : "#ff7a1a");
  }
  const flag = els.parts.flag;
  if (flag) {
    const down = gear.landed && gear.hop ? `translateY(${gear.hop.toFixed(1)}px)` : "";
    if (flag.style.transform !== down) flag.style.transform = down;
  }
  if (!flying) return;
  const flicker = 0.12 * Math.sin(gear.now * 31) + 0.08 * Math.sin(gear.now * 47);
  // Standing on the Moon the jetpack is off (it burns on the way down onto it).
  const burn = gear.landed ? 0 : (0.42 + gear.thrust * 1.25 + flicker) * gear.air;
  for (const flame of els.flames) flame.style.transform = `scale(${(0.8 + gear.thrust * 0.3).toFixed(2)}, ${(burn === 0 ? 0 : Math.max(0.1, burn)).toFixed(2)})`;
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
export function SkyShotScene({ customization, seed, rest = 0, kick, cover = 0.45, celebrateFrom = CELEBRATE_FROM_CLIMB, intro = false, ball: ballPick, flag: flagPick, onAltitude, onApex, onContact, className }: {
  customization: AvatarCustomization | null;
  /** Picks the look of a player without a saved avatar. */
  seed: number;
  /** The score the run has banked before `kick`: the ball (and the avatar) wait at that height, and the kick climbs on from it. */
  rest?: number;
  kick: SkyShotKick | null;
  /** The share of the scene's height a panel covers from the bottom once a kick has landed: the avatar is framed above it. */
  cover?: number;
  /** How far a kick must climb (scene units) for a celebration: less where a run's points are scaled down. */
  celebrateFrom?: number;
  /** The lobby's framing: the avatar posed beside the title. Without it the ball is the centre of the picture. */
  intro?: boolean;
  /** A ball to show instead of yours (the dev lab). */
  ball?: BallStyle;
  /** A country to plant on the Moon instead of your profile's (the dev lab); null: none, ours goes up. */
  flag?: string | null;
  /** `progress`: 0 at the grass, 1 at the top of a perfect run. */
  onAltitude?: (metres: number, progress: number) => void;
  onApex?: (key: string) => void;
  /** The boot meets the ball. */
  onContact?: (key: string) => void;
  className?: string;
}) {
  const figure = useRef<{ root: HTMLDivElement | null; body: FullBodyEls | null; gear: GearEls | null }>({ root: null, body: null, gear: null });
  const trickBody = useRef<HTMLDivElement>(null);
  const trickBall = useRef<HTMLImageElement>(null);
  const keepRoot = useCallback((el: HTMLDivElement | null) => { figure.current.root = el; figure.current.gear = null; }, []);
  const keepBody = useCallback((els: FullBodyEls) => { figure.current.body = els; }, []);
  // On the Moon the legs are in the suit too (their colours are drawn by React; everything else is set per frame).
  const [suited, setSuited] = useState(false);
  const suitedNow = useRef(false);
  const onFigure = useCallback((pose: FullBodyPose, transform: string | null, gear: FigureGear, trick: CardFrame | null) => {
    const suit = gear.air > 0.05 && gear.level >= MOON_LEVEL;
    if (suit !== suitedNow.current) { suitedNow.current = suit; setSuited(suit); }
    const { root, body } = figure.current;
    if (body) applyFullBodyPose(body, pose);
    if (trickBody.current) trickBody.current.style.transform = trick ? `translate(${(trick.shift * ART_PX).toFixed(1)}px, ${(-trick.lift * ART_PX).toFixed(1)}px) rotate(${trick.tilt.toFixed(1)}deg)` : "";
    const b = trick?.ball;
    if (trickBall.current) {
      trickBall.current.style.display = b ? "" : "none";
      if (b) {
        trickBall.current.style.transform = `translate(${((b.x - BALL_R) * ART_PX).toFixed(1)}px, ${((b.y - BALL_R) * ART_PX).toFixed(1)}px) rotate(${b.rot.toFixed(0)}deg)`;
        trickBall.current.style.zIndex = b.behind ? "0" : "2";
        trickBall.current.style.opacity = b.opacity < 0.999 ? b.opacity.toFixed(2) : "";
      }
    }
    if (!root) return;
    applyGear((figure.current.gear ??= findGear(root)), gear);
    root.style.opacity = transform ? "1" : "0";
    if (transform) root.style.transform = transform;
  }, []);
  // Your equipped ball (the free classic one if you have none) and your ground (the standard bowl if you have none).
  const equipped = useMyCosmetics().ball;
  const ball: BallStyle = ballPick ?? (BALL_STYLES.some((b) => b.id === equipped) ? (equipped as BallStyle) : "classic");
  const home = useMyStadium().theme;
  const theme = home?.stadium ?? null;
  const country = useAuthStore((s) => s.user?.country ?? null);
  const flag = flagPick !== undefined ? flagPick : moonFlag(country);
  const look = customization ?? FALLBACK_AVATAR;
  const overlay = useMemo(() => <><SuitArt customization={look} flag={flag} style={{ ...GEAR_FADE, opacity: 0 }} />{OVERLAY}</>, [look, flag]);
  const [tier] = useState(initialTier);
  const in3D = useSupports3D() !== false;
  const spec = TIER_SPEC[tier === "2d" ? "low" : tier];
  const kit = useGroundKit(in3D && home && detailForTier(tier) !== "colors" ? home.id : null) ?? null;
  // The fans stop once the climb leaves them too small to see move (an old phone: as soon as the ball is up).
  const stadium = useMemo<StadiumStage>(() => ({ theme, kit, detail: detailForTier(tier), exterior: tier === "high", holdAbove: spec.crowd ? 40 : 12 }), [theme, kit, tier, spec.crowd]);
  // The lobby's freestyle, planned for this look's hair (headers meet the top of it).
  const headTop = headTopOf(customization ?? FALLBACK_AVATAR);
  const reduced = usePrefersReducedMotion();
  const tricks = useMemo(() => (reduced ? [] : FREESTYLE.map((id) => moveFor(id, headTop))), [reduced, headTop]);
  return (
    <div className={cn("overflow-hidden", className)}>
      {!in3D ? <PlainSky /> : <SceneBoundary>
      <Canvas
        shadows={spec.shadows ? { type: THREE.PCFShadowMap } : false}
        dpr={spec.dpr}
        camera={{ position: CAMERA_HOME.toArray(), fov: FOV, near: 0.1, far: 520 }}
        gl={{ antialias: spec.antialias, alpha: false, powerPreference: "high-performance" }}
        onCreated={({ camera }) => camera.lookAt(REST_LOOK_X, LOOK_HOME.y, 0)}
      >
        <SceneSignal quality={tier} />
        <Suspense fallback={null}>
          <Stage onFigure={onFigure} rest={rest} kick={kick} cover={cover} celebrateFrom={celebrateFrom} intro={intro} ball={ball} stadium={stadium} tricks={tricks} onAltitude={onAltitude} onApex={onApex} onContact={onContact} />
        </Suspense>
      </Canvas>
      </SceneBoundary>}
      {/* The player's own avatar, as the app draws it everywhere (their skin, hair, shirt and everything they wear),
          beside the ball: placed, posed and dressed every frame by the scene. */}
      <div ref={keepRoot} hidden={!in3D} className="pointer-events-none absolute left-0 top-0 origin-top-left opacity-0 will-change-transform" style={{ width: FIGURE_W_PX }} data-sky-shot-avatar>
        <BoostersArt />
        <SaucerArt />
        <RocketArt />
        <FlagArt flag={flag} style={{ ...GEAR_FADE, opacity: 0 }} />
        {/* The lobby trick's ball, in the figure's own art units (behind or in front of the body, as the move says). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={trickBall} src={ballImage(ball)} onError={(e) => { const img = e.currentTarget; if (!img.dataset.fallback) { img.dataset.fallback = "1"; img.src = ballImage("classic"); } }} alt="" className="absolute left-0 top-0" style={{ display: "none", width: 2 * BALL_R * ART_PX, height: 2 * BALL_R * ART_PX }} />
        <div ref={trickBody} className="relative z-[1]" style={{ transformOrigin: `${PIVOT[0] * ART_PX}px ${PIVOT[1] * ART_PX}px` }}>
          <AvatarFullBody customization={look} seed={seed % 6} onEls={keepBody} movingArms="auto" style={{ width: "100%" }} upperUnderlay={UNDERLAY} upperOverlay={overlay} kit={suited ? SUIT_KIT : undefined} />
        </div>
      </div>
    </div>
  );
}
