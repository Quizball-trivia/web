/**
 * Season 2's own emblems (owner 10 Dec: custom icons, not a stock icon set): one per game cup and one per special
 * medal, drawn on a 48 × 48 grid in three flat colours — white shapes, navy detail, gold accent — to sit on the award's
 * coloured disc. Football motifs throughout (a ball, a shirt, a goal, the pitch). No strokes thinner than 2.
 */

import type { ReactNode } from 'react';

const W = '#FFFFFF';
const N = '#0B1530';
const G = '#F2C94C';

/** A small football: white disc, navy centre panel and five spokes. */
function Ball({ cx, cy, r, fill = W }: { cx: number; cy: number; r: number; fill?: string }) {
  const pent = Array.from({ length: 5 }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return `${(cx + r * 0.42 * Math.cos(a)).toFixed(2)},${(cy + r * 0.42 * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={fill} />
      <polygon points={pent} fill={N} />
      {Array.from({ length: 5 }, (_, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        return <line key={i} x1={cx + r * 0.42 * Math.cos(a)} y1={cy + r * 0.42 * Math.sin(a)} x2={cx + r * 0.92 * Math.cos(a)} y2={cy + r * 0.92 * Math.sin(a)} stroke={N} strokeWidth={r * 0.16} strokeLinecap="round" />;
      })}
    </g>
  );
}

const SHIRT = 'M15.5 8 L21 6 C22 9 26 9 27 6 L32.5 8 L42 15 L37.5 21.5 L34 19.5 V40 H14 V19.5 L10.5 21.5 L6 15 Z';

const EMBLEMS: Record<string, ReactNode> = {
  /* ── games ─────────────────────────────────────────────────────────── */
  'tic-tac-toe': (
    <>
      {[19, 29].map((v) => <rect key={`v${v}`} x={v - 1.2} y="9" width="2.4" height="30" rx="1.2" fill={W} />)}
      {[19, 29].map((v) => <rect key={`h${v}`} x="9" y={v - 1.2} width="30" height="2.4" rx="1.2" fill={W} />)}
      <path d="M11.5 11.5 L15.5 15.5 M15.5 11.5 L11.5 15.5" stroke={G} strokeWidth="2.6" strokeLinecap="round" />
      <Ball cx={24} cy={24} r={3.2} />
      <path d="M32.5 32.5 L36.5 36.5 M36.5 32.5 L32.5 36.5" stroke={G} strokeWidth="2.6" strokeLinecap="round" />
      <Ball cx={34.5} cy={13.5} r={3.2} />
    </>
  ),
  auction: (
    <>
      <rect x="9" y="33" width="20" height="6" rx="2" fill={N} />
      <rect x="9" y="33" width="20" height="2.4" rx="1.2" fill={W} />
      <g transform="rotate(-38 26 20)">
        <rect x="16" y="14" width="20" height="9" rx="2.5" fill={W} />
        <rect x="19" y="14" width="3" height="9" fill={G} />
        <rect x="30" y="14" width="3" height="9" fill={G} />
        <rect x="24.6" y="22" width="3.2" height="17" rx="1.6" fill={W} />
      </g>
      <path d="M33 36 l3 -2 M34 39 l3.5 0" stroke={G} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  tenable: (
    <>
      <path d="M13 15 L18 11 H20.5 V37 H16 V17.5 L13 19.5 Z" fill={W} />
      <Ball cx={31} cy={24} r={9.5} />
      <rect x="10" y="40" width="28" height="2.4" rx="1.2" fill={G} />
    </>
  ),
  'football-draft': (
    <>
      <rect x="11" y="9" width="26" height="31" rx="3" fill={W} />
      <rect x="18" y="6.5" width="12" height="6" rx="2" fill={N} />
      <rect x="14" y="15" width="20" height="21" rx="1.5" fill="#1F9D55" />
      <line x1="14" y1="25.5" x2="34" y2="25.5" stroke={W} strokeWidth="1.2" />
      {[
        [24, 33.5], [18, 29.5], [30, 29.5], [21, 22], [27, 22], [24, 17.5],
      ].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.9" fill={x === 24 && y === 17.5 ? G : W} />)}
    </>
  ),
  'played-for-both': (
    <>
      <clipPath id="pfb-left"><rect x="0" y="0" width="24" height="48" /></clipPath>
      <path d={SHIRT} fill={W} />
      <path d={SHIRT} fill={G} clipPath="url(#pfb-left)" />
      <rect x="23" y="8.5" width="2" height="31.5" fill={N} />
      <path d="M21 6 C22 9 26 9 27 6" fill="none" stroke={N} strokeWidth="2" />
    </>
  ),
  minesweeper: (
    <>
      {[0, 1].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={10 + c * 14} y={18 + r * 11} width="12.5" height="9.5" rx="2" fill={r + c === 1 ? W : 'rgba(255,255,255,0.55)'} />))}
      <rect x="15" y="6" width="2.4" height="17" rx="1.2" fill={W} />
      <path d="M17.4 6.5 L27 9.8 L17.4 13.2 Z" fill={G} />
      <Ball cx={30.25} cy={33.75} r={3.4} fill={N} />
      <circle cx={30.25} cy={33.75} r={1.2} fill={G} />
    </>
  ),
  'what-minute': (
    <>
      <rect x="21" y="5" width="6" height="4" rx="1.5" fill={W} />
      <rect x="33" y="10" width="4" height="3" rx="1" fill={W} transform="rotate(40 35 11.5)" />
      <circle cx="24" cy="27" r="14" fill={W} />
      <circle cx="24" cy="27" r="10.5" fill={N} />
      <path d="M24 27 V18.5 A8.5 8.5 0 0 1 31.4 22.8 Z" fill={G} />
      <circle cx="24" cy="27" r="2" fill={W} />
    </>
  ),
  'darts-501': (
    <>
      <circle cx="22" cy="26" r="15" fill={W} />
      <circle cx="22" cy="26" r="11" fill={N} />
      <circle cx="22" cy="26" r="7" fill={W} />
      <circle cx="22" cy="26" r="3" fill={G} />
      <path d="M22 26 L36 12" stroke={W} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M34 9 L40 8 L39 14 L36 12 Z" fill={G} />
    </>
  ),
  'name-chain': (
    <>
      {[
        [13, 31, W], [24, 24, G], [35, 17, W],
      ].map(([x, y, f]) => (
        <rect key={`${x}`} x={(x as number) - 7} y={(y as number) - 4.5} width="14" height="9" rx="4.5" fill="none" stroke={f as string} strokeWidth="3.2" transform={`rotate(-35 ${x} ${y})`} />
      ))}
    </>
  ),
  'closest-wins': (
    <>
      <rect x="6" y="28" width="36" height="9" rx="2" fill={W} />
      {Array.from({ length: 11 }, (_, i) => <rect key={i} x={8.5 + i * 3.1} y="28" width="1.3" height={i % 5 === 0 ? 5.5 : 3} fill={N} />)}
      <path d="M29 12 H35 V18 L32 23 L29 18 Z" fill={G} />
      <rect x="31.2" y="23" width="1.6" height="5" fill={G} />
      <Ball cx={25} cy={23.5} r={4.5} />
    </>
  ),
  clues: (
    <>
      <path d={SHIRT} fill="rgba(255,255,255,0.45)" transform="translate(-4 -2) scale(0.9)" />
      <circle cx="26" cy="22" r="9" fill={N} stroke={W} strokeWidth="3.2" />
      <path d="M32.5 28.5 L39 35" stroke={G} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M23.3 19.6 C23.3 17 28.7 17 28.7 19.8 C28.7 22 26 21.8 26 24" fill="none" stroke={W} strokeWidth="2" strokeLinecap="round" />
      <circle cx="26" cy="26.6" r="1.2" fill={W} />
    </>
  ),
  codenames: (
    <>
      {[0, 1].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={10 + c * 15} y={10 + r * 15} width="13" height="13" rx="2.5" fill={r === 0 && c === 1 ? G : W} />))}
      <circle cx="31.5" cy="16.5" r="3.2" fill={N} />
      <rect x="30.6" y="16.5" width="1.8" height="5" fill={N} />
      <Ball cx={16.5} cy={31.5} r={3.4} fill={N} />
    </>
  ),
  'dato-falso': (
    <>
      <path d="M8 20 C8 14 15 13 24 16 C33 13 40 14 40 20 C40 27 34 31 29 28 C27 27 26 25 24 25 C22 25 21 27 19 28 C14 31 8 27 8 20 Z" fill={W} />
      <ellipse cx="16.5" cy="21" rx="4" ry="3" fill={N} />
      <ellipse cx="31.5" cy="21" rx="4" ry="3" fill={N} />
      <path d="M17 36 L31 36" stroke={G} strokeWidth="3" strokeLinecap="round" />
      <path d="M20 40 L28 40" stroke={G} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  connections: (
    <>
      <path d="M13 13 L35 13 L35 35 L13 35 Z M13 13 L35 35" fill="none" stroke={W} strokeWidth="2.4" />
      {[
        [13, 13], [35, 13], [35, 35], [13, 35],
      ].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4.6" fill={W} />)}
      <circle cx="24" cy="24" r="4" fill={G} />
    </>
  ),
  horserace: (
    <>
      {[16, 24, 32].map((y) => <rect key={y} x="7" y={y - 0.8} width="25" height="1.6" fill="rgba(255,255,255,0.55)" />)}
      <Ball cx={22} cy={24} r={4.4} />
      <path d="M13 23 h-4 M14 27 h-5" stroke={W} strokeWidth="2" strokeLinecap="round" />
      <rect x="33" y="8" width="2.4" height="32" rx="1.2" fill={W} />
      {[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={35.4 + c * 3.4} y={9 + r * 3.4} width="3.4" height="3.4" fill={(r + c) % 2 ? N : G} />))}
    </>
  ),
  ultimo: (
    <>
      <rect x="13" y="7" width="22" height="3.2" rx="1.6" fill={W} />
      <rect x="13" y="37.8" width="22" height="3.2" rx="1.6" fill={W} />
      <path d="M15 10.2 H33 C33 17 25.5 20 25.5 24 C25.5 28 33 31 33 37.8 H15 C15 31 22.5 28 22.5 24 C22.5 20 15 17 15 10.2 Z" fill={W} />
      <path d="M18.5 13 H29.5 C28 16.5 24 18 24 21 C24 18 20 16.5 18.5 13 Z" fill={G} />
      <Ball cx={24} cy={33} r={3.8} fill={G} />
    </>
  ),
  'guess-the-goal': (
    <>
      <path d="M8 38 V12 H40 V38" fill="none" stroke={W} strokeWidth="3" strokeLinejoin="round" />
      {[17, 24, 31].map((x) => <line key={x} x1={x} y1="13.5" x2={x} y2="38" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />)}
      {[19, 26, 33].map((y) => <line key={y} x1="9.5" y1={y} x2="38.5" y2={y} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />)}
      <Ball cx={32} cy={20} r={5} />
      <path d="M12 40 L20 40" stroke={G} strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  'daily-classics': (
    <>
      <rect x="9" y="11" width="30" height="28" rx="4" fill={W} />
      <rect x="9" y="11" width="30" height="8" rx="3" fill={N} />
      <rect x="15" y="7.5" width="3" height="7" rx="1.5" fill={G} />
      <rect x="30" y="7.5" width="3" height="7" rx="1.5" fill={G} />
      <Ball cx={24} cy={29} r={6} />
    </>
  ),
  'quiz-match': (
    <>
      <Ball cx={22} cy={25} r={14} />
      <circle cx="35" cy="13" r="7.5" fill={G} />
      <path d="M32.6 11.2 C32.6 9 37.4 9 37.4 11.4 C37.4 13.2 35 13.1 35 15" fill="none" stroke={N} strokeWidth="2" strokeLinecap="round" />
      <circle cx="35" cy="17.4" r="1.1" fill={N} />
    </>
  ),
  peoples: (
    <>
      <circle cx="13" cy="17" r="4.4" fill={W} />
      <circle cx="35" cy="17" r="4.4" fill={W} />
      <path d="M5 35 C5 27 21 27 21 35 Z M27 35 C27 27 43 27 43 35 Z" fill={W} />
      <circle cx="24" cy="15" r="5.4" fill={G} />
      <path d="M14 38 C14 28 34 28 34 38 Z" fill={G} />
      <path d="M17.5 26 L15 19 M30.5 26 L33 19" stroke={G} strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),

  /* ── medals ────────────────────────────────────────────────────────── */
  lightning: (
    <>
      <Ball cx={22} cy={26} r={12} />
      <path d="M30 5 L19 24 H26 L20 43 L35 19 H27.5 L33 5 Z" fill={G} stroke={N} strokeWidth="1.6" strokeLinejoin="round" />
    </>
  ),
  book: (
    <>
      <path d="M6 15 C12 12 19 12 24 16 C29 12 36 12 42 15 V37 C36 34 29 34 24 38 C19 34 12 34 6 37 Z" fill={W} />
      <rect x="23" y="16" width="2" height="22" fill={N} />
      {[20, 25, 30].map((y) => <path key={y} d={`M10 ${y} C13 ${y - 1.5} 17 ${y - 1.5} 20 ${y} M28 ${y} C31 ${y - 1.5} 35 ${y - 1.5} 38 ${y}`} fill="none" stroke="#9AA6BF" strokeWidth="1.4" />)}
      <Ball cx={24} cy={9} r={4.6} fill={G} />
    </>
  ),
  compass: (
    <>
      <circle cx="24" cy="24" r="16" fill="none" stroke={W} strokeWidth="2.6" />
      <path d="M24 9 L28 24 L24 39 L20 24 Z" fill={W} />
      <path d="M24 9 L28 24 H20 Z" fill={G} />
      <path d="M9 24 L24 20 L39 24 L24 28 Z" fill="rgba(255,255,255,0.6)" />
      <circle cx="24" cy="24" r="3" fill={N} />
    </>
  ),
  calendar: (
    <>
      <rect x="9" y="11" width="30" height="28" rx="4" fill={W} />
      <rect x="9" y="11" width="30" height="8" rx="3" fill={N} />
      <rect x="15" y="7.5" width="3" height="7" rx="1.5" fill={G} />
      <rect x="30" y="7.5" width="3" height="7" rx="1.5" fill={G} />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={13 + i * 6} y="23" width="4" height="4" rx="1" fill={i < 3 ? G : '#C9D1E0'} />)}
      {[0, 1, 2, 3].map((i) => <rect key={`b${i}`} x={13 + i * 6} y="30" width="4" height="4" rx="1" fill={G} />)}
    </>
  ),
  star: (
    <>
      <path d="M24 5 L29.2 17.6 L42.8 18.6 L32.4 27.4 L35.6 40.6 L24 33.4 L12.4 40.6 L15.6 27.4 L5.2 18.6 L18.8 17.6 Z" fill={W} />
      <Ball cx={24} cy={24} r={6} fill={G} />
    </>
  ),
  crown: (
    <>
      <path d="M8 36 L6 15 L16 23 L24 10 L32 23 L42 15 L40 36 Z" fill={G} stroke={N} strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="8" y="35" width="32" height="5" rx="1.5" fill={W} />
      {[6, 24, 42].map((x, i) => <circle key={x} cx={x} cy={[15, 10, 15][i]} r="2.6" fill={W} />)}
      <Ball cx={24} cy={27} r={5} />
    </>
  ),
  moon: (
    <>
      <path d="M27 8 A16 16 0 1 0 40 31 A13 13 0 1 1 27 8 Z" fill={W} />
      <path d="M33 9 l1.2 2.8 2.8 1.2 -2.8 1.2 -1.2 2.8 -1.2 -2.8 -2.8 -1.2 2.8 -1.2 z" fill={G} />
      <path d="M40 18 l0.8 1.8 1.8 0.8 -1.8 0.8 -0.8 1.8 -0.8 -1.8 -1.8 -0.8 1.8 -0.8 z" fill={G} />
      <Ball cx={31} cy={33} r={4.4} fill={G} />
    </>
  ),
  sunrise: (
    <>
      <path d="M10 32 A14 14 0 0 1 38 32 Z" fill={G} />
      {[-60, -30, 0, 30, 60].map((a) => <rect key={a} x="22.6" y="6" width="2.8" height="6" rx="1.4" fill={G} transform={`rotate(${a} 24 32)`} />)}
      <rect x="5" y="32" width="38" height="3" rx="1.5" fill={W} />
      <path d="M12 39 V35 M36 39 V35 M12 39 H36" fill="none" stroke={W} strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  shield: (
    <>
      <path d="M24 5 L39 10 V23 C39 33 32 39 24 43 C16 39 9 33 9 23 V10 Z" fill={W} />
      <path d="M12 21 L24 15 L36 21 V26 L24 20 L12 26 Z" fill={N} />
      <path d="M24 26 l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill={G} />
    </>
  ),
};

export const hasEmblem = (id: string) => id in EMBLEMS;

/** An emblem drawn to fill its box (it sits on the award's coloured disc). */
export function Emblem({ id, className }: { id: string; className?: string }) {
  const art = EMBLEMS[id];
  if (!art) return null;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden data-s2-emblem={id}>
      {art}
    </svg>
  );
}
