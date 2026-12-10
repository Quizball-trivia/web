"use client";

/**
 * Sky Shot's 3D scene: the player's own footballer strikes the ball straight up and the camera rides with it, past
 * the stand, through the clouds and out to orbit. How high is decided before the kick (the answer's rarity tier); the
 * scene only plays it. Everything here is drawn from primitives: the only downloads are the shared footballer and ball.
 */

import { Component, Suspense, useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { MocapTaker } from "@/features/mini-games/components/MocapTaker";
import { useMatchBallGeometry, useMatchBallTexture, usePitchTurf } from "@/features/mini-games/components/footballVisuals";
import { dressJersey, player3DLook, removeShirtNumber } from "@/features/zone-match/zoneMatch3d.player";
import type { AvatarCustomization } from "@/types/game";
import { flightOf, metresAt, type BallSkin } from "./skyShot.logic";

const BALL_RADIUS = 0.13;
/** The taker's boot meets the ball this long after the kick starts (MocapTaker retimes its strike to it). */
const KICK_LEAD_S = 0.45;
/** The taker stands turned towards the camera's right, so the strike reads side-on. */
const TAKER_TURN = -2.214;
const CAMERA_HOME = new THREE.Vector3(0.5, 1.55, 6.4);
const LOOK_HOME = new THREE.Vector3(0, 0.95, 0);

/** The sky's colour by camera height (scene units): afternoon blue at the grass, black above the air. */
const SKY_STOPS: ReadonlyArray<readonly [number, string]> = [
  [0, "#3f8fe0"], [20, "#3a84dc"], [40, "#2a62c4"], [58, "#132a6b"], [76, "#070d2a"], [96, "#02030b"],
];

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
const flightSeconds = (y: number) => 1.0 + y * 0.026;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

function Sky() {
  const background = useRef<THREE.Color>(null);
  const colours = useMemo(() => SKY_STOPS.map(([y, hex]) => [y, new THREE.Color(hex)] as const), []);
  useFrame(({ camera }) => {
    if (!background.current) return;
    const y = camera.position.y;
    let i = 1;
    while (i < colours.length - 1 && y > colours[i][0]) i += 1;
    const [lowY, low] = colours[i - 1];
    const [highY, high] = colours[i];
    background.current.copy(low).lerp(high, THREE.MathUtils.clamp((y - lowY) / (highY - lowY), 0, 1));
  });
  return <color ref={background} attach="background" args={[SKY_STOPS[0][1]]} />;
}

function Ground() {
  const turf = usePitchTurf(10, 10);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial map={turf.map} bumpMap={turf.bumpMap} bumpScale={0.02} roughness={0.95} />
      </mesh>
      {/* The stand: a bowl around the pitch, with a lit rim for the ball to clear. */}
      <mesh position={[0, 3.5, 0]}>
        <cylinderGeometry args={[27, 23, 7, 48, 1, true]} />
        <meshStandardMaterial color="#1c2c4a" roughness={0.9} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 7, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[27, 0.12, 8, 64]} />
        <meshBasicMaterial color="#f4f7ff" />
      </mesh>
      {[[-17, -17], [17, -17], [-19, 12], [19, 12]].map(([x, z]) => (
        <group key={`${x}:${z}`} position={[x, 0, z]}>
          <mesh position={[0, 6.5, 0]}>
            <boxGeometry args={[0.28, 13, 0.28]} />
            <meshStandardMaterial color="#6d7890" roughness={0.6} />
          </mesh>
          <mesh position={[0, 13.3, 0]}>
            <boxGeometry args={[2.4, 1.2, 0.3]} />
            <meshBasicMaterial color="#fffbe6" />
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
      <meshStandardMaterial color="#ffffff" emissive="#dfe9f7" emissiveIntensity={0.55} roughness={1} transparent opacity={0.94} />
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
  useFrame((_, dt) => { if (satellite.current) satellite.current.rotation.y += dt * 0.35; });
  return (
    <group>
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

function Stage({ customization, seed, kick, skin, onAltitude, onApex }: {
  customization: AvatarCustomization | null; seed: number; kick: SkyShotKick | null; skin: BallSkin;
  onAltitude?: (metres: number) => void; onApex?: (key: string) => void;
}) {
  const ballTexture = useMatchBallTexture();
  const ballGeometry = useMatchBallGeometry(BALL_RADIUS);
  const ball = useRef<THREE.Mesh>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.PointLight>(null);
  const timeline = useRef<{ start: number | null }>({ start: null });
  const playing = useRef<{ key: string; height: number; apexSent: boolean } | null>(null);
  const lookAt = useRef(LOOK_HOME.clone());
  const handlers = useRef({ onAltitude, onApex });
  useEffect(() => { handlers.current = { onAltitude, onApex }; });
  const lastMetres = useRef(-1);

  const dressed = useMemo(() => player3DLook(customization, seed), [customization, seed]);
  const jerseyUrl = dressed.jerseyUrl;
  const onBuilt = useCallback((obj: THREE.Object3D) => {
    removeShirtNumber(obj);
    // The art loads first; a failed load leaves the plain shirt.
    if (jerseyUrl) void dressJersey(obj, jerseyUrl).catch(() => undefined);
  }, [jerseyUrl]);

  useFrame(({ clock, camera }, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const now = clock.elapsedTime;
    // A new kick starts the taker's strike; no kick puts the ball back on its spot.
    if (kick && playing.current?.key !== kick.key) {
      playing.current = { key: kick.key, height: flightOf(kick.tier).y, apexSent: false };
      timeline.current.start = now;
    } else if (!kick && playing.current) {
      playing.current = null;
      timeline.current.start = null;
    }

    let y = 0;
    const run = playing.current;
    const start = timeline.current.start;
    if (run && start !== null) {
      const t = now - start - KICK_LEAD_S;
      const duration = flightSeconds(run.height);
      if (t > 0) {
        y = run.height * easeOut(Math.min(1, t / duration));
        // At the top the ball hangs, drifting a little, until the next kick is called.
        if (t >= duration) {
          y += (1 - Math.cos((t - duration) * 1.6)) * Math.min(0.2, run.height * 0.02);
          if (!run.apexSent) { run.apexSent = true; handlers.current.onApex?.(run.key); }
        }
      }
    }
    if (ball.current) {
      ball.current.position.set(0, BALL_RADIUS + y, 0);
      // Not to scale either: the ball grows as the camera pulls back, so it stays the thing to watch.
      ball.current.scale.setScalar(1 + Math.min(1.5, y * 0.07));
      if (y > 0.01) { ball.current.rotation.x -= dt * 9; ball.current.rotation.z += dt * 2.2; }
    }
    if (glow.current) glow.current.position.set(0, BALL_RADIUS + y, 0.4);
    if (shadow.current) {
      const material = shadow.current.material as THREE.MeshBasicMaterial;
      material.opacity = 0.32 * Math.max(0, 1 - y / 4);
    }
    // The counter stops at the kick's own height: the hang at the top is not more altitude.
    const metres = Math.round(metresAt(run ? Math.min(y, run.height) : y));
    if (metres !== lastMetres.current) { lastMetres.current = metres; handlers.current.onAltitude?.(metres); }

    // The camera rides a little above the ball and pulls back as the ground falls away.
    const up = Math.max(0, y - 0.6);
    const targetY = CAMERA_HOME.y + up;
    const targetZ = CAMERA_HOME.z + Math.min(3.2, up * 0.14);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, CAMERA_HOME.x, 4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, up > 0 ? 9 : 3.2, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 4, dt);
    lookAt.current.y = THREE.MathUtils.damp(lookAt.current.y, LOOK_HOME.y + Math.max(0, y - 0.3), up > 0 ? 10 : 3.6, dt);
    camera.lookAt(lookAt.current);
  });

  return (
    <>
      <Sky />
      <hemisphereLight args={["#dcecff", "#2b5a3a", 1.15]} />
      <directionalLight position={[6, 14, 9]} intensity={2.2} color="#fff6dc" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-normalBias={0.025} />
      <Ground />
      <Clouds />
      <Stars />
      <Landmarks />
      <group rotation={[0, TAKER_TURN, 0]}>
        <MocapTaker
          tl={timeline}
          ball={[0, BALL_RADIUS, 0]}
          aimX={0}
          id="sky-shot"
          number={10}
          kit={dressed.kit.shirt}
          shorts={dressed.kit.shorts}
          socks={dressed.kit.socks ?? dressed.kit.shorts}
          skin={dressed.look.skin ?? "#c98f64"}
          accent={dressed.kit.accent}
          hairColor={dressed.look.hairColor ?? "#24170f"}
          hairStyle={dressed.look.hairStyle ?? null}
          beard={dressed.look.beard ?? false}
          onBuilt={onBuilt}
        />
      </group>
      <mesh ref={ball} geometry={ballGeometry} position={[0, BALL_RADIUS, 0]} castShadow>
        <meshStandardMaterial map={ballTexture} color={skin.tint} emissive={skin.glow} emissiveIntensity={skin.id === "match" ? 0 : 0.35} roughness={0.48} metalness={skin.id === "gold" ? 0.45 : 0.03} />
      </mesh>
      {skin.id !== "match" && <pointLight ref={glow} color={skin.glow} intensity={2.4} distance={5} />}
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
export function SkyShotScene({ customization, seed, kick, skin, onAltitude, onApex, className }: {
  customization: AvatarCustomization | null;
  /** Picks the look of a player without a saved avatar. */
  seed: number;
  kick: SkyShotKick | null;
  skin: BallSkin;
  onAltitude?: (metres: number) => void;
  onApex?: (key: string) => void;
  className?: string;
}) {
  return (
    <div className={className}>
      <SceneBoundary>
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 1.5]}
        camera={{ position: CAMERA_HOME.toArray(), fov: 42, near: 0.1, far: 260 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        onCreated={({ camera }) => camera.lookAt(LOOK_HOME)}
      >
        <Suspense fallback={null}>
          <Stage customization={customization} seed={seed} kick={kick} skin={skin} onAltitude={onAltitude} onApex={onApex} />
        </Suspense>
      </Canvas>
      </SceneBoundary>
    </div>
  );
}
