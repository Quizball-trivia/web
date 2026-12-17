'use client';

/**
 * Round the 3D stadium at night: the sky (a city glow at the horizon fading up to deep blue, stars), the dark ground
 * outside, and the roof over the stands — the upper concourse under it (lit windows, steel columns, an LED ribbon),
 * the steel trusses of its underside, a lit fascia and floodlight banks along its lip, each throwing a soft haze beam
 * down onto the pitch, which glows in a pool of light. Roof sectors on the camera's side hide themselves, so nothing
 * comes between the lens and the bowl. All flat textures and additive sprites: cheap on phones.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TimeOfDay } from './timeOfDay';
import { DEFAULT_PROFILE, OPEN_END_NX, TERRACE, TRACK_W, terracePoint, trackEdge, type TerraceProfile } from './stadium3d.layout';

/** Roof: how far it reaches in over the stand, how high above the back wall's top it starts, how much it rises, the
 * fascia's depth; one floodlight bank per sector. */
export const ROOF = { reach: 9, over: 3.2, rise: 1.4, fascia: 0.9, sectors: 16 };
/** World units per repeat of the roof's textures along the bowl. */
const TILE = 9;
/** Hidden when its outward direction is this close to the camera's (dot product). */
const NEAR_DOT = 0.35;
/** `near` culling: the sectors on the +z side (the match's camera side, as Stadium3D's hideNear). */
const NEAR_SIDE_Z = 0.45;
/** `near` culling: a camera this far out (world units) hides the sectors on its side too. */
const UNDER_R = 12;

/** Sky colours (zenith, mid, horizon glow) and the ground outside, by time of day; night is the original. */
const SKY: Record<TimeOfDay, { zenith: [number, number, number]; mid: [number, number, number]; glow: [number, number, number]; ground: string; stars: boolean }> = {
  night: { zenith: [0.02, 0.04, 0.11], mid: [0.07, 0.11, 0.26], glow: [0.34, 0.22, 0.27], ground: '#1a2620', stars: true },
  dusk: { zenith: [0.1, 0.13, 0.32], mid: [0.36, 0.3, 0.5], glow: [0.98, 0.56, 0.34], ground: '#2b4030', stars: false },
  day: { zenith: [0.24, 0.5, 0.82], mid: [0.48, 0.72, 0.92], glow: [0.82, 0.9, 0.96], ground: '#5f8a55', stars: false },
};

/** The sky dome: a glow low down (the city at night, the sunset at dusk), deeper colour overhead. */
function Sky({ radius, time }: { radius: number; time: TimeOfDay }) {
  const c = SKY[time];
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uZenith: { value: new THREE.Vector3(...c.zenith) }, uMid: { value: new THREE.Vector3(...c.mid) }, uGlow: { value: new THREE.Vector3(...c.glow) } },
        vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vDir;
          uniform vec3 uZenith;
          uniform vec3 uMid;
          uniform vec3 uGlow;
          void main() {
            float h = clamp(vDir.y, -0.2, 1.0);
            vec3 zenith = uZenith;
            vec3 mid = uMid;
            vec3 glow = uGlow;
            vec3 c = mix(glow, mid, smoothstep(0.0, 0.16, h));
            c = mix(c, zenith, smoothstep(0.16, 0.7, h));
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    [c],
  );
  useEffect(() => () => material.dispose(), [material]);
  const stars = useMemo(() => {
    const n = 420;
    const p = new Float32Array(n * 3);
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i += 1) {
      const a = rand() * Math.PI * 2;
      const y = 0.12 + 0.88 * Math.sqrt(rand());
      const r = Math.sqrt(1 - y * y);
      p.set([Math.cos(a) * r * radius * 0.96, y * radius * 0.96, Math.sin(a) * r * radius * 0.96], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, [radius]);
  useEffect(() => () => stars.dispose(), [stars]);
  return (
    <group renderOrder={-1}>
      <mesh material={material} renderOrder={-1}>
        <sphereGeometry args={[radius, 32, 16]} />
      </mesh>
      <points geometry={stars} visible={c.stars}>
        <pointsMaterial color="#dfe8ff" size={1.6} sizeAttenuation={false} fog={false} transparent opacity={0.85} depthWrite={false} />
      </points>
    </group>
  );
}

/** A soft round glow (additive sprites: lamps, halos, camera flashes). */
export function glowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,244,214,0.75)');
  g.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** The upper concourse behind the top row: concrete, steel columns, a row of warm lit windows, an LED ribbon. */
