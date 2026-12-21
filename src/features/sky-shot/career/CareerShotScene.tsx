"use client";
/* eslint-disable react-hooks/immutability -- scene objects (fog, sky, lights, materials) are written every frame, outside React */

/**
 * Career Shot (prototype): Sky Shot played forward as a footballer's career. The camera stands behind the player's own
 * avatar; each kick sends the ball on down the road into the next chapter, and the avatar jogs in to take the next one
 * from where it stopped. It gets later on the way: a sunny street cage, the academy's training ground, the reserves'
 * bench in the afternoon, the debut at dusk, then floodlit nights for the big move, a Champions night and the World Cup
 * final. A perfect run carries the ball into the Golden Ball gala, where the Golden Ball rises beside you.
 */

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useMatchBallGeometry, useMatchBallTexture } from "@/features/mini-games/components/footballVisuals";
import { useMyCosmetics } from "@/features/play-redesign/cosmetics/quizMatchItems";
import { BALL_STYLES, ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { celebratePose, FULL_GROUND, FULL_H, FULL_W, idlePose, strikePose, type FullBodyPose } from "@/features/zone-match/zoneMatch.fullBody";
import type { AvatarCustomization } from "@/types/game";
import { cn } from "@/lib/utils";
import { crowdClock, nightness, useFanAtlas } from "./careerParts";
import { arcHeight, flightSeconds, GOAL_Z, MAX_SCORE, VENUES, venueAt, zOfScore } from "./careerShot.logic";
import { World } from "./careerVenues";

export interface CareerKick { key: string; points: number }

const BALL_RADIUS = 0.13;
const KICK_LEAD_S = 0.45;
const STRIKE_CONTACT = 0.8;
const STRIKE_END = 1.5;
const FIGURE_X = -0.46;
const FIGURE_H = 2.0;
const FIGURE_W_PX = 200;
const FIGURE_H_PX = FIGURE_W_PX * (FULL_H / FULL_W);
const JOG_S = 0.8;
const BOUNCE_S = 0.85;
const CELEBRATE_FROM = 60;
const FALLBACK_AVATAR: AvatarCustomization = { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" };

/* ── time of day along the road ── */

/** Per ground, nearest first: sky at the horizon and overhead, the sun, and how dark it is. */
const LIGHTING = [
  { horizon: "#c4e4ff", zenith: "#4d95ea", sun: 2.4, sunColor: "#fff3dc", night: 0 },
  { horizon: "#d2e6ff", zenith: "#5a98e6", sun: 2.3, sunColor: "#fff0d4", night: 0 },
  { horizon: "#ffd6a0", zenith: "#5b80d6", sun: 2.0, sunColor: "#ffd9a8", night: 0.1 },
  { horizon: "#ffab78", zenith: "#4058b6", sun: 1.6, sunColor: "#ffbf86", night: 0.3 },
  { horizon: "#ff8a5c", zenith: "#29308a", sun: 1.0, sunColor: "#ff9e6a", night: 0.55 },
  { horizon: "#283070", zenith: "#060a24", sun: 0.25, sunColor: "#8fa6ff", night: 1 },
  { horizon: "#3a1f66", zenith: "#07041a", sun: 0.2, sunColor: "#b38bff", night: 1 },
  // The gala: indoors at night, warm light from the stage.
  { horizon: "#1c1030", zenith: "#04020c", sun: 0.3, sunColor: "#ffd9a0", night: 1 },
].map((l) => ({ ...l, horizon: new THREE.Color(l.horizon), zenith: new THREE.Color(l.zenith), sunColor: new THREE.Color(l.sunColor) }));

/** Which ground the camera is at, as a fraction between centre spots. */
function roadIndex(z: number): number {
  if (z >= VENUES[0].z) return 0;
  for (let i = 1; i < VENUES.length; i += 1) {
    if (z >= VENUES[i].z) return i - 1 + (VENUES[i - 1].z - z) / (VENUES[i - 1].z - VENUES[i].z);
  }
  return VENUES.length - 1;
}

const SKY_VERTEX = "varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const SKY_FRAGMENT = "uniform vec3 uHorizon; uniform vec3 uZenith; varying vec3 vDir; void main() { float h = smoothstep(-0.05, 0.55, vDir.y); gl_FragColor = vec4(mix(uHorizon, uZenith, h), 1.0); }";

function Atmosphere({ sun, hemi, fill }: { sun: React.RefObject<THREE.DirectionalLight | null>; hemi: React.RefObject<THREE.HemisphereLight | null>; fill: React.RefObject<THREE.DirectionalLight | null> }) {
  const sky = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(() => ({ uHorizon: { value: new THREE.Color() }, uZenith: { value: new THREE.Color() } }), []);
  const scene = useThree((s) => s.scene);
  const fog = useMemo(() => new THREE.Fog("#c4e4ff", 70, 300), []);
  useEffect(() => {
    scene.fog = fog;
    return () => { scene.fog = null; };
  }, [scene, fog]);
  useFrame(({ camera }) => {
    const r = roadIndex(camera.position.z - 6);
    const i = Math.min(LIGHTING.length - 2, Math.floor(r));
    const k = THREE.MathUtils.clamp(r - i, 0, 1);
    const a = LIGHTING[i];
    const b = LIGHTING[i + 1];
    uniforms.uHorizon.value.copy(a.horizon).lerp(b.horizon, k);
    uniforms.uZenith.value.copy(a.zenith).lerp(b.zenith, k);
    fog.color.copy(uniforms.uHorizon.value);
    const night = THREE.MathUtils.lerp(a.night, b.night, k);
    nightness.value = night;
    fog.near = 70 - night * 10;
    fog.far = 300 - night * 40;
    if (sky.current) sky.current.position.copy(camera.position);
    if (sun.current) { sun.current.intensity = THREE.MathUtils.lerp(a.sun, b.sun, k); sun.current.color.copy(a.sunColor).lerp(b.sunColor, k); }
    if (hemi.current) hemi.current.intensity = 1.05 - night * 0.55;
    if (fill.current) fill.current.intensity = 0.4 + night * 1.5;
  });
  return (
    <mesh ref={sky} renderOrder={-1}>
      <sphereGeometry args={[480, 32, 16]} />
      <shaderMaterial vertexShader={SKY_VERTEX} fragmentShader={SKY_FRAGMENT} uniforms={uniforms} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  );
}

/* ── the ball ── */

function BallSprite({ style }: { style: BallStyle }) {
  const loaded = useLoader(THREE.TextureLoader, ballImage(style));
  const texture = useMemo(() => {
    const t = loaded.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [loaded]);
  useEffect(() => () => texture.dispose(), [texture]);
  const sprite = useRef<THREE.Sprite>(null);
  useFrame(() => {
    const parent = sprite.current?.parent;
    if (sprite.current && parent) sprite.current.material.rotation = parent.rotation.x;
  });
  return (
    <sprite ref={sprite} scale={[BALL_RADIUS * 2.1, BALL_RADIUS * 2.1, 1]}>
      <spriteMaterial map={texture} />
    </sprite>
  );
}

interface Run { key: string; points: number; from: number; to: number; height: number; duration: number; start: number; miss: boolean; landedSent: boolean; venueSent: boolean }

function Stage({ rest, kick, ball: ballStyle, onFigure, onVenue, onLanded, onWin }: {
  rest: number;
  kick: CareerKick | null;
  ball: BallStyle;
  onFigure: (pose: FullBodyPose, transform: string | null) => void;
  onVenue?: (index: number) => void;
  onLanded?: (key: string) => void;
  onWin?: () => void;
}) {
  const atlas = useFanAtlas();
  const ballTexture = useMatchBallTexture();
  const ballGeometry = useMatchBallGeometry(BALL_RADIUS);
  const ball = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const run = useRef<Run | null>(null);
  const state = useRef({ z: zOfScore(rest), y: 0, figureZ: zOfScore(rest), figureX: FIGURE_X, jogFrom: -1, celebrateUntil: -1, venue: -1, won: false, camZ: zOfScore(rest) + 5.4 });
  const look = useRef(new THREE.Vector3(0, 1, zOfScore(rest) - 6));
  const handlers = useRef({ onVenue, onLanded, onWin });
  useEffect(() => { handlers.current = { onVenue, onLanded, onWin }; });
  const wonRef = useRef(rest >= MAX_SCORE);
  const [winKey, setWinKey] = useState<string | null>(null);
  const wonShown = rest >= MAX_SCORE || (kick !== null && winKey === kick.key);
  const scratch = useMemo(() => ({ foot: new THREE.Vector3(), side: new THREE.Vector3(), right: new THREE.Vector3() }), []);
  const camZ = useCallback(() => state.current.camZ, []);
  const visibleFrom = useCallback((z: number, reach: number) => z - reach < camZ() + 12 && z + reach > camZ() - 280, [camZ]);

  useFrame(({ clock, camera, size }, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const now = clock.elapsedTime;
    crowdClock.value = now;
    const s = state.current;
    const restZ = zOfScore(rest);

    if (kick && run.current?.key !== kick.key) {
      const to = zOfScore(rest + kick.points);
      const distance = Math.abs(to - restZ);
      const shot = rest + kick.points >= MAX_SCORE;
      run.current = { key: kick.key, points: kick.points, from: restZ, to, height: kick.points <= 0 ? 0.6 : shot ? 2.1 : arcHeight(distance), duration: kick.points <= 0 ? 0.9 : flightSeconds(distance) * (shot ? 0.75 : 1), start: now, miss: kick.points <= 0, landedSent: false, venueSent: false };
      s.figureZ = restZ;
      s.figureX = FIGURE_X;
      s.jogFrom = -1;
    } else if (!kick && run.current) run.current = null;

    const r = run.current;
    let y = 0;
    let z = s.z;
    let flying = false;
    let sinceStart = -1;
    if (r) {
      sinceStart = now - r.start;
      const t = sinceStart - KICK_LEAD_S;
      z = r.from;
      if (t > 0) {
        const p = Math.min(1, t / r.duration);
        if (r.miss) y = r.height * Math.sin(Math.PI * p);
        else {
          z = r.from + (r.to - r.from) * p;
          y = 4 * r.height * p * (1 - p);
          flying = p < 1;
          // Two small bounces where it comes down (none in the net).
          const after = t - r.duration;
          if (after > 0 && r.to !== GOAL_Z) {
            const h1 = Math.min(1.1, r.height * 0.07);
            if (after < 0.5) y = h1 * Math.sin(Math.PI * (after / 0.5));
            else if (after < 0.8) y = h1 * 0.35 * Math.sin(Math.PI * ((after - 0.5) / 0.3));
          }
        }
        if (t >= r.duration + (r.miss ? 0 : BOUNCE_S) && !r.landedSent) {
          r.landedSent = true;
          if (!r.miss) {
            s.figureZ = r.to === GOAL_Z ? GOAL_Z + 8 : r.to;
            s.figureX = r.to === GOAL_Z ? -1.2 : FIGURE_X;
            s.jogFrom = now;
            if (r.points >= CELEBRATE_FROM || rest + r.points >= MAX_SCORE) s.celebrateUntil = now + (rest + r.points >= MAX_SCORE ? 1e9 : 2.6);
          }
          handlers.current.onLanded?.(r.key);
          if (rest + r.points >= MAX_SCORE && !wonRef.current) { wonRef.current = true; setWinKey(r.key); handlers.current.onWin?.(); }
        }
      }
    } else {
      // Between kicks the ball waits on its spot (a new starting point jumps straight there).
      z = Math.abs(s.z - restZ) > 4 ? restZ : THREE.MathUtils.damp(s.z, restZ, 5, dt);
      if (Math.abs(s.figureZ - restZ) > 0.01 && s.jogFrom < 0) { s.figureZ = restZ; s.figureX = FIGURE_X; }
      wonRef.current = rest >= MAX_SCORE;
    }
    s.z = z;
    s.y = y;

    const venue = venueAt(z);
    if (venue !== s.venue && !flying) { s.venue = venue; handlers.current.onVenue?.(venue); }

    if (ball.current) {
      ball.current.position.set(0, BALL_RADIUS + y, z);
      ball.current.scale.setScalar(1 + Math.min(2.2, y * 0.08));
      if (flying || y > 0.02) ball.current.rotation.x -= dt * 12;
    }
    if (shadow.current) {
      shadow.current.position.set(0, 0.03, z);
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.35 * Math.max(0, 1 - y / 8);
    }
    if (sun.current) {
      sun.current.position.set(7, 12, z + 8);
      sun.current.target.position.set(0, 0, z);
      sun.current.target.updateMatrixWorld();
    }

    // Camera: chasing the ball in the air, standing behind the taker on the ground.
    const won = wonRef.current && (!r || r.landedSent);
    let target: THREE.Vector3;
    let lookTarget: THREE.Vector3;
    let rate = 3;
    if (flying) {
      target = new THREE.Vector3(0.9, y * 0.82 + 2.6, z + 7.5 + y * 0.12);
      lookTarget = new THREE.Vector3(0, y * 0.85 + 0.5, z - 9);
      rate = 6;
    } else if (won) {
      target = new THREE.Vector3(3.2, 2.4, GOAL_Z + 15);
      lookTarget = new THREE.Vector3(-1.6, 1.7, GOAL_Z + 6);
      rate = 2;
    } else {
      const baseZ = r && r.landedSent && !r.miss ? s.figureZ : z;
      target = new THREE.Vector3(1.15 + Math.sin(now * 0.35) * 0.25, 1.75, baseZ + 5.4);
      lookTarget = new THREE.Vector3(-0.25, 1.05, baseZ - 6);
      rate = r && !r.landedSent ? 4 : 2.6;
    }
    camera.position.x = THREE.MathUtils.damp(camera.position.x, target.x, rate, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, target.y, rate, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, target.z, rate, dt);
    look.current.x = THREE.MathUtils.damp(look.current.x, lookTarget.x, rate + 1, dt);
    look.current.y = THREE.MathUtils.damp(look.current.y, lookTarget.y, rate + 1, dt);
    look.current.z = THREE.MathUtils.damp(look.current.z, lookTarget.z, rate + 1, dt);
    camera.lookAt(look.current);
    camera.updateMatrixWorld();
    s.camZ = camera.position.z;

    // The avatar: strikes, then (after the ball has landed) jogs in from the side to stand by it again.
    const strikeClock = sinceStart * (STRIKE_CONTACT / KICK_LEAD_S);
    const striking = r !== null && sinceStart >= 0 && strikeClock < STRIKE_END && !r.landedSent;
    const jog = s.jogFrom >= 0 ? Math.min(1, (now - s.jogFrom) / JOG_S) : 1;
    const x = s.jogFrom >= 0 ? THREE.MathUtils.lerp(s.figureX - 3, s.figureX, 1 - (1 - jog) ** 2) : s.figureX;
    let lift = jog < 1 ? Math.abs(Math.sin(jog * Math.PI * 4)) * 0.12 : 0;
    let pose: FullBodyPose;
    if (striking) pose = strikePose(strikeClock);
    else if (now < s.celebrateUntil && jog >= 1) {
      pose = celebratePose(now);
      const beat = (now % 0.85) / 0.85;
      if (beat >= 0.25 && beat < 0.8) lift += Math.sin(((beat - 0.25) / 0.55) * Math.PI) * 0.32;
    } else pose = idlePose(now);
    // In flight the taker stays behind: off camera until the ball is down.
    const hidden = r !== null && !r.miss && sinceStart > KICK_LEAD_S + 0.6 && !r.landedSent;
    const foot = scratch.foot.set(x, lift, s.figureZ).project(camera);
    const fx = ((foot.x + 1) / 2) * size.width;
    const fy = ((1 - foot.y) / 2) * size.height;
    scratch.right.setFromMatrixColumn(camera.matrixWorld, 0);
    const side = scratch.side.set(x, lift, s.figureZ).add(scratch.right).project(camera);
    const pxPerUnit = Math.hypot(((side.x - foot.x) / 2) * size.width, ((side.y - foot.y) / 2) * size.height);
    const scale = (FIGURE_H * pxPerUnit) / FIGURE_H_PX;
    const gone = hidden || foot.z > 1 || fy - FIGURE_H_PX * scale > size.height || scale > 6;
    onFigure(pose, gone ? null : `translate3d(${(fx - (FIGURE_W_PX / 2) * scale).toFixed(1)}px, ${(fy - FIGURE_H_PX * FULL_GROUND * scale).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`);
  });

  return (
    <>
      <Atmosphere sun={sun} hemi={hemi} fill={fill} />
      <hemisphereLight ref={hemi} args={["#dbe7ff", "#2f5a34", 1.0]} />
      <directionalLight ref={sun} position={[7, 12, 8]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-normalBias={0.03} />
      {/* The floodlights' cool fill, stronger as night falls. */}
      <directionalLight ref={fill} position={[-8, 14, -6]} intensity={0.4} color="#dfe8ff" />
      <World atlas={atlas} won={wonShown} visibleFrom={visibleFrom} />
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.2, 16]} />
        <meshBasicMaterial color="#05100a" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <group ref={ball}>
        {ballStyle === "classic" ? (
          <mesh geometry={ballGeometry} castShadow>
            <meshStandardMaterial map={ballTexture} roughness={0.48} metalness={0.03} />
          </mesh>
        ) : (
          <Suspense fallback={null}>
            <BallSprite style={ballStyle} />
          </Suspense>
        )}
      </group>
    </>
  );
}

/**
 * The scene alone, sized by its parent. `rest`: the points banked (the ball waits at that spot); `kick` plays once per
 * key from there. `onVenue` fires when the ball reaches a new ground, `onLanded` when a kick has come to rest, `onWin`
 * when a run reaches 700.
 */
export function CareerShotScene({ customization, seed, rest, kick, ball: ballPick, onVenue, onLanded, onWin, className }: {
  customization: AvatarCustomization | null;
  seed: number;
  rest: number;
  kick: CareerKick | null;
  ball?: BallStyle;
  onVenue?: (index: number) => void;
  onLanded?: (key: string) => void;
  onWin?: () => void;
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
  const equipped = useMyCosmetics().ball;
  const ball: BallStyle = ballPick ?? (BALL_STYLES.some((b) => b.id === equipped) ? (equipped as BallStyle) : "classic");
  const start = zOfScore(rest);
  return (
    <div className={cn("overflow-hidden", className)}>
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 1.5]}
        camera={{ position: [1.15, 1.75, start + 5.4], fov: 46, near: 0.1, far: 900 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        onCreated={({ camera }) => camera.lookAt(-0.25, 1.05, start - 6)}
      >
        <Suspense fallback={null}>
          <Stage rest={rest} kick={kick} ball={ball} onFigure={onFigure} onVenue={onVenue} onLanded={onLanded} onWin={onWin} />
        </Suspense>
      </Canvas>
      <div ref={keepRoot} className="pointer-events-none absolute left-0 top-0 origin-top-left opacity-0 will-change-transform" style={{ width: FIGURE_W_PX }} data-career-shot-avatar>
        <AvatarFullBody customization={customization ?? FALLBACK_AVATAR} seed={seed % 6} onEls={keepBody} style={{ width: "100%" }} />
      </div>
    </div>
  );
}
