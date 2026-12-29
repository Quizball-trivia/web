/**
 * The props of the grid's and Kickoff's own Dark Arts, in the same flat style (DarkArtSprites lays them out).
 * A drawing that is drawn as it goes (a signature) reads how far it has got from `--k`.
 */

import type { ReactNode } from 'react';
import type { SpriteKind } from './types';

const FONT = "'Poppins', sans-serif";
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

export const MOMENT_ART: Record<Extract<SpriteKind, 'dizzy' | 'stamp' | 'mat' | 'dirt' | 'pen' | 'signball' | 'foam' | 'foamone'>, { box: [number, number, number, number]; art: (victim: string) => ReactNode }> = {
  dizzy: { box: [-50, -50, 100, 100], art: () => <path d="M0 -46 L13 -15 L46 -13 L20 8 L29 41 L0 22 L-29 41 L-20 8 L-46 -13 L-13 -15 Z" fill="#FFD21F" stroke="#C98A00" strokeWidth={5} strokeLinejoin="round" /> },
  stamp: { box: [-66, -100, 132, 200], art: () => (<><circle cy={-72} r={27} fill="#8A5A2B" /><path d="M-15 -58 H15 L24 32 H-24 Z" fill="#7A4322" /><path d="M4 -58 H15 L24 32 H8 Z" fill="#5B3016" /><rect x={-60} y={30} width={120} height={36} rx={9} fill="#8A5A2B" /><rect x={-56} y={64} width={112} height={24} rx={4} fill="#D3202A" /></>) },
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
