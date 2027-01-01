"use client";

/**
 * The very top of a perfect Sky Shot run: the avatar touches down on the Moon in a space suit and plants its country's
 * flag, with the Earth hanging in the sky where the Moon was.
 */
import { useEffect, useId, useMemo, useRef, type CSSProperties, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { flagCode } from "@/components/CountryFlag";
import { resolveAvatarCustomization } from "@/lib/avatars";
import { getSkinPart } from "@/lib/avatars/parts";
import type { FullBodyColors } from "@/features/zone-match/zoneMatch.fullBody";
import { FULL_H, FULL_W, PAINTED_BOOTS } from "@/features/zone-match/zoneMatch.fullBody";
import type { AvatarCustomization } from "@/types/game";
import { TOP_Y } from "./skyShot.logic";

/** Where the Moon hangs in the sky on the way up, and how big it is there; the Earth takes its place once you stand on it. */
export const SKY_BODY_AT: [number, number, number] = [5.5, TOP_Y + 5, -30];
export const SKY_MOON_R = 6.5;
/** The Moon close up, under the landing spot: big enough that its horizon curves gently away. */
const MOON_R = 14;
/** Its centre once it has come in under the ball (just left of it, under the avatar and the flag). */
const LANDED_AT = new THREE.Vector3(-0.2, TOP_Y - MOON_R, 0);
const SKY_AT = new THREE.Vector3(...SKY_BODY_AT);

function seeded(initial: number) {
  let seed = initial;
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Grey dust pitted with craters, each with a shadowed bowl and a lit rim. */
function regolithTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#b9bcc3";
  ctx.fillRect(0, 0, size, size);
  const random = seeded(31);
  for (let i = 0; i < 2600; i += 1) {
    const v = 150 + Math.floor(random() * 70);
    ctx.fillStyle = `rgba(${v},${v},${v + 6},0.5)`;
    ctx.fillRect(random() * size, random() * size, 1 + random() * 3, 1 + random() * 3);
  }
  for (let i = 0; i < 46; i += 1) {
    const r = 6 + random() ** 2.2 * 58;
    const x = random() * size;
    const y = random() * size;
    // Drawn three times across the edges so the texture tiles without seams.
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      const cx = x + dx;
      const cy = y + dy;
      if (cx < -r * 1.3 || cx > size + r * 1.3 || cy < -r * 1.3 || cy > size + r * 1.3) continue;
      ctx.beginPath();
      ctx.arc(cx + r * 0.08, cy + r * 0.08, r * 1.12, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(235,237,242,0.55)";
      ctx.fill();
      const bowl = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
      bowl.addColorStop(0, "rgba(120,123,132,0.9)");
      bowl.addColorStop(0.8, "rgba(150,153,161,0.85)");
      bowl.addColorStop(1, "rgba(165,168,176,0.4)");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = bowl;
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(26, 13);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Blue oceans, green and sandy land, white swirls of cloud (an equirectangular map). */
function earthTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const sea = ctx.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, "#2a5fc0");
  sea.addColorStop(0.5, "#2f78dc");
  sea.addColorStop(1, "#2a5fc0");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, w, h);
  const random = seeded(7);
  const blob = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color;
    for (let i = 0; i < 14; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + (random() - 0.5) * r * 1.6, y + (random() - 0.5) * r, r * (0.35 + random() * 0.5), r * (0.25 + random() * 0.4), random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  for (const [x, y, r] of [[90, 90, 46], [130, 170, 38], [270, 80, 52], [290, 160, 44], [400, 100, 56], [440, 190, 30]] as const) {
    blob(x, y, r, "#4e9a52");
    blob(x + 12, y + 6, r * 0.45, "#c9b27a");
  }
  ctx.fillStyle = "#f2f6fb";
  ctx.fillRect(0, 0, w, 14);
  ctx.fillRect(0, h - 16, w, 16);
  ctx.globalAlpha = 0.75;
  for (let i = 0; i < 26; i += 1) {
    ctx.beginPath();
    ctx.ellipse(random() * w, 20 + random() * (h - 40), 18 + random() * 40, 4 + random() * 7, (random() - 0.5) * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A soft blue ring of air, for behind the Earth (the globe covers its middle). */
function haloTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(124,196,255,0)");
  g.addColorStop(0.74, "rgba(124,196,255,0.55)");
  g.addColorStop(0.8, "rgba(124,196,255,0.3)");
  g.addColorStop(1, "rgba(124,196,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const ROCK_SPOTS: ReadonlyArray<readonly [number, number, number]> = [[-3.2, -2.5, 0.28], [2.6, -3.4, 0.4], [-5.4, -6.5, 0.6], [4.8, -1.2, 0.22], [1.4, 1.6, 0.16], [-2.1, 1.2, 0.2], [7.5, -7, 0.8], [-8.5, -3, 0.5]];

/** A puff of grey dust kicked up where something touches down: [x on the ground, scene time it landed]. */
export interface MoonDust { ball: number; figure: number }
const DUST_S = 0.9;

/**
 * The Moon on the last kick: from where it hangs in the sky it comes in (`approach` 0 → 1) and settles under the ball,
 * which drops onto it. Rocks lie about, dust puffs up where the ball and the avatar touch down, and once the avatar
 * stands on it (`landing`) their shadows are on the ground.
 */
export function MoonSurface({ approach, landing, dust, figureX }: { approach: RefObject<number>; landing: RefObject<number>; dust: RefObject<MoonDust>; figureX: number }) {
  const group = useRef<THREE.Group>(null);
  const shadows = useRef<THREE.MeshBasicMaterial[]>([]);
  const puffs = useRef<THREE.Mesh[]>([]);
  const texture = useMemo(() => regolithTexture(), []);
  // Poles turned to the sides: the face it shows coming in and the landing spot on top are both on its equator, where
  // the texture is not pinched.
  const geometry = useMemo(() => new THREE.SphereGeometry(MOON_R, 160, 80).rotateZ(Math.PI / 2), []);
  useEffect(() => () => { texture.dispose(); geometry.dispose(); }, [texture, geometry]);
  // Spots on the ground, in the Moon's own frame: x and z measured from the landing spot over its centre.
  const onGround = (x: number, z: number, lift = 0): [number, number, number] => [x, Math.sqrt(MOON_R ** 2 - x * x - z * z) + lift, z];
  const spots = { ball: -LANDED_AT.x, figure: figureX - LANDED_AT.x };
  useFrame(({ clock }) => {
    const g = group.current;
    if (!g) return;
    const a = approach.current;
    g.visible = a > 0.0005;
    g.position.lerpVectors(SKY_AT, LANDED_AT, a);
    g.scale.setScalar(THREE.MathUtils.lerp(SKY_MOON_R / MOON_R, 1, a));
    for (const material of shadows.current) material.opacity = 0.4 * landing.current;
    const now = clock.elapsedTime;
    (["ball", "figure"] as const).forEach((who, i) => {
      const puff = puffs.current[i];
      if (!puff) return;
      const age = now - dust.current[who];
      puff.visible = age >= 0 && age < DUST_S;
      if (!puff.visible) return;
      puff.scale.setScalar(0.25 + age * (who === "figure" ? 2.4 : 1.6));
      (puff.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - age / DUST_S);
    });
  });
  return (
    <group ref={group} visible={false}>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial map={texture} color="#d4d6dc" roughness={1} emissive="#33363d" emissiveIntensity={0.55} />
      </mesh>
      {ROCK_SPOTS.map(([x, z, size], i) => (
        <mesh key={i} position={onGround(x, z, size * 0.3)} rotation={[x, z, size * 9]} castShadow>
          <dodecahedronGeometry args={[size, 0]} />
          <meshStandardMaterial color="#a3a6ae" roughness={1} emissive="#2e3036" emissiveIntensity={0.5} flatShading />
        </mesh>
      ))}
      {[[spots.figure, 0.44], [spots.ball, 0.2]].map(([x, r], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={onGround(x, 0, 0.012)}>
          <circleGeometry args={[r, 24]} />
          <meshBasicMaterial ref={(m) => { if (m) shadows.current[i] = m; }} color="#14161b" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
      {[spots.ball, spots.figure].map((x, i) => (
        <mesh key={i} ref={(m) => { if (m) puffs.current[i] = m; }} rotation={[-Math.PI / 2, 0, 0]} position={onGround(x, 0, 0.03)} visible={false}>
          <ringGeometry args={[0.35, 1, 40]} />
          <meshBasicMaterial color="#e4e6ec" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** The Earth, fading in where the Moon hung in the sky once you stand on the Moon, with a thin blue glow round it. */
export function Earth({ landing }: { landing: RefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  const globe = useRef<THREE.MeshStandardMaterial>(null);
  const glow = useRef<THREE.SpriteMaterial>(null);
  const texture = useMemo(() => earthTexture(), []);
  const halo = useMemo(() => haloTexture(), []);
  useEffect(() => () => { texture.dispose(); halo.dispose(); }, [texture, halo]);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const t = landing.current;
    g.visible = t > 0.01;
    g.rotation.y += dt * 0.05;
    if (globe.current) globe.current.opacity = t;
    if (glow.current) glow.current.opacity = t;
  });
  return (
    <group ref={group} position={SKY_BODY_AT} rotation={[0.3, 0, 0.2]} visible={false}>
      <mesh>
        <sphereGeometry args={[5.2, 48, 32]} />
        <meshStandardMaterial ref={globe} map={texture} roughness={0.8} emissive="#16306a" emissiveIntensity={0.35} transparent />
      </mesh>
      <sprite scale={[5.2 * 2.5, 5.2 * 2.5, 1]} renderOrder={-1}>
        <spriteMaterial ref={glow} map={halo} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
}

const ART_W = 496;
const ART_H = 543;
const HELMET = { cx: 240, cy: 112, r: 158 };

/** The shirt, washed to the suit's white with its folds kept. */
export const SUIT_SHIRT_FILTER = "grayscale(1) contrast(0.32) brightness(1.85)";

/** Suit legs and moon boots, for AvatarFullBody's `kit`. */
export const SUIT_KIT: Partial<FullBodyColors> = {
  skin: "#eef1f6", skinShade: "#c9cfda", shorts: "#eef1f6", shortsShade: "#d3d8e1",
  socks: "#e3e7ee", sockShade: "#b9c0cc", sockBand: "#ff5d4a",
  boots: "#a4abba", bootShade: "#7b8396", bootTrim: "#d7dbe3", sole: "#4a5063", laces: "#d7dbe3", ...PAINTED_BOOTS,
};

/**
 * Over the upper body, in its own art units: the space suit. The avatar's own skin and shirt shapes are filled white
 * (everything but the head, which is under the helmet's glass), so the suit fits every look; the shirt itself is
 * washed white (SUIT_SHIRT_FILTER, set on its image), and a chest pack, a belt and a flag patch go over it.
 */
export function SuitArt({ customization, flag, style }: { customization: AvatarCustomization; flag: string | null; style?: CSSProperties }) {
  const id = useId();
  const final = resolveAvatarCustomization(customization);
  const skin = getSkinPart(final.skin).asset;
  const box = { x: 0, y: 0, width: ART_W, height: ART_H, preserveAspectRatio: "xMidYMid meet" } as const;
  const { cx, cy, r } = HELMET;
  return (
    <svg viewBox={`0 0 ${ART_W} ${ART_H}`} className="pointer-events-none absolute inset-x-0 top-0 overflow-visible" style={{ filter: "drop-shadow(0 0 2px rgba(58,66,84,0.9))", ...style }} data-gear="suit" aria-hidden>
      <defs>
        <linearGradient id={`${id}cloth`} x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0" stopColor="#c3c9d5" />
          <stop offset="0.3" stopColor="#f4f6fa" />
          <stop offset="0.5" stopColor="#ffffff" />
          <stop offset="0.75" stopColor="#e3e7ee" />
          <stop offset="1" stopColor="#b6bdca" />
        </linearGradient>
        <mask id={`${id}skin`} style={{ maskType: "alpha" }}>
          <image href={skin} {...box} />
        </mask>
        {/* Everything but the head, which stays bare under the glass. */}
        <mask id={`${id}body`}>
          <rect x="-60" y="-120" width={ART_W + 120} height={ART_H + 180} fill="#fff" />
          <circle cx={cx} cy={cy} r={r} fill="#000" />
        </mask>
      </defs>
      <g mask={`url(#${id}body)`}>
        <rect x="0" y="0" width={ART_W} height={ART_H} fill={`url(#${id}cloth)`} mask={`url(#${id}skin)`} />
      </g>
      {/* The life-support controls on the chest, and a belt. */}
      <g data-suit-chest>
        <rect x="194" y="318" width="96" height="66" rx="12" fill="#d9dee8" stroke="#8a93a6" strokeWidth="4" />
        <circle cx="216" cy="340" r="8" fill="#ff5d4a" />
        <circle cx="240" cy="340" r="8" fill="#ffd24a" />
        <circle cx="264" cy="340" r="8" fill="#4fc3ff" />
        <rect x="208" y="358" width="68" height="12" rx="6" fill="#4a5063" />
        <rect x="150" y="478" width="186" height="20" rx="8" fill="#c9ced8" stroke="#8a93a6" strokeWidth="3" />
        <rect x="228" y="474" width="30" height="28" rx="5" fill="#8a93a6" />
      </g>
      {flag && (
        <g data-suit-patch>
          <image href={`/assets/football-grid/flags/${flag}.svg`} x="330" y="300" width="40" height="30" preserveAspectRatio="none" />
          <rect x="330" y="300" width="40" height="30" fill="none" stroke="#8a93a6" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}

/** The flag that goes up when no country is on the profile: ours. */
function QuizballFlag() {
  return (
    <g>
      <rect x="0" y="0" width="320" height="240" fill="#1645ff" />
      <rect x="0" y="196" width="320" height="44" fill="#58cc02" />
      <circle cx="160" cy="104" r="62" fill="#ffffff" />
      <polygon points="160,78 185,96 175,125 145,125 135,96" fill="#14213d" />
      {[0, 72, 144, 216, 288].map((turn) => (
        <path key={turn} transform={`rotate(${turn} 160 104)`} d="M160 78 L160 52 M141 47 L160 60 L179 47" fill="none" stroke="#14213d" strokeWidth="7" strokeLinecap="round" />
      ))}
    </g>
  );
}

/** Where the flag is planted, left of the avatar, in the whole figure's units (the soles stand at y 830). */
const POLE_X = -70;
const POLE_TOP = 120;
const FLAG_W = 320;
const FLAG_H = 240;

/**
 * In the whole figure's units, behind the avatar: a flagpole planted in the dust beside it, its flag held out on a
 * crossbar (there is no wind on the Moon). The pole drops in from above when the part is shown.
 */
export function FlagArt({ flag, style }: { flag: string | null; style?: CSSProperties }) {
  const id = useId();
  return (
    <svg viewBox={`0 0 ${FULL_W} ${FULL_H}`} className="pointer-events-none absolute inset-0 size-full overflow-visible" style={style} data-gear="flag" aria-hidden>
      <defs>
        <linearGradient id={`${id}pole`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8a93a6" />
          <stop offset="0.45" stopColor="#f4f7ff" />
          <stop offset="1" stopColor="#7d869b" />
        </linearGradient>
        <linearGradient id={`${id}fold`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="0.22" stopColor="#000" stopOpacity="0.16" />
          <stop offset="0.36" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="0.58" stopColor="#000" stopOpacity="0.12" />
          <stop offset="0.8" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="1" stopColor="#000" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <ellipse cx={POLE_X} cy="832" rx="58" ry="12" fill="#8b8e96" opacity="0.8" />
      <g data-gear-flag-drop style={{ transition: "transform 0.55s cubic-bezier(0.3, 1.5, 0.6, 1) 0.35s", transform: "translateY(-420px)" }}>
        <rect x={POLE_X - 8} y={POLE_TOP - 10} width="16" height={842 - POLE_TOP} rx="6" fill={`url(#${id}pole)`} />
        <circle cx={POLE_X} cy={POLE_TOP - 12} r="13" fill="#ffd24a" />
        <rect x={POLE_X - FLAG_W - 10} y={POLE_TOP + 2} width={FLAG_W + 18} height="10" rx="5" fill={`url(#${id}pole)`} />
        <g transform={`translate(${POLE_X - FLAG_W - 6} ${POLE_TOP + 10})`}>
          {flag ? <image href={`/assets/football-grid/flags/${flag}.svg`} width={FLAG_W} height={FLAG_H} preserveAspectRatio="none" /> : <QuizballFlag />}
          <rect width={FLAG_W} height={FLAG_H} fill={`url(#${id}fold)`} />
          <rect width={FLAG_W} height={FLAG_H} fill="none" stroke="rgba(20,24,34,0.35)" strokeWidth="3" />
        </g>
      </g>
    </svg>
  );
}

/** The flag to plant: the profile's country (a regional football flag kept as it is), else none (ours goes up). */
export function moonFlag(country: string | null | undefined): string | null {
  return country ? flagCode(country) : null;
}