const concourseTexture = () =>
  canvasTexture(256, 128, (ctx) => {
    const bg = ctx.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, '#1a2238');
    bg.addColorStop(1, '#0f1526');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 128);
    // Windows: warm, a few dimmer.
    for (let i = 0; i < 8; i += 1) {
      const x = 6 + i * 32;
      const warm = ctx.createLinearGradient(0, 34, 0, 70);
      const dim = i === 2 || i === 6;
      warm.addColorStop(0, dim ? '#7a5a36' : '#ffd99a');
      warm.addColorStop(1, dim ? '#4a3622' : '#e89a48');
      ctx.fillStyle = warm;
      ctx.fillRect(x, 34, 22, 36);
      ctx.fillStyle = 'rgba(30,24,20,0.55)';
      ctx.fillRect(x + 10, 34, 2, 36);
    }
    // Steel columns between the bays.
    ctx.fillStyle = '#2c3654';
    for (let i = 0; i < 8; i += 1) ctx.fillRect(i * 32 + 1, 0, 4, 128);
    // The LED ribbon along the top row's back.
    const led = ctx.createLinearGradient(0, 96, 0, 112);
    led.addColorStop(0, '#0e5d8f');
    led.addColorStop(0.5, '#3fd0ff');
    led.addColorStop(1, '#0e5d8f');
    ctx.fillStyle = led;
    ctx.fillRect(0, 98, 256, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 9px Poppins, Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('QUIZBALL', 20, 104);
    ctx.fillText('ZONE MATCH', 150, 104);
  });

/** The roof's underside: steel trusses (top and bottom chords, diagonals) over dark cladding, a few service lights. */
const trussTexture = () =>
  canvasTexture(256, 128, (ctx) => {
    const bg = ctx.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, '#141b2d');
    bg.addColorStop(1, '#2a3550');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#5a6a8e';
    ctx.lineWidth = 3;
    for (const y of [18, 110]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 8; i += 1) {
      const x = i * 32;
      ctx.moveTo(x, 18);
      ctx.lineTo(x + 16, 110);
      ctx.lineTo(x + 32, 18);
    }
    ctx.stroke();
    // Cross members, fainter.
    ctx.strokeStyle = 'rgba(90,106,142,0.5)';
    for (let i = 0; i < 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 32 + 16, 0);
      ctx.lineTo(i * 32 + 16, 128);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i += 1) {
      const g = ctx.createRadialGradient(32 + i * 64, 64, 0, 32 + i * 64, 64, 9);
      g.addColorStop(0, 'rgba(255,236,200,0.95)');
      g.addColorStop(1, 'rgba(255,236,200,0)');
      ctx.fillStyle = g;
      ctx.fillRect(i * 64 + 20, 52, 24, 24);
    }
  });

