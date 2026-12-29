'use client';

/** What each ground does when you score: paper from the stands, flares, phone lights, a glowing roof, or the roof
 * closing. One small thing per ground, over in a few seconds. */

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { glowTexture } from '../StadiumExterior';
import { inArt } from './fans';
import type { Ground } from './grounds';
import type { GroundLive } from './GroundShell';
import type { Seat } from './shape';
import { CORE_X, CORE_Z, noise, topOf } from './shape';

const FLARES = 16;
const WHITE = new THREE.Color('#ffffff');
const LIFE = `
  uniform float uTime; uniform float uOn; attribute vec4 aSeed; varying vec3 vCol; varying float vA; varying float vTurn;`;

/** Points moved in the shader; `kind` 0 paper, 1 phone lights, 2 flares and their smoke. */
function sparks(kind: 0 | 1 | 2, ground: Ground, seats: Seat[]): { geometry: THREE.BufferGeometry; vertex: string; add: boolean } {
  const n = kind === 0 ? 1500 : kind === 1 ? 900 : FLARES * 26;
  const pos = new Float32Array(n * 3);
  const seed = new Float32Array(n * 4);
  const col = new Float32Array(n * 3);
  const c = new THREE.Color();
  // Nothing may cover the city's name: lights skip its block, flares burn beside and under it.
  const open = seats.filter((s, i) => !inArt(ground, s, i));
  const named = open.length < seats.length;
  const seen = seats.filter((s) => s.nz < -0.2 && s.row.row > 2 && !(named && s.part === 'far')).sort((a, b) => a.x - b.x);
  const smoke = new THREE.Color(ground.shirts[0]).getHSL({ h: 0, s: 0, l: 0 }).s < 0.2 ? ground.accent : ground.shirts[0];
  for (let i = 0; i < n; i += 1) {
    const r = noise(i + 3);
    const at = kind === 2 ? seen[Math.floor(((i % FLARES) + 0.2 + 0.6 * noise(i % FLARES)) / FLARES * seen.length)] : open[Math.floor(r * open.length)];
    if (kind === 0) pos.set([(noise(i) - 0.5) * 2 * (CORE_X + 6), 9 + noise(i + 9) * 16, (noise(i + 5) - 0.62) * 2 * (CORE_Z + 6)], i * 3);
    else pos.set([at.x - Math.sin(-at.yaw) * 0.1, at.y + 1.15, at.z], i * 3);
    seed.set([noise(i + 1), noise(i + 2), noise(i + 4), i < FLARES ? 1 : 0], i * 4);
    if (kind === 0) c.set(i % 3 ? '#ffffff' : ground.shirts[i % ground.shirts.length]);
    else if (kind === 1) c.set('#eaf2ff');
    else if (i < FLARES) c.set('#ffe0c0');
    else c.set(smoke).lerp(WHITE, 0.12 + 0.3 * noise(i));
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const move = [
    // Paper: tumbles down, a little to the side.
    `float t = uTime * (1.6 + aSeed.x * 1.4) + aSeed.y * 24.0;
     p.y = mod(p.y - t, 24.0) + 0.2; p.x += sin(uTime * 1.7 + aSeed.x * 40.0) * 0.8; p.z += cos(uTime * 1.3 + aSeed.y * 30.0) * 0.6;
     vA = uOn; size = 0.3; vTurn = uTime * (2.0 + aSeed.z * 5.0) + aSeed.x * 9.0;`,
    `vA = uOn * step(aSeed.x * 0.9, uOn) * (0.65 + 0.35 * sin(uTime * 3.0 + aSeed.y * 40.0)); size = 1.7; p.x += sin(uTime * 2.2) * 0.18;`,
    `float a = fract(uTime * 0.28 + aSeed.y);
     if (aSeed.w > 0.5) { vA = uOn * (0.8 + 0.2 * sin(uTime * 31.0 + aSeed.x * 9.0)); size = 3.2; p.y += 0.6; }
     else { vA = uOn * 0.5 * (1.0 - a) * smoothstep(0.0, 0.12, a); size = 2.2 + a * 6.0; p.y += 0.8 + a * 6.5; p.x += (aSeed.z - 0.1) * a * 5.0; }`,
  ][kind];
  return { geometry, vertex: move, add: kind === 1 };
}

function Sparks({ kind, ground, seats, live, clock }: { kind: 0 | 1 | 2; ground: Ground; seats: Seat[]; live: RefObject<GroundLive>; clock: () => number }) {
  const made = useMemo(() => sparks(kind, ground, seats), [kind, ground, seats]);
  const map = useMemo(() => glowTexture(), []);
  const material = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: made.add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexColors: true,
    uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uMap: { value: map }, uScale: { value: 500 } },
    vertexShader: `${LIFE} uniform float uScale;
      void main() { vec3 p = position; float size = 1.0; vTurn = 0.0; ${made.vertex} vCol = color;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = min(size * uScale / -mv.z, ${kind === 0 ? '26.0' : '300.0'}); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vCol; varying float vA; varying float vTurn; uniform sampler2D uMap;
      void main() {
        // Paper turns as it falls: a slim rectangle, now wide, now on its edge.
        vec2 q = gl_PointCoord - 0.5; float cs = cos(vTurn * 0.4); float sn = sin(vTurn * 0.4); q = mat2(cs, sn, -sn, cs) * q;
        float a = ${kind === 0 ? 'step(abs(q.x), 0.34) * step(abs(q.y), 0.05 + 0.2 * abs(sin(vTurn)))' : 'texture2D(uMap, gl_PointCoord).a * texture2D(uMap, gl_PointCoord).r'}; gl_FragColor = vec4(vCol, a * vA); if (gl_FragColor.a < 0.01) discard;
        #include <colorspace_fragment>
      }`,
  }), [made, map, kind]);
  useEffect(() => () => {
    made.geometry.dispose();
    material.dispose();
  }, [made, material]);
  useEffect(() => () => map.dispose(), [map]);
  const points = useRef<THREE.Points>(null);
  useFrame(({ camera, size, gl }, delta) => {
    const p = points.current;
    if (!p) return;
    const u = (p.material as THREE.ShaderMaterial).uniforms;
    u.uTime.value = clock() % 1000;
    u.uOn.value = THREE.MathUtils.damp(u.uOn.value, live.current.party[0], live.current.party[0] ? 4 : 1.4, Math.min(delta, 0.1));
    u.uScale.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov) / 2));
    p.visible = u.uOn.value > 0.02;
    p.geometry.setDrawRange(0, live.current.slow ? Math.floor(made.geometry.getAttribute('position').count / 2) : Infinity);
  });
  return <points ref={points} geometry={made.geometry} material={material} frustumCulled={false} visible={false} />;
}

