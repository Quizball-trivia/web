'use client';

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BOARD, BOARD_NUMBERS, BOUNCE_S, FLIGHT_S, bouncePoint, cameraPush, dartLanding, flightPoint, stagedDarts, stickWobble, type DartFate, type Vec3 } from './d501.stage';
import type { Dart } from './d501.view';
import { SceneSignal } from '@/lib/graphics/SceneSignal';

/**
 * The oche in 3D: a lit dartboard on the wall with the leg's darts in it. A new dart is thrown from beside the camera,
 * which leans in after it; it sticks and shivers, catches the wire and drops, or misses into the surround. A checkout
 * lights the ring gold and throws confetti off the bull.
 */

/** What the scene reads every frame; the stage writes it. */
export interface D501SceneState {
  darts: readonly Dart[];
  /** The colour of a seat's flights. */
  tone: (seat: number) => string;
  /** The light ring round the board at rest. */
  ring: string;
  /** A seat's ring colour: the ring keeps the thrower's colour until their dart's flash is over. */
  ringOf?: (seat: number) => string;
  /** The board sits to the left, leaving the right of the picture for the score. */
  side: boolean;
}

const FOV = 30;
const HALF = Math.tan((FOV * Math.PI) / 360);
/** Half the height the camera always keeps in view: the board and its surround. */
const FIT = 1.36;
const FIT_CLOSE = 1.12;
const SURFACE_Z = 0.05;
/** The camera looks up at the board from below its centre, so it aims a little low to keep the whole face in. */
const LOOK_Y = -0.06;
const GOLD = '#FFE500';
const RED = '#FF6B6B';
const SPARKS = 80;
/** Darts are drawn larger than life so they read on a phone. */
const DART_SCALE = 1.45;

export function boardTexture(): THREE.CanvasTexture {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (!g) return texture;
  const c = S / 2;
  const R = S / 2;
  const edge = (i: number) => -Math.PI / 2 + ((i - 0.5) / 20) * Math.PI * 2;
  const band = (i: number, r0: number, r1: number, fill: string) => {
    g.beginPath();
    g.arc(c, c, r1 * R, edge(i), edge(i + 1));
    g.arc(c, c, r0 * R, edge(i + 1), edge(i), true);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };
  g.fillStyle = '#0b1014';
  g.beginPath();
  g.arc(c, c, R, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 20; i += 1) {
    const dark = i % 2 === 0;
    band(i, BOARD.outerBull, BOARD.double, dark ? '#141b22' : '#d6cbae');
    band(i, BOARD.trebleIn, BOARD.treble, dark ? '#38B60E' : '#1645FF');
    band(i, BOARD.doubleIn, BOARD.double, dark ? '#38B60E' : '#1645FF');
  }
  g.fillStyle = '#38B60E';
  g.beginPath();
  g.arc(c, c, BOARD.outerBull * R, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = GOLD;
  g.beginPath();
  g.arc(c, c, BOARD.bull * R, 0, Math.PI * 2);
  g.fill();
  // The wire.
  g.strokeStyle = 'rgba(214, 219, 228, 0.8)';
  g.lineWidth = 2.5;
  for (const r of [BOARD.bull, BOARD.outerBull, BOARD.trebleIn, BOARD.treble, BOARD.doubleIn, BOARD.double]) {
    g.beginPath();
    g.arc(c, c, r * R, 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 20; i += 1) {
    g.beginPath();
    g.moveTo(c + Math.cos(edge(i)) * BOARD.outerBull * R, c + Math.sin(edge(i)) * BOARD.outerBull * R);
    g.lineTo(c + Math.cos(edge(i)) * (BOARD.double + 0.02) * R, c + Math.sin(edge(i)) * (BOARD.double + 0.02) * R);
    g.stroke();
  }
  g.fillStyle = '#f4f4f4';
  g.font = '800 62px Poppins, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  BOARD_NUMBERS.forEach((n, i) => {
    const a = -Math.PI / 2 + (i / 20) * Math.PI * 2;
    g.save();
    g.translate(c + Math.cos(a) * BOARD.numbers * R, c + Math.sin(a) * BOARD.numbers * R);
    g.rotate(a + Math.PI / 2);
    g.fillText(String(n), 0, 0);
    g.restore();
  });
  texture.needsUpdate = true;
  return texture;
}