/** The fascia: dark steel with a bright cool LED strip along its bottom edge. */
const fasciaTexture = () =>
  canvasTexture(64, 64, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#2d3a5c');
    g.addColorStop(0.55, '#1c2640');
    g.addColorStop(0.72, '#6fb8ff');
    g.addColorStop(0.85, '#eaf6ff');
    g.addColorStop(1, '#6fb8ff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });

/** A floodlight bank: rows of lamps on a dark frame. */
const bankTexture = () =>
  canvasTexture(
    128,
    48,
    (ctx) => {
      ctx.fillStyle = '#1a1f2a';
      ctx.fillRect(0, 0, 128, 48);
      for (let row = 0; row < 2; row += 1) {
        for (let col = 0; col < 7; col += 1) {
          const x = 10 + col * 18;
          const y = 13 + row * 22;
          const g = ctx.createRadialGradient(x, y, 0, x, y, 8);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.6, '#fff1c8');
          g.addColorStop(1, '#5a5040');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    false,
  );

/** A haze beam: bright at the lamp, fading out towards the pitch (v 1 at the lamp). */
const beamTexture = () =>
  canvasTexture(
    8,
    128,
    (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, 'rgba(255,238,205,0.95)');
      g.addColorStop(0.35, 'rgba(255,232,190,0.35)');
      g.addColorStop(1, 'rgba(255,225,180,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 8, 128);
    },
    false,
  );

/** The pool of light on the pitch: warm in the middle, falling off to the touchlines. */
const poolTexture = () =>
  canvasTexture(
    128,
    128,
    (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,240,210,0.9)');
      g.addColorStop(0.55, 'rgba(255,236,200,0.35)');
      g.addColorStop(1, 'rgba(255,230,190,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    },
    false,
  );

type Bank = { at: THREE.Vector3; target: THREE.Vector3 };

/** The roof round the bowl, cut in sectors (each hides when it's on the camera's side): its underside, the concourse
 * under it, the fascia, the lamps along the lip and one floodlight bank aimed at the pitch. */
function roofSectors(rows: number, profile: TerraceProfile) {
  const step = TERRACE.row / TERRACE.gain;
  const top = (rows + 1) * step;
  const N = 224;
  const per = N / ROOF.sectors;
  let along = 0;
  return Array.from({ length: ROOF.sectors }, (_, s) => {
    const under: number[] = [];
    const underUv: number[] = [];
    const band: number[] = [];
    const bandUv: number[] = [];
    const fascia: number[] = [];
    const fasciaUv: number[] = [];
    const lamps: number[] = [];
    let nx = 0;
    let nz = 0;
    let bank: Bank | null = null;
    for (let k = 0; k < per; k += 1) {
      const i = s * per + k;
      const pts = [i, i + 1].map((j) => {
        const a = (j / N) * Math.PI * 2;
        const e = trackEdge(Math.cos(a) * 200, Math.sin(a) * 200);
        const [bx, by, bz] = terracePoint(e.ex, e.ez, e.nx, e.nz, top, profile);
        const y0 = by + ROOF.over;
        return {
          row: [bx - e.nx * 0.08, by, bz - e.nz * 0.08],
          back: [bx - e.nx * 0.08, y0, bz - e.nz * 0.08],
          lip: [bx - e.nx * ROOF.reach, y0 + ROOF.rise, bz - e.nz * ROOF.reach],
          nx: e.nx,
          nz: e.nz,
        };
      });
      const [p, q] = pts;
      const seg = Math.hypot(q.back[0] - p.back[0], q.back[2] - p.back[2]);
      const u0 = along / TILE;
      const u1 = (along + seg) / TILE;
      along += seg;
      nx += p.nx;
      nz += p.nz;
      const quad = (out: number[], uv: number[], a: number[], b: number[], c: number[], d: number[]) => {
        // a–b along the bottom (v 0), d–c along the top (v 1).
        out.push(...a, ...b, ...c, ...a, ...c, ...d);
        uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
      };
      quad(under, underUv, p.lip, q.lip, q.back, p.back);
      quad(band, bandUv, p.row, q.row, q.back, p.back);
      const drop = (v: number[]) => [v[0], v[1] - ROOF.fascia, v[2]];
      quad(fascia, fasciaUv, p.lip, q.lip, drop(q.lip), drop(p.lip));
      if (k % 2 === 0) lamps.push(p.lip[0], p.lip[1] - ROOF.fascia - 0.25, p.lip[2]);
      if (k === Math.floor(per / 2)) {
        const at = new THREE.Vector3(p.lip[0], p.lip[1] - ROOF.fascia - 0.6, p.lip[2]);
        bank = { at, target: new THREE.Vector3(p.lip[0] * 0.3, 0, p.lip[2] * 0.3) };
      }
    }
    const len = Math.hypot(nx, nz) || 1;
    const geo = (arr: number[], uv: number[] | null) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      return g;
    };
    return {
      under: geo(under, underUv),
      band: geo(band, bandUv),
      fascia: geo(fascia, fasciaUv),
      lamps: geo(lamps, null),
      bank: bank!,
      dir: [nx / len, nz / len] as [number, number],
    };
  });
}

/** A beam from a bank down to the pitch: an open cone, narrow at the lamp. */
function beamGeometry(bank: Bank) {
  const d = new THREE.Vector3().subVectors(bank.at, bank.target);
  const length = d.length();
  const g = new THREE.CylinderGeometry(1.2, 9, length, 20, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((bank.at.x + bank.target.x) / 2, (bank.at.y + bank.target.y) / 2, (bank.at.z + bank.target.z) / 2);
  return g;
}

export interface ExteriorOptions {
  /** The sky dome's radius: inside the camera's far plane (the match's camera sees only 140 out). */
  skyRadius?: number;
  /** Which roof sectors hide: those facing the camera wherever it is (`camera`, the search's orbit), or always the
   * near side (`near`, the match: its cameras sit near the pitch, where "facing the camera" isn't a direction). */
  cull?: 'camera' | 'near';
  /** Strength of the haze beams and of the pitch's light pool (1 = the search's). */
  beams?: number;
  pool?: number;
  /** A ground's theme draws its own roof: keep only the floodlights here (`lamps`), or nothing on the roof (`none`). */
  roof?: 'full' | 'lamps' | 'none';
  /** The theme's stand shape, so the roof's lamps sit on its top row. */
  profile?: TerraceProfile;
  /** Sky, ground and how strongly the floodlights show (night: the original look). */
  time?: TimeOfDay;
  /** Leave the sky dome out: a game that draws its own sky (Sky Shot climbs through it). */
  sky?: boolean;
}

export function StadiumExterior({ rows, glow, options = {} }: { rows: number; glow?: () => number; options?: ExteriorOptions }) {
  const { skyRadius = 240, cull = 'camera', beams: beamK = 1, pool: poolK = 1, roof = 'full', profile = DEFAULT_PROFILE, time = 'night', sky = true } = options;
  // Floodlights barely show in daylight and less at dusk.
  const lightK = time === 'night' ? 1 : time === 'dusk' ? 0.6 : 0.15;
  const sectors = useMemo(() => roofSectors(rows, profile), [rows, profile]);
  const beams = useMemo(() => sectors.map((s) => beamGeometry(s.bank)), [sectors]);
  useEffect(
    () => () => {
      sectors.forEach((s) => [s.under, s.band, s.fascia, s.lamps].forEach((g) => g.dispose()));
      beams.forEach((g) => g.dispose());
    },
    [sectors, beams],
  );
  const tex = useMemo(() => ({ halo: glowTexture(), bank: bankTexture(), concourse: concourseTexture(), truss: trussTexture(), fascia: fasciaTexture(), beam: beamTexture(), pool: poolTexture() }), []);
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);
  // The repeating textures, tiled along the bowl.
  const sectorRefs = useRef<(THREE.Group | null)[]>([]);
  const halos = useRef<(THREE.Sprite | null)[]>([]);
  const glowing = useRef<{ lamps: (THREE.PointsMaterial | null)[]; beams: (THREE.MeshBasicMaterial | null)[]; pool: THREE.MeshBasicMaterial | null }>({ lamps: [], beams: [], pool: null });
  useFrame(({ camera }) => {
    const len = Math.hypot(camera.position.x, camera.position.z) || 1;
    const cx = camera.position.x / len;
    const cz = camera.position.z / len;
    sectors.forEach((s, i) => {
      const g = sectorRefs.current[i];
      // `near`: the +z side always out, and any sector the camera has wandered under (a shot from behind a goal).
      const facing = s.dir[0] * cx + s.dir[1] * cz;
      const open = profile.openEnd && s.dir[0] > OPEN_END_NX;
      if (g) g.visible = !open && (cull === 'near' ? s.dir[1] < NEAR_SIDE_Z && !(len > UNDER_R && facing > 0.3) : facing < NEAR_DOT);
    });
    const k = (glow ? glow() : 1) * lightK;
    for (const h of halos.current) {
      if (!h) continue;
      h.scale.setScalar(7 * (0.75 + 0.25 * k));
      (h.material as THREE.SpriteMaterial).opacity = Math.min(1, 0.5 + 0.4 * k);
    }
    const g = glowing.current;
    const lampK = lightK < 1 ? 0.25 + 0.75 * lightK : 1;
    for (const m of g.lamps) if (m) m.opacity = Math.min(1, 0.55 + 0.35 * k) * lampK;
    for (const m of g.beams) if (m) m.opacity = (0.05 + 0.05 * k) * beamK * lightK;
    if (g.pool) g.pool.opacity = (0.12 + 0.12 * k) * poolK * lightK;
  });
  return (
    <group>
      {sky && <Sky radius={skyRadius} time={time} />}
      {/* The ground outside the bowl (car parks, streets): dark, so nothing shows through under the horizon. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <circleGeometry args={[skyRadius * 0.98, 48]} />
        <meshStandardMaterial color={SKY[time].ground} roughness={1} />
      </mesh>
      {/* The floodlights' pool on the pitch. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} renderOrder={1}>
        <planeGeometry args={[TRACK_W.hx * 2.1, TRACK_W.hz * 2.1]} />
        <meshBasicMaterial
          ref={(m) => {
            glowing.current.pool = m;
          }}
          map={tex.pool}
          color="#fff0d6"
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      {sectors.map((s, i) => (
        <group
          key={i}
          ref={(g) => {
            sectorRefs.current[i] = g;
          }}
        >
          {roof === 'full' && (
            <>
              <mesh geometry={s.under}>
                <meshBasicMaterial map={tex.truss} side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
              <mesh geometry={s.band}>
                <meshBasicMaterial map={tex.concourse} side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
              <mesh geometry={s.fascia}>
                <meshBasicMaterial map={tex.fascia} side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
            </>
          )}
          {roof !== 'none' && (
            <>
              <points geometry={s.lamps}>
                <pointsMaterial
                  ref={(m) => {
                    glowing.current.lamps[i] = m;
                  }}
                  map={tex.halo}
                  color="#fff2cc"
                  size={1.8}
                  transparent
                  opacity={0.8}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  toneMapped={false}
                />
              </points>
              {/* The floodlight bank, aimed down at the pitch, its halo and its haze beam. */}
              <mesh
                position={s.bank.at}
                ref={(m) => {
                  m?.lookAt(s.bank.target);
                }}
              >
                <planeGeometry args={[4.2, 1.6]} />
                <meshBasicMaterial map={tex.bank} side={THREE.DoubleSide} toneMapped={false} fog={false} />
              </mesh>
              <sprite
                position={s.bank.at}
                ref={(h) => {
                  halos.current[i] = h;
                }}
              >
                <spriteMaterial map={tex.halo} color="#fff1cf" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
              </sprite>
              <mesh geometry={beams[i]} renderOrder={2}>
                <meshBasicMaterial
                  ref={(m) => {
                    glowing.current.beams[i] = m;
                  }}
                  map={tex.beam}
                  color="#ffe9c4"
                  transparent
                  opacity={0.08}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  toneMapped={false}
                  fog={false}
                />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}