/** The roof slides shut over the pitch, from both sides. */
function Lid({ ground, live }: { ground: Ground; live: RefObject<GroundLive> }) {
  const { w, d, y } = useMemo(() => {
    const top = topOf(ground.sides.far);
    const roof = ground.roofs.far!;
    const inner = top.out + 1.2 - roof.reach;
    return { w: 2 * (CORE_X + inner) - 1, d: CORE_Z + inner - 0.4, y: top.y + roof.up + 1.2 + roof.climb + 0.7 };
  }, [ground]);
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [512, 256];
    const x = c.getContext('2d')!;
    x.fillStyle = '#dfe7ef';
    x.fillRect(0, 0, 512, 256);
    x.strokeStyle = '#8d99a6';
    x.lineWidth = 5;
    for (let i = 0; i <= 8; i += 1) x.strokeRect(i * 64, -4, 64, 264);
    x.lineWidth = 3;
    x.beginPath();
    for (let i = 0; i < 8; i += 1) for (let j = 0; j < 4; j += 1) {
      x.moveTo(i * 64, j * 64);
      x.lineTo(i * 64 + 64, j * 64 + 64);
      x.moveTo(i * 64 + 64, j * 64);
      x.lineTo(i * 64, j * 64 + 64);
    }
    x.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  const halves = useRef<(THREE.Mesh | null)[]>([]);
  const shut = useRef(0);
  useFrame((_, delta) => {
    const to = live.current.party[0];
    const step = Math.min(delta, 0.1) / (to ? 1.7 : 3.2);
    shut.current = to ? Math.min(1, shut.current + step) : Math.max(0, shut.current - step);
    const k = shut.current * shut.current * (3 - 2 * shut.current);
    halves.current.forEach((m, i) => {
      if (!m) return;
      m.visible = k > 0.001;
      m.position.z = (i ? 1 : -1) * (d / 2 + (1 - k) * d);
    });
  });
  return (
    <>
      {[0, 1].map((i) => (
        <mesh key={i} ref={(m) => { halves.current[i] = m; }} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} visible={false}>
          <planeGeometry args={[w, d]} />
          <meshBasicMaterial map={map} side={THREE.DoubleSide} color="#c3ccd6" />
        </mesh>
      ))}
    </>
  );
}

export function Moments({ ground, seats, live, clock }: { ground: Ground; seats: Seat[]; live: RefObject<GroundLive>; clock: () => number }) {
  if (ground.moment === 'lid') return <Lid ground={ground} live={live} />;
  if (ground.moment === 'paper') return <Sparks kind={0} ground={ground} seats={seats} live={live} clock={clock} />;
  if (ground.moment === 'lights' || ground.moment === 'glow') return <Sparks kind={1} ground={ground} seats={seats} live={live} clock={clock} />;
  if (ground.moment === 'flares') return <Sparks kind={2} ground={ground} seats={seats} live={live} clock={clock} />;
  return null;
}