/** The pieces every dart is built from; one set for the scene. Darts point along +Z with the tip at the origin. */
function dartKit() {
  const tip = new THREE.ConeGeometry(0.007, 0.13, 10).rotateX(Math.PI / 2).translate(0, 0, -0.065);
  const barrel = new THREE.CylinderGeometry(0.017, 0.021, 0.17, 14).rotateX(Math.PI / 2).translate(0, 0, -0.215);
  const shaft = new THREE.CylinderGeometry(0.008, 0.008, 0.15, 8).rotateX(Math.PI / 2).translate(0, 0, -0.375);
  const fin = new THREE.Shape();
  fin.moveTo(0, 0.02);
  fin.lineTo(0.062, -0.035);
  fin.lineTo(0.062, -0.12);
  fin.lineTo(0, -0.15);
  fin.lineTo(-0.062, -0.12);
  fin.lineTo(-0.062, -0.035);
  fin.closePath();
  // Drawn in XY with the tail down the −Y axis; turned so the tail runs down −Z.
  const flightA = new THREE.ShapeGeometry(fin).rotateX(Math.PI / 2).translate(0, 0, -0.39);
  const flightB = flightA.clone().rotateZ(Math.PI / 2);
  const steel = new THREE.MeshStandardMaterial({ color: '#d9dde6', metalness: 0.9, roughness: 0.28 });
  const brass = new THREE.MeshStandardMaterial({ color: '#c9a44a', metalness: 0.85, roughness: 0.35 });
  const stem = new THREE.MeshStandardMaterial({ color: '#11161b', metalness: 0.3, roughness: 0.6 });
  const flights = new Map<string, THREE.MeshStandardMaterial>();
  const flightOf = (color: string) => {
    let m = flights.get(color);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.12, roughness: 0.6, side: THREE.DoubleSide });
      flights.set(color, m);
    }
    return m;
  };
  return {
    make(color: string) {
      const group = new THREE.Group();
      group.scale.setScalar(DART_SCALE);
      group.add(new THREE.Mesh(tip, steel), new THREE.Mesh(barrel, brass), new THREE.Mesh(shaft, stem), new THREE.Mesh(flightA, flightOf(color)), new THREE.Mesh(flightB, flightOf(color)));
      return group;
    },
    dispose() {
      for (const item of [tip, barrel, shaft, flightA, flightB, steel, brass, stem, ...flights.values()]) item.dispose();
    },
  };
}

interface Entry {
  group: THREE.Group;
  hit: Vec3;
  from: Vec3;
  fate: DartFate;
  /** Clock seconds when it left the hand; far in the past for a dart that was already there. */
  start: number;
  landed: boolean;
  checkout: boolean;
  label: string | null;
  yaw: number;
}

