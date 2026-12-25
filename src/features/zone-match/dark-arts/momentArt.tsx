/**
 * The props of the auction's, the grid's and Kickoff's own Dark Arts, in the same flat style (DarkArtSprites lays them out).
 * A drawing that is drawn as it goes (a signature, a line of paint) reads how far it has got from `--k`.
 */

import type { ReactNode } from 'react';
import type { SpriteKind } from './types';

const FONT = "'Poppins', sans-serif";
/** The spray paint. */
export const PAINT_COLOR = '#FF2FA0';

const Note = () => (
  <>
    <rect x={-60} y={-31} width={120} height={62} rx={6} fill="#3DBB6B" />
    <rect x={-60} y={15} width={120} height={16} rx={6} fill="#2C9A55" />
    <rect x={-50} y={-22} width={100} height={44} rx={5} fill="none" stroke="#D6F6DF" strokeWidth={4} />
    <circle r={17} fill="#D6F6DF" />
    <text y={10} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={28} fill="#23854A">$</text>
  </>
);

/** The dunce's cap, its brim's middle at 0 0. */
export const DunceArt = () => (
  <>
    <path d="M-104 6 L-14 -262 Q0 -284 14 -262 L104 6 Q0 44 -104 6 Z" fill="#FDFDF8" />
    <path d="M14 -262 L104 6 Q72 24 30 29 L6 -276 Q11 -272 14 -262 Z" fill="#DDE2E8" />
    <path d="M-104 6 Q0 44 104 6 L97 -16 Q0 20 -97 -16 Z" fill="#E8352E" />
    <text y={-46} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={112} fill="#16181D">D</text>
  </>
);

/** A goal's net over somebody, its middle at 0 0 (620 × 760): `loose` while it is still in the air. */
export function NetArt({ id }: { id: string }) {
  const edge = 'M-60 -352 Q0 -384 66 -350 Q190 -300 236 -90 Q286 130 300 330 Q220 372 150 340 Q70 382 0 350 Q-80 384 -150 342 Q-220 370 -300 326 Q-284 120 -236 -90 Q-184 -300 -60 -352 Z';
  return (
    <>
      <pattern id={id} width={52} height={52} patternUnits="userSpaceOnUse" patternTransform="rotate(45) skewX(6)">
        <path d="M0 0 H52 M0 0 V52" stroke="#FFFFFF" strokeWidth={11} fill="none" />
      </pattern>
      <path d={edge} fill="#0A1626" opacity={0.18} />
      <path d={edge} fill={`url(#${id})`} />
      <path d={edge} fill="none" stroke="#FFFFFF" strokeWidth={13} strokeLinejoin="round" />
      {[-288, -150, 0, 150, 288].map((x, i) => <circle key={x} cx={x} cy={[328, 344, 352, 342, 332][i]} r={17} fill="#E8352E" />)}
    </>
  );
}

export const PaintSplat = () => (
  <>
    <path d="M-74 -10 Q-86 -46 -44 -50 Q-30 -84 2 -62 Q42 -82 52 -46 Q90 -38 74 0 Q92 38 50 42 Q36 78 4 54 Q-34 74 -44 40 Q-90 32 -74 -10 Z" fill={PAINT_COLOR} />
    <path d="M-20 44 V86 M16 52 V104 M42 36 V70" stroke={PAINT_COLOR} strokeWidth={13} strokeLinecap="round" />
    {[[-96, -52, 11], [88, -62, 13], [104, 22, 9], [-102, 40, 8]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={PAINT_COLOR} />)}
    <path d="M-44 -26 Q-26 -44 -6 -40" stroke="#FFFFFF" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.7} />
  </>
);

/** The mark it leaves: a ring with an L in it. */
export const LoserMark = () => (
  <>
    <circle r={58} fill="#D3202A" />
    <circle r={47} fill="none" stroke="#FFFFFF" strokeWidth={6} />
    <text y={26} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={74} fill="#FFFFFF">L</text>
  </>
);

/** A foam finger pointing up, held at its foot. */
const FoamFinger = ({ color, shade, text }: { color: string; shade: string; text: string }) => (
  <>
    <path d="M-26 -160 Q-26 -186 0 -186 Q26 -186 26 -160 V-40 H40 Q62 -40 62 -14 V60 Q62 104 30 110 L24 138 H-24 L-30 110 Q-62 100 -62 60 V-14 Q-62 -40 -40 -40 H-26 Z" fill={color} />
    <path d="M8 -184 Q26 -180 26 -160 V-40 H40 Q62 -40 62 -14 V60 Q62 104 30 110 L24 138 H2 Q34 90 30 0 Q14 -40 14 -100 Z" fill={shade} opacity={0.55} />
    <path d="M-14 -150 V-60" stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" opacity={0.5} />
    <text y={52} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={text.length > 1 ? 62 : 82} fill={text.length > 1 ? '#FFFFFF' : '#16181D'}>{text}</text>
  </>
);

