'use client';

/**
 * Dark Arts: the small props, drawn in the avatars' flat style and laid over the canvas with the players, so a hand can
 * hold one and tape can run in front of a body. The scene (scenes.ts) says where each is; `layoutSprites` puts them there.
 */

import { memo, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { armJoints, bootPoint, FULL_W, HIP_X, HIP_Y, ARM, groundPoints } from '../zoneMatch.fullBody';
import { ALL_ARTS } from './arts';
import { BODY_POSE } from './scenes';
import { BoxArt, DummyArt, GlassesArt, SignArt, WigArt } from './DarkArtWear';
import { MOMENT_ART } from './momentArt';
import type { Sprite, SpriteKind } from './types';

/** Every prop is laid out this wide and scaled from there. */
const BASE = 240;

interface Art {
  /** The drawing's box: x, y, width, height. */
  box: [number, number, number, number];
  art: (victim: string) => ReactNode;
}

/** The chalk line: the body's own outline (a thick copy of it with a slightly thinner one cut out). */
function ChalkArt() {
  const parts = useMemo(() => {
    const { body, arms } = BODY_POSE;
    const [kneeL, kneeR] = groundPoints(body);
    const line = (...points: [number, number][]) => `M${points.map((p) => p.map((v) => v.toFixed(0)).join(' ')).join(' L')}`;
    const arm = (side: 'L' | 'R') => { const j = armJoints(side, arms[side]); return line(ARM.shoulder[side], j.elbow, j.wrist, j.tip); };
    const leg = (side: 'L' | 'R', knee: [number, number]) => line([HIP_X[side], HIP_Y], knee, bootPoint(body, side, 0, 0));
    const foot = (side: 'L' | 'R') => line(bootPoint(body, side, -20, 14), bootPoint(body, side, 58, 16));
    return { limbs: [arm('L'), arm('R'), leg('L', kneeL), leg('R', kneeR), foot('L'), foot('R')] };
  }, []);
  const shape = (grow: number, color: string) => (
    <g stroke={color} fill={color} strokeLinecap="round" strokeLinejoin="round">
      {parts.limbs.map((d, i) => <path key={i} d={d} fill="none" strokeWidth={(i < 2 ? 62 : i < 4 ? 78 : 44) + grow * 2} />)}
      <path d="M150 268 L345 268 L352 600 L142 600 Z" strokeWidth={grow * 2} />
      <ellipse cx={224} cy={96} rx={132 + grow} ry={146 + grow} />
    </g>
  );
  return (
    <>
      <mask id="zm-chalk" maskUnits="userSpaceOnUse" x={-220} y={-160} width={940} height={1200}>
        {shape(40, '#FFFFFF')}
        {shape(24, '#000000')}
      </mask>
      <rect x={-220} y={-160} width={940} height={1200} fill="#FFFFFF" mask="url(#zm-chalk)" />
    </>
  );
}

const Marker = ({ n }: { n: number }) => (
  <>
    <path d="M22 96 L50 6 H78 L106 96 Z" fill="#FFD400" />
    <path d="M78 6 L106 96 H122 L90 10 Z" fill="#C99A00" />
    <text x={64} y={80} textAnchor="middle" fontFamily="'Poppins', sans-serif" fontWeight={900} fontSize={58} fill="#16181D">{n}</text>
  </>
);
const PopKernel = () => (
  <>
    {[[-14, 2], [12, 6], [-2, -14], [16, -10], [0, 14]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={15} fill="#FFF3C4" />)}
    <circle cx={2} cy={2} r={9} fill="#FFD95A" />
  </>
);
const TAPE = 'CRIME SCENE';

const ART: Record<SpriteKind, Art> = {
  tissue: { box: [-60, -60, 120, 120], art: () => (<><path d="M-52 -18 L-14 -54 L22 -40 L54 -8 L34 22 L30 52 L-10 38 L-44 46 L-36 12 Z" fill="#FFFFFF" /><path d="M-14 -54 L-2 -4 L-36 12 M-2 -4 L30 52 M-2 -4 L54 -8" stroke="#CBD6E2" strokeWidth={5} fill="none" strokeLinejoin="round" /></>) },
  box: { box: [-44, -104, 280, 288], art: () => <BoxArt /> },
  puddle: { box: [-100, -26, 200, 52], art: () => (<><path d="M-96 2 C-90 -22 -40 -14 -8 -22 C30 -28 94 -18 96 2 C94 24 40 16 6 23 C-34 28 -90 20 -96 2 Z" fill="#4FC3F7" opacity={0.88} /><path d="M-62 -4 Q-20 -16 22 -10" stroke="#D7F3FF" strokeWidth={6} fill="none" strokeLinecap="round" /></>) },
  phone: { box: [-50, -90, 100, 180], art: () => (<><rect x={-44} y={-84} width={88} height={168} rx={17} fill="#23272F" /><rect x={-44} y={-84} width={15} height={168} rx={8} fill="#0F1115" /><rect x={-24} y={-72} width={44} height={44} rx={13} fill="#3C424D" />{[[-12, -60], [8, -60], [-12, -40]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={8} fill="#0B0D11" />)}<circle cx={8} cy={-40} r={5} fill="#FFF7D0" /></>) },
  photo: {
    box: [0, 0, 420, 470],
    art: (victim) => (
      <>
        <path fillRule="evenodd" d="M0 8 Q0 0 8 0 H412 Q420 0 420 8 V462 Q420 470 412 470 H8 Q0 470 0 462 Z M20 20 V392 H400 V20 Z" fill="#FDFDF8" />
        <path d="M0 454 H420 V462 Q420 470 412 470 H8 Q0 470 0 462 Z" fill="#D9D9CC" />
        <path d="M44 412 c-9 -12 -28 -4 -22 11 c4 9 14 14 22 20 c8 -6 18 -11 22 -20 c6 -15 -13 -23 -22 -11 Z" fill="#FF3B5C" />
        <text x={80} y={441} fontFamily="'Poppins', sans-serif" fontWeight={800} fontSize={30} fill="#16181D">{`@${victim.length > 14 ? `${victim.slice(0, 13)}…` : victim} 😭`}</text>
      </>
    ),
  },
  flash: { box: [-50, -50, 100, 100], art: () => <rect x={-50} y={-50} width={100} height={100} fill="#FFFFFF" /> },
  heart: { box: [-30, -30, 60, 60], art: () => <path d="M0 -14 C-12 -34 -40 -20 -28 4 C-22 16 -8 22 0 30 C8 22 22 16 28 4 C40 -20 12 -34 0 -14 Z" fill="#FF3B5C" /> },
  redcard: { box: [-45, -62, 90, 124], art: () => (<><rect x={-42} y={-59} width={84} height={118} rx={9} fill="#E5232B" /><path d="M24 -59 H33 Q42 -59 42 -50 V50 Q42 59 33 59 H24 Z" fill="#B5141C" /><rect x={-32} y={-48} width={16} height={44} rx={8} fill="#FFFFFF" opacity={0.3} /></>) },
  shower: { box: [-100, -84, 200, 130], art: () => (<><path d="M8 -84 H30 V-30 H8 Z" fill="#8C99A8" /><path d="M-26 -32 H64 L86 14 H-48 Z" fill="#C3CEDA" /><path d="M40 -32 H64 L86 14 H56 Z" fill="#94A3B3" /><rect x={-54} y={12} width={146} height={16} rx={8} fill="#E8EEF4" />{[-38, -14, 10, 34, 58, 78].map((x) => <circle key={x} cx={x} cy={30} r={5} fill="#7B8998" />)}</>) },
  rain: {
    box: [0, 0, 120, 440],
    art: () => (
      <>
        <style>{'@keyframes zm-rain{to{transform:translateY(110px)}}'}</style>
        <clipPath id="zm-rain"><rect x={0} y={0} width={120} height={440} /></clipPath>
        <g clipPath="url(#zm-rain)"><g style={{ animation: 'zm-rain .26s linear infinite' }}>
          {Array.from({ length: 35 }, (_, i) => <path key={i} d={`M${8 + (i % 7) * 17} ${-110 + Math.floor(i / 7) * 110 + ((i * 37) % 60)} v34`} stroke={i % 2 ? '#BDEBFF' : '#5CCBFA'} strokeWidth={6} strokeLinecap="round" />)}
        </g></g>
      </>
    ),
  },
  zed: { box: [-30, -34, 60, 68], art: () => <path d="M-24 -28 H24 V-14 L-4 14 H24 V28 H-24 V14 L4 -14 H-24 Z" fill="#FFFFFF" stroke="#2A54B8" strokeWidth={5} strokeLinejoin="round" /> },
  rose: { box: [-26, -70, 52, 140], art: () => (<><path d="M0 -20 Q6 20 -2 68" stroke="#2F8F3E" strokeWidth={6} fill="none" strokeLinecap="round" /><path d="M2 16 Q22 4 24 22 Q12 30 2 22 Z M0 38 Q-22 26 -24 44 Q-12 52 0 44 Z" fill="#37B24D" /><circle cy={-42} r={24} fill="#D81E36" /><path d="M-14 -46 Q0 -62 13 -46 Q8 -32 0 -34 Q-8 -40 2 -46" stroke="#8F0F22" strokeWidth={5} fill="none" strokeLinecap="round" /><path d="M-24 -40 Q-14 -14 0 -18 Q14 -14 24 -40 Q14 -26 0 -28 Q-14 -26 -24 -40 Z" fill="#B3152B" /></>) },
  chalk: { box: [0, 0, FULL_W, 840], art: () => <ChalkArt /> },
  chalkstick: { box: [-30, -12, 60, 24], art: () => <rect x={-26} y={-8} width={52} height={16} rx={7} fill="#FFFFFF" /> },
  tape: {
    box: [0, 0, 1000, 150],
    art: () => (
      <>
        {[[14, 0], [972, 0]].map(([x]) => <rect key={x} x={x} y={0} width={14} height={150} rx={6} fill="#C7D0DA" />)}
        <path d="M20 22 Q500 48 980 22 V72 Q500 98 20 72 Z" fill="#FFD400" />
        <clipPath id="zm-tape"><path d="M20 22 Q500 48 980 22 V72 Q500 98 20 72 Z" /></clipPath>
        <g clipPath="url(#zm-tape)">{[90, 330, 570, 810].map((x) => <path key={x} d={`M${x} 10 h34 l-40 96 h-34 Z M${x + 56} 10 h34 l-40 96 h-34 Z`} fill="#16181D" />)}</g>
        {[230, 470, 710].map((x, i) => <text key={x} x={x + 6} y={[70, 73, 70][i]} textAnchor="middle" fontFamily="'Poppins', sans-serif" fontWeight={900} fontSize={25} textLength={136} lengthAdjust="spacingAndGlyphs" fill="#16181D">{TAPE}</text>)}
      </>
    ),
  },
  marker1: { box: [16, 0, 110, 100], art: () => <Marker n={1} /> },
  marker2: { box: [16, 0, 110, 100], art: () => <Marker n={2} /> },
  marker3: { box: [16, 0, 110, 100], art: () => <Marker n={3} /> },
  camera: { box: [-60, -46, 120, 90], art: () => (<><path d="M-20 -44 H18 L26 -28 H-28 Z" fill="#3C424D" /><rect x={-56} y={-30} width={112} height={72} rx={12} fill="#23272F" /><rect x={-56} y={-10} width={112} height={14} fill="#E8352E" /><circle cy={6} r={29} fill="#C3CEDA" /><circle cy={6} r={22} fill="#0F1115" /><circle cx={-7} cy={-1} r={7} fill="#7CCBFA" /><rect x={30} y={-26} width={19} height={11} rx={3} fill="#FFF7D0" /></>) },
  nose: { box: [-34, -34, 68, 68], art: () => (<><circle r={31} fill="#E8352E" /><circle cx={-10} cy={-11} r={9} fill="#FFFFFF" opacity={0.85} /></>) },
  wig: { box: [18, -104, 384, 332], art: () => <WigArt /> },
  dummy: { box: [-38, -32, 76, 76], art: () => <DummyArt /> },
  remote: { box: [-20, -56, 40, 112], art: () => (<><rect x={-17} y={-53} width={34} height={106} rx={11} fill="#23272F" /><circle cy={-38} r={7} fill="#E8352E" />{[-16, 4, 24].flatMap((y) => [-7, 7].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r={4.5} fill="#C3CEDA" />))}</>) },
  popcorn: { box: [-60, -84, 120, 150], art: () => (<>{[[-34, -46], [-10, -58], [18, -56], [38, -42], [-22, -30], [4, -34], [28, -28]].map(([x, y]) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(.82)`}><PopKernel /></g>)}<path d="M-52 -24 H52 L38 64 H-38 Z" fill="#FFFFFF" /><path d="M-52 -24 H-31 L-22 64 H-38 Z M-10 -24 H11 L8 64 H-7 Z M32 -24 H52 L38 64 H23 Z" fill="#E8352E" /></>) },
  kernel: { box: [-32, -32, 64, 64], art: () => <PopKernel /> },
  star: { box: [-100, -100, 200, 200], art: () => (<><path d="M0 -98 L13 -13 L98 0 L13 13 L0 98 L-13 13 L-98 0 L-13 -13 Z" fill="#FFFFFF" /><path d="M0 -50 L16 -16 L50 0 L16 16 L0 50 L-16 16 L-50 0 L-16 -16 Z" fill="#FFF3A8" /></>) },
  towel: { box: [-60, -40, 120, 80], art: () => (<><path d="M-54 -22 Q-20 -42 10 -24 T54 -18 L50 22 Q20 6 -8 24 T-52 22 Z" fill="#F7F9FB" /><path d="M30 -28 L42 -26 L38 14 L26 12 Z" fill="#E8352E" /></>) },
  sign: { box: [-116, -94, 232, 176], art: () => <SignArt /> },
  glasses: { box: [112, 50, 258, 130], art: () => <GlassesArt /> },
  ...MOMENT_ART,
};

export type SpriteEls = Map<string, HTMLDivElement>;

/** The drawn props of one scene, mounted while it is on (hidden until the scene places them). */
export const SpriteLayer = memo(function SpriteLayer({ scene, els, victim }: { scene: string; els: SpriteEls; victim: string }) {
  const list = Object.entries(ALL_ARTS[scene]?.sprites ?? {});
  return list.map(([key, kind]) => {
    const { box, art } = ART[kind];
    return (
      <div
        key={`${scene}-${key}`}
        ref={(el) => { if (el) els.set(key, el); else els.delete(key); }}
        className="absolute left-0 top-0"
        style={{ width: BASE, height: (BASE * box[3]) / box[2], opacity: 0, willChange: 'transform' }}
      >
        <svg viewBox={box.join(' ')} className="block size-full overflow-visible" aria-hidden>{art(victim)}</svg>
      </div>
    );
  });
});

const _p = new THREE.Vector3();
const _q = new THREE.Vector3();

/** Puts the scene's drawn props where they are this frame. */
export function layoutSprites(els: SpriteEls, sprites: readonly Sprite[], camera: THREE.Camera, size: { width: number; height: number }) {
  for (const { key, kind, place: p } of sprites) {
    const el = els.get(key);
    if (!el) continue;
    if (!p || p.o <= 0.01 || p.w <= 0.001) {
      if (el.style.opacity !== '0') el.style.opacity = '0';
      continue;
    }
    _p.set(p.x, p.y, p.z);
    const far = camera.position.distanceTo(_p);
    _p.project(camera);
    // (Across the view, whichever way the camera looks.)
    _q.setFromMatrixColumn(camera.matrixWorld, 0).normalize().add(new THREE.Vector3(p.x, p.y, p.z)).project(camera);
    const perUnit = Math.hypot(((_q.x - _p.x) / 2) * size.width, ((_q.y - _p.y) / 2) * size.height);
    const { box } = ART[kind];
    const h = (BASE * box[3]) / box[2];
    const scale = (p.w * perUnit) / BASE;
    const x = ((_p.x + 1) / 2) * size.width - BASE / 2;
    const y = ((1 - _p.y) / 2) * size.height - h / 2;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${p.rot.toFixed(3)}rad) scale(${(scale * p.sx).toFixed(3)}, ${(scale * p.sy).toFixed(3)})`;
    el.style.opacity = p.o.toFixed(2);
    el.style.zIndex = String(1000 - Math.round(far * 10));
    if (kind === 'signball') el.style.setProperty('--k', p.k.toFixed(3));
    if (kind === 'chalk' || kind === 'tape' || kind === 'paint') {
      // Drawn from the head down; unrolled (or sprayed) from the scorer's far side.
      const hide = `${((1 - p.k) * 124 - 12).toFixed(1)}%`;
      el.style.clipPath = kind === 'chalk' ? `inset(-30% -40% ${hide} -40%)` : `inset(-10% ${p.flip ? hide : '-5%'} -10% ${p.flip ? '-5%' : hide})`;
    }
  }
}