function Rig({ stage }: { stage: RefObject<D501SceneState> }) {
  const size = useThree((three) => three.size);
  const rig = useRef<THREE.Group>(null);
  const dartsRoot = useRef<THREE.Group>(null);
  const led = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.PointLight>(null);
  const lamp = useRef<THREE.SpotLight>(null);
  const popup = useRef<THREE.Sprite>(null);
  const points = useRef<THREE.Points>(null);

  const face = useMemo(() => boardTexture(), []);
  const kit = useMemo(() => dartKit(), []);
  const lampTarget = useMemo(() => new THREE.Object3D(), []);
  const label = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture };
  }, []);
  const sparks = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
    geometry.setDrawRange(0, 0);
    return { geometry, origin: new Float32Array(SPARKS * 3), velocity: new Float32Array(SPARKS * 3) };
  }, []);
  const live = useRef({
    seen: null as readonly Dart[] | null,
    primed: false,
    entries: new Map<number, Entry>(),
    throwAt: -100,
    throwCheckout: false,
    throwRing: null as string | null,
    focus: { x: 0, y: 0 },
    hitAt: -100,
    hitShake: 0,
    hitRecoil: false,
    flash: new THREE.Color('#ffffff'),
    flashHold: 0,
    burstAt: -100,
    burstLife: 0.5,
    popupAt: -100,
    popupFrom: { x: 0, y: 0 },
  });
  const tint = useMemo(() => ({ base: new THREE.Color(), mix: new THREE.Color(), one: new THREE.Color() }), []);

  useEffect(() => {
    const state = live.current;
    return () => {
      face.dispose();
      kit.dispose();
      label.texture.dispose();
      sparks.geometry.dispose();
      state.entries.clear();
    };
  }, [face, kit, label, sparks]);

  useFrame((three) => {
    const camera = three.camera as THREE.PerspectiveCamera;
    const now = three.clock.elapsedTime;
    const s = stage.current;
    const state = live.current;
    const root = dartsRoot.current;
    if (!root) return;

    const aspect = size.width / Math.max(1, size.height);
    // A wide strip (a room) has no score beside the board: it comes in until the board fills the height.
    const distance = Math.max((s.side ? FIT : FIT_CLOSE) / HALF, 1.2 / (HALF * aspect));
    const lookX = s.side ? Math.max(0, FIT * aspect - 1.5) : 0;
    const camX = lookX + 1.25 + Math.sin(now * 0.4) * 0.06;
    const camY = -0.75 + Math.sin(now * 0.31) * 0.04;

    // New darts are thrown; darts that are gone (a new leg) come out of the board.
    if (state.seen !== s.darts) {
      state.seen = s.darts;
      const staged = stagedDarts(s.darts);
      const keep = new Set(staged.map((d) => d.id));
      for (const [id, entry] of state.entries) {
        if (keep.has(id)) continue;
        root.remove(entry.group);
        state.entries.delete(id);
      }
      const fresh = staged.filter((d) => !state.entries.has(d.id));
      fresh.forEach((dart, index) => {
        const landing = dartLanding(dart);
        if (!landing) return;
        // Only the newest dart of an update is thrown; the rest (a resumed leg) are already in the board.
        const thrown = state.primed && index === fresh.length - 1;
        const group = kit.make(s.tone(dart.by));
        const hit = { x: landing.x, y: landing.y, z: landing.fate === 'wall' ? 0.0 : SURFACE_Z };
        const entry: Entry = {
          group,
          hit,
          from: { x: camX + 0.35, y: camY - 0.45, z: distance - 0.4 },
          fate: landing.fate,
          start: thrown ? now : -100,
          landed: !thrown,
          checkout: dart.verdict === 'checkout',
          label: landing.fate === 'wall' ? null : String(dart.stat ?? ''),
          yaw: (((dart.id * 37) % 9) - 4) * 0.03,
        };
        group.visible = thrown || landing.fate !== 'bounce';
        root.add(group);
        state.entries.set(dart.id, entry);
        if (thrown) {
          state.throwAt = now;
          state.throwCheckout = entry.checkout;
          state.throwRing = s.ringOf?.(dart.by) ?? null;
          state.focus = { x: hit.x, y: hit.y };
        }
      });
      state.primed = true;
    }

    for (const entry of state.entries.values()) {
      const t = now - entry.start;
      const { group, hit } = entry;
      if (t < FLIGHT_S) {
        const k = t / FLIGHT_S;
        const p = flightPoint(k, entry.from, hit);
        const ahead = flightPoint(k + 0.03, entry.from, hit);
        group.position.set(p.x, p.y, p.z);
        // Past the board the look-ahead point stops moving: keep the heading of the last stretch.
        if (k + 0.03 <= 1) group.lookAt(ahead.x, ahead.y, ahead.z);
        group.rotateZ(t * 16);
        continue;
      }
      if (!entry.landed) {
        entry.landed = true;
        state.hitAt = now;
        state.hitShake = entry.fate === 'bounce' ? 0.05 : entry.checkout ? 0.045 : 0.028;
        state.hitRecoil = entry.fate !== 'wall';
        state.flash.set(entry.checkout ? GOLD : entry.fate === 'bounce' ? RED : entry.fate === 'wall' ? '#9aa4ad' : '#ffffff');
        state.flashHold = entry.checkout ? 2.6 : 0;
        burst(sparks, hit, entry.checkout ? 'checkout' : entry.fate);
        state.burstAt = now;
        state.burstLife = entry.checkout ? 1.7 : 0.55;
        if (entry.label !== null && popup.current) {
          drawLabel(label.canvas, entry.fate === 'bounce' ? entry.label : `−${entry.label}`, entry.fate === 'bounce' ? RED : entry.checkout ? GOLD : '#ffffff', entry.fate === 'bounce');
          const map = (popup.current.material as THREE.SpriteMaterial).map;
          if (map) map.needsUpdate = true;
          state.popupAt = now;
          state.popupFrom = { x: Math.max(-0.75, Math.min(0.75, hit.x)), y: Math.min(0.55, hit.y) };
        }
      }
      const since = t - FLIGHT_S;
      if (entry.fate === 'bounce') {
        const p = bouncePoint(since, hit);
        group.position.set(p.x, p.y, p.z);
        group.rotation.set(since * 9, since * 4, since * 7);
        group.visible = since < BOUNCE_S;
        continue;
      }
      // Stuck in: tail up and towards the thrower, still swinging for a moment.
      group.position.set(hit.x, hit.y, hit.z);
      group.lookAt(hit.x - entry.yaw - 0.22, hit.y - 0.42 - stickWobble(since) * 1.6, hit.z - 1);
    }

    // The camera leans in on the dart, shakes on the hit and comes back.
    const sinceHit = now - state.hitAt;
    const push = cameraPush(now - state.throwAt, state.throwCheckout) * (state.throwCheckout ? 0.3 : 0.13);
    const shake = sinceHit >= 0 && sinceHit < 0.5 ? state.hitShake * Math.exp(-sinceHit * 9) : 0;
    camera.position.set(
      camX + (state.focus.x - camX) * push + Math.sin(sinceHit * 85) * shake,
      camY + (state.focus.y - camY) * push + Math.cos(sinceHit * 71) * shake,
      distance * (1 - push),
    );
    camera.lookAt(lookX + (state.focus.x - lookX) * push * 1.6, LOOK_Y + (state.focus.y - LOOK_Y) * push * 1.6, 0);

    // The board gives as a dart goes in.
    if (rig.current) rig.current.position.z = state.hitRecoil && sinceHit >= 0 && sinceHit < 0.6 ? -0.045 * Math.exp(-sinceHit * 8) * Math.cos(sinceHit * 26) : 0;

    // The light ring: the thrower's colour, flashing with the hit; gold and pulsing after a checkout.
    const flash = sinceHit < 0 ? 0 : Math.max(Math.exp(-sinceHit * 3.2), sinceHit < state.flashHold ? 0.65 + 0.35 * Math.sin(sinceHit * 11) : 0);
    // In a room the turn has already passed on by the time the dart lands: the ring stays the thrower's until the flash is over.
    const held = state.throwRing !== null && now - state.throwAt < FLIGHT_S + Math.max(1.3, state.flashHold);
    tint.base.set(held && state.throwRing ? state.throwRing : s.ring);
    tint.mix.copy(tint.base).lerp(state.flash, Math.min(1, flash));
    if (led.current) (led.current.material as THREE.MeshBasicMaterial).color.copy(tint.mix);
    if (glow.current) {
      glow.current.color.copy(tint.mix);
      glow.current.intensity = 5 + 9 * flash + Math.sin(now * 1.6) * 0.6;
    }
    if (lamp.current) lamp.current.intensity = 30 + 8 * Math.min(1, flash);

    // Sparks off the hit.
    const sinceBurst = now - state.burstAt;
    const cloud = points.current;
    if (cloud) {
      const alive = sinceBurst >= 0 && sinceBurst < state.burstLife;
      cloud.visible = alive;
      if (alive) {
        const position = sparks.geometry.getAttribute('position') as THREE.BufferAttribute;
        const count = sparks.geometry.drawRange.count;
        for (let i = 0; i < count; i += 1) {
          position.setXYZ(
            i,
            sparks.origin[i * 3] + sparks.velocity[i * 3] * sinceBurst,
            sparks.origin[i * 3 + 1] + sparks.velocity[i * 3 + 1] * sinceBurst - 2.6 * sinceBurst * sinceBurst,
            sparks.origin[i * 3 + 2] + sparks.velocity[i * 3 + 2] * sinceBurst,
          );
        }
        position.needsUpdate = true;
        (cloud.material as THREE.PointsMaterial).opacity = 1 - (sinceBurst / state.burstLife) ** 2;
      }
    }

    // What came off, rising from the dart.
    const sprite = popup.current;
    if (sprite) {
      const sincePopup = now - state.popupAt;
      const showing = sincePopup >= 0 && sincePopup < 1.3;
      sprite.visible = showing;
      if (showing) {
        const k = sincePopup / 1.3;
        const rise = 1 - (1 - k) * (1 - k);
        sprite.position.set(state.popupFrom.x, state.popupFrom.y + 0.3 + rise * 0.4, 0.6);
        const pop = sincePopup < 0.15 ? 0.6 + (sincePopup / 0.15) * 0.5 : 1.1 - Math.min(0.1, (sincePopup - 0.15) * 0.5);
        sprite.scale.set(1.2 * pop, 0.6 * pop, 1);
        (sprite.material as THREE.SpriteMaterial).opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.4} />
      <primitive object={lampTarget} />
      <spotLight ref={(light) => { lamp.current = light; if (light) light.target = lampTarget; }} position={[0.3, 3.4, 4.2]} angle={0.42} penumbra={0.85} distance={12} intensity={30} color="#fff0d8" />
      <pointLight ref={glow} position={[0, 0, 0.9]} distance={6} intensity={5} />
      {/* A wash over the wall, so the board does not hang in the dark. */}
      <pointLight position={[2.6, 1.4, 2.4]} distance={9} intensity={10} color="#9fd8ff" />
      <pointLight position={[-2.6, -0.6, 2.4]} distance={9} intensity={6} color="#9fd8ff" />

      {/* The wall. */}
      <mesh position={[0, 0, -0.12]}>
        <planeGeometry args={[30, 16]} />
        <meshStandardMaterial color="#24505f" roughness={0.92} />
      </mesh>

      <group ref={rig}>
        {/* The surround a wild dart ends up in. */}
        <mesh position={[0, 0, -0.06]}>
          <circleGeometry args={[1.42, 64]} />
          <meshStandardMaterial color="#141a1f" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0, -0.05]}>
          <ringGeometry args={[1.4, 1.45, 64]} />
          <meshStandardMaterial color="#2a343c" roughness={0.6} metalness={0.4} />
        </mesh>
        {/* The board: its body and its face. */}
        <mesh rotation-x={Math.PI / 2} position={[0, 0, 0]}>
          <cylinderGeometry args={[1, 1, 0.09, 64]} />
          <meshStandardMaterial color="#090c0f" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.046]}>
          <circleGeometry args={[1, 96]} />
          <meshStandardMaterial map={face} roughness={0.88} />
        </mesh>
        {/* The light ring. */}
        <mesh ref={led} position={[0, 0, 0.0]}>
          <torusGeometry args={[1.075, 0.02, 10, 96]} />
          <meshBasicMaterial color="#38B60E" toneMapped={false} />
        </mesh>
        <group ref={dartsRoot} />
      </group>

      <points ref={points} visible={false} geometry={sparks.geometry}>
        <pointsMaterial size={0.06} vertexColors transparent depthWrite={false} toneMapped={false} />
      </points>
      <sprite ref={popup} visible={false} renderOrder={10}>
        <spriteMaterial map={label.texture} transparent depthTest={false} toneMapped={false} />
      </sprite>
    </>
  );
}