export const NoteArt = Note;

export const TrophyArt = () => (
  <>
    <path d="M-58 -96 H-96 Q-100 -20 -44 -14 M58 -96 H96 Q100 -20 44 -14" stroke="#E0A100" strokeWidth={17} fill="none" />
    <path d="M-66 -116 H66 Q68 24 0 34 Q-68 24 -66 -116 Z" fill="#FFC928" />
    <path d="M22 -116 H66 Q68 24 0 34 Q36 0 22 -116 Z" fill="#E9A400" />
    <path d="M-42 -96 Q-42 -34 -24 -8" stroke="#FFF0B0" strokeWidth={11} fill="none" strokeLinecap="round" />
    <rect x={-72} y={-126} width={144} height={18} rx={9} fill="#FFE27A" />
    <path d="M-12 30 H12 L16 70 H-16 Z" fill="#E9A400" />
    <rect x={-46} y={66} width={92} height={44} rx={8} fill="#3A2A20" />
    <rect x={-26} y={78} width={52} height={18} rx={4} fill="#FFC928" />
  </>
);

export const MOMENT_ART: Record<Extract<SpriteKind, 'cash' | 'stack' | 'moth' | 'coin' | 'gavel' | 'dizzy' | 'bench' | 'clock' | 'ring' | 'trophy' | 'stamp' | 'clap' | 'dunce' | 'net' | 'rope' | 'spray' | 'mist' | 'paint' | 'mat' | 'dirt' | 'pen' | 'signball' | 'foam' | 'foamone'>, { box: [number, number, number, number]; art: (victim: string) => ReactNode }> = {
  cash: { box: [-62, -33, 124, 66], art: () => <Note /> },
  stack: { box: [-66, -48, 132, 96], art: () => (<>{[24, 12, 0].map((y) => <rect key={y} x={-60} y={y - 31} width={120} height={56} rx={6} fill={y % 24 ? '#2C9A55' : '#D6F6DF'} />)}<g transform="translate(0 -12)"><Note /></g><rect x={-15} y={-44} width={30} height={96} rx={3} fill="#FFFDF4" /><rect x={-15} y={-6} width={30} height={12} fill="#E8352E" /></>) },
  moth: {
    box: [-60, -44, 120, 88],
    art: () => (
      <>
        <style>{'@keyframes zm-moth{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.28)}}'}</style>
        <g style={{ transformOrigin: '0 0', animation: 'zm-moth .14s linear infinite' }}>
          {[-1, 1].map((s) => (
            <g key={s} transform={`scale(${s} 1)`}>
              <path d="M4 -6 Q34 -48 56 -30 Q60 -4 6 8 Z" fill="#F3E3BE" />
              <path d="M4 4 Q40 2 40 24 Q26 40 4 14 Z" fill="#D9BE86" />
              <circle cx={38} cy={-22} r={7} fill="#6E5836" />
            </g>
          ))}
        </g>
        <ellipse rx={7} ry={22} fill="#6E5836" />
        <path d="M-2 -20 Q-10 -36 -18 -36 M2 -20 Q10 -36 18 -36" stroke="#6E5836" strokeWidth={4} fill="none" strokeLinecap="round" />
      </>
    ),
  },
  coin: { box: [-32, -32, 64, 64], art: () => (<><circle r={30} fill="#E0A100" /><circle cx={-3} cy={-3} r={25} fill="#FFC928" /><text x={-3} y={11} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={38} fill="#B87D00">1</text></>) },
  gavel: {
    box: [-120, -120, 240, 330],
    art: () => (
      <>
        <rect x={-15} y={-40} width={30} height={246} rx={14} fill="#8A5A2B" />
        <rect x={3} y={-40} width={12} height={246} rx={6} fill="#6C431C" />
        <rect x={-102} y={-104} width={204} height={106} rx={20} fill="#7A4322" />
        <path d="M-102 -40 H102 V-18 Q102 2 82 2 H-82 Q-102 2 -102 -18 Z" fill="#5B3016" />
        {[-86, 58].map((x) => <rect key={x} x={x} y={-108} width={28} height={114} rx={7} fill="#F2B705" />)}
        <rect x={-46} y={-92} width={86} height={14} rx={7} fill="#A9683A" />
      </>
    ),
  },
  dizzy: { box: [-50, -50, 100, 100], art: () => <path d="M0 -46 L13 -15 L46 -13 L20 8 L29 41 L0 22 L-29 41 L-20 8 L-46 -13 L-13 -15 Z" fill="#FFD21F" stroke="#C98A00" strokeWidth={5} strokeLinejoin="round" /> },
  bench: {
    box: [-300, -300, 600, 480],
    art: () => (
      <>
        <path d="M-262 120 V-150 Q-250 -240 -150 -244 H262 V120 Z" fill="#9BD8FF" opacity={0.3} />
        <path d="M-290 178 V-150 Q-280 -296 -150 -296 H290 V178 H262 V-244 H-150 Q-256 -240 -262 -140 V178 Z" fill="#DCE6EF" />
        <path d="M-150 -296 H290 V-268 H-150 Q-262 -262 -266 -140 L-290 -140 Q-280 -296 -150 -296 Z" fill="#FFFFFF" />
        {[-190, -50, 90].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <rect x={-54} y={-46} width={112} height={118} rx={18} fill="#2458B8" />
            <rect x={-54} y={62} width={112} height={28} rx={12} fill="#1B4694" />
          </g>
        ))}
        <rect x={-256} y={86} width={500} height={20} rx={8} fill="#8C99A8" />
        {[-220, 200].map((x) => <rect key={x} x={x} y={100} width={18} height={78} fill="#8C99A8" />)}
      </>
    ),
  },
  clock: {
    box: [-90, -110, 180, 220],
    art: () => (
      <>
        <path d="M-52 74 L-72 104 M52 74 L72 104" stroke="#B5141C" strokeWidth={17} strokeLinecap="round" />
        <path d="M-32 -72 A40 40 0 0 0 -84 -34 Z M32 -72 A40 40 0 0 1 84 -34 Z" fill="#FFC928" />
        <path d="M-58 -54 L-46 -36 M58 -54 L46 -36" stroke="#B5141C" strokeWidth={10} />
        <rect x={-9} y={-102} width={18} height={36} rx={8} fill="#8C99A8" />
        <circle cy={14} r={78} fill="#E8352E" />
        <circle cy={14} r={59} fill="#FFFFFF" />
        {[0, 90, 180, 270].map((d) => <rect key={d} x={-4} y={-40} width={8} height={14} fill="#16181D" transform={`rotate(${d} 0 14)`} />)}
        <path d="M0 14 L0 -22 M0 14 L26 26" stroke="#16181D" strokeWidth={9} strokeLinecap="round" />
        <circle cy={14} r={7} fill="#E8352E" />
      </>
    ),
  },
  ring: { box: [-120, -90, 240, 180], art: () => <path d="M-66 -40 Q-88 0 -66 40 M-94 -60 Q-126 0 -94 60 M66 -40 Q88 0 66 40 M94 -60 Q126 0 94 60 M-34 -72 L-46 -88 M34 -72 L46 -88 M0 -76 V-90" stroke="#FFE500" strokeWidth={13} fill="none" strokeLinecap="round" /> },
  trophy: { box: [-104, -130, 208, 244], art: () => <TrophyArt /> },
  stamp: { box: [-66, -100, 132, 200], art: () => (<><circle cy={-72} r={27} fill="#8A5A2B" /><path d="M-15 -58 H15 L24 32 H-24 Z" fill="#7A4322" /><path d="M4 -58 H15 L24 32 H8 Z" fill="#5B3016" /><rect x={-60} y={30} width={120} height={36} rx={9} fill="#8A5A2B" /><rect x={-56} y={64} width={112} height={24} rx={4} fill="#D3202A" /></>) },
  clap: { box: [-100, -100, 200, 200], art: () => (<g stroke="#FFE500" strokeWidth={19} strokeLinecap="round">{[-80, -40, 0, 40, 80].map((d) => <path key={d} d="M0 -44 V-88" transform={`rotate(${d})`} />)}</g>) },
  dunce: { box: [-110, -284, 220, 324], art: () => <DunceArt /> },
  net: { box: [-310, -385, 620, 770], art: () => <NetArt id="zm-net-air" /> },
  rope: { box: [-12, -250, 24, 560], art: () => (<><path d="M0 -250 V270" stroke="#E9D9B0" strokeWidth={13} /><path d="M0 -250 V270" stroke="#B99F68" strokeWidth={13} strokeDasharray="7 15" /><circle cy={286} r={18} fill="#E8352E" /></>) },
  spray: { box: [-34, -72, 68, 144], art: () => (<><rect x={-11} y={-68} width={22} height={20} rx={5} fill="#FFFFFF" /><rect x={7} y={-64} width={9} height={8} fill="#16181D" /><path d="M-24 -34 Q-22 -50 0 -50 Q22 -50 24 -34 Z" fill="#8C99A8" /><rect x={-27} y={-36} width={54} height={104} rx={9} fill={PAINT_COLOR} /><rect x={-27} y={-10} width={54} height={36} fill="#FFFFFF" /><path d="M-14 16 L0 -4 L14 16 Z" fill={PAINT_COLOR} /></>) },
  mist: { box: [-60, -60, 120, 120], art: () => (<>{[[-16, 6, 34], [18, -8, 30], [6, 20, 26], [-6, -20, 24]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={PAINT_COLOR} opacity={0.34} />)}</>) },
  paint: {
    box: [0, -60, 1000, 170],
    art: () => (
      <>
        <path d="M14 0 Q240 -26 500 4 T986 -6" stroke={PAINT_COLOR} strokeWidth={58} fill="none" strokeLinecap="round" />
        <path d="M30 -10 Q240 -36 500 -8 T960 -16" stroke="#FF8CCB" strokeWidth={9} fill="none" strokeLinecap="round" />
        {[[120, 62], [262, 44], [430, 84], [588, 56], [742, 92], [890, 50]].map(([x, d]) => <path key={x} d={`M${x} 10 V${d}`} stroke={PAINT_COLOR} strokeWidth={15} strokeLinecap="round" />)}
      </>
    ),
  },
  mat: {
    box: [-240, -36, 480, 78],
    art: () => (
      <>
        <path d="M-196 -30 H196 L236 26 H-236 Z" fill="#A9743C" />
        <path d="M-236 26 H236 V38 H-236 Z" fill="#7B4F22" />
        <path d="M-180 -23 H180 L212 19 H-212 Z" fill="none" stroke="#3B2412" strokeWidth={5} />
        <text y={14} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={42} textLength={300} lengthAdjust="spacingAndGlyphs" fill="#2A180B">WELCOME</text>
      </>
    ),
  },
  dirt: { box: [-60, -44, 120, 88], art: () => (<>{[[-26, 8, 22], [2, -10, 27], [28, 8, 21], [0, 16, 22]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#8A6239" opacity={0.85} />)}{[[-44, -20, 7], [40, -26, 8], [48, 26, 6]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#5F4020" />)}</>) },
  pen: { box: [-14, -62, 28, 124], art: () => (<><rect x={-10} y={-58} width={20} height={88} rx={7} fill="#16181D" /><path d="M-10 28 H10 L3 50 H-3 Z" fill="#C3CEDA" /><path d="M-3 48 H3 L0 60 Z" fill="#16181D" /><rect x={5} y={-52} width={6} height={40} rx={3} fill="#FFC928" /></>) },
  foam: { box: [-70, -190, 140, 330], art: () => <FoamFinger color="#E8352E" shade="#B8231F" text="NO" /> },
  foamone: { box: [-70, -190, 140, 330], art: () => <FoamFinger color="#FFC928" shade="#E09A00" text="1" /> },
  signball: {
    box: [-52, -52, 104, 104],
    art: () => (
      <>
        <circle r={49} fill="#F7F8FA" />
        <path d="M34 -36 A49 49 0 0 1 -30 39 A56 56 0 0 0 34 -36 Z" fill="#D5DBE3" />
        <path d="M-32 -36 L-20 -27 L-6 -36 L-12 -47 M46 -14 L34 -8 L33 8 L46 14 M-24 42 L-14 33 L4 38" fill="#1B1D22" stroke="#1B1D22" strokeWidth={5} strokeLinejoin="round" />
        <circle r={49} fill="none" stroke="#1B1D22" strokeWidth={3} />
        {/* The name, as good as anybody can read it. */}
        <path pathLength={1} d="M-36 6 Q-28 -22 -22 2 Q-20 14 -12 0 Q-6 -10 -4 4 Q0 14 6 -4 Q10 -18 13 2 Q18 12 24 0 Q30 -8 38 -2 M-34 20 Q0 12 34 16" stroke="#1557D6" strokeWidth={5.5} fill="none" strokeLinecap="round" style={{ strokeDasharray: 1, strokeDashoffset: 'calc(1 - var(--k, 1))' }} />
      </>
    ),
  },
};