const SPARK_TONES = { stick: ['#f1e7cf', '#ffffff'], wall: ['#8d98a1', '#c9d0d6'], bounce: [RED, '#ffffff'], checkout: [GOLD, '#38B60E', '#ffffff', '#1645FF'] } as const;

/** Throw a handful of sparks off a hit: fibre off the board, or confetti off the bull for a checkout. */
function burst(sparks: { geometry: THREE.BufferGeometry; origin: Float32Array; velocity: Float32Array }, hit: Vec3, kind: DartFate | 'checkout') {
  const count = kind === 'checkout' ? SPARKS : kind === 'stick' ? 14 : 10;
  const speed = kind === 'checkout' ? 2.6 : 1.1;
  const tones = SPARK_TONES[kind];
  const color = sparks.geometry.getAttribute('color') as THREE.BufferAttribute;
  const tone = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const out = 0.25 + Math.random() * 0.75;
    const v = speed * (0.35 + Math.random() * 0.65);
    sparks.origin.set([hit.x, hit.y, hit.z + 0.03], i * 3);
    sparks.velocity.set([Math.cos(a) * v * out, Math.sin(a) * v * out + (kind === 'checkout' ? 0.9 : 0.2), v * (1.1 - out) * 0.9], i * 3);
    tone.set(tones[i % tones.length]);
    color.setXYZ(i, tone.r, tone.g, tone.b);
  }
  color.needsUpdate = true;
  sparks.geometry.setDrawRange(0, count);
}

function drawLabel(canvas: HTMLCanvasElement, text: string, color: string, struck: boolean) {
  const g = canvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.font = '900 150px Poppins, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 22;
  g.strokeStyle = 'rgba(4, 9, 12, 0.92)';
  g.strokeText(text, canvas.width / 2, canvas.height / 2 + 6);
  g.fillStyle = color;
  g.fillText(text, canvas.width / 2, canvas.height / 2 + 6);
  if (!struck) return;
  const half = g.measureText(text).width / 2 + 14;
  g.strokeStyle = color;
  g.lineWidth = 14;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(canvas.width / 2 - half, canvas.height / 2 + 16);
  g.lineTo(canvas.width / 2 + half, canvas.height / 2 - 8);
  g.stroke();
}

export default function D501Scene({ stage }: { stage: RefObject<D501SceneState> }) {
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, 1.75]}
      camera={{ position: [0.6, -0.28, 4.9], fov: FOV, near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#071013']} />
      <Rig stage={stage} />
      <SceneSignal />
    </Canvas>
  );
}
