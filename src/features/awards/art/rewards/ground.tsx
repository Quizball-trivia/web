'use client';

/**
 * The Finished Ground (Season 3 rewards v3, proposal): Perfect Season's home stadium. A cream-and-claret ground under a
 * stepped cloth canopy, the season's seven families sewn as huge panels on its wall, "PERFECT SEASON · S3" on the
 * fascia. `FINISHED_GROUND` has the shape of a stadiums/art SCENES entry (400 × 240 view box) so it can be added as a
 * stadium later; `FinishedGroundArt` draws it the way StadiumArt does.
 */

import { motion } from 'motion/react';
import { useId, useMemo, type ReactNode } from 'react';
import { SkyAndGround, pick, Bowl, CX, FOOT, Footprint, INK, RoofRing, facade, nearLine, ribs, wallAt, WallGrad, type Mode } from '@/features/stadiums/art/kit';
import type { Scene } from '@/features/stadiums/art/scenes';
import { cn } from '@/lib/utils';

const CLARET = '#7A1E2A';
const CLARET_DEEP = '#5C1620';
const CREAM = '#F1E6CF';
const CREAM_DEEP = '#D9C9A6';

type Family = 'album' | 'games' | 'badges' | 'titles' | 'matchdays' | 'locker' | 'road';
const PANELS: { f: Family; color: string }[] = [
  { f: 'album', color: '#D7262E' },
  { f: 'games', color: '#13234F' },
  { f: 'badges', color: '#6B3E22' },
  { f: 'titles', color: '#E4B43C' },
  { f: 'matchdays', color: '#0E9A97' },
  { f: 'locker', color: '#2F5FD0' },
  { f: 'road', color: '#2B7A3D' },
];

/** Each family's sign on its panel (in a 10 × 12 box). */
function Sign({ f }: { f: Family }): ReactNode {
  const ink = { fill: 'none', stroke: CREAM, strokeWidth: 1.1, strokeLinecap: 'round' as const };
  switch (f) {
    case 'album': return <g {...ink}><rect x="1.5" y="1.5" width="7" height="9" /><path d="M3 4.5 H7 M3 7 H7" /></g>;
    case 'games': return <g {...ink}><circle cx="5" cy="6" r="3.6" /><path d="M5 3.6 L6.6 5 L6 7 H4 L3.4 5 Z" fill={CREAM} /></g>;
    case 'badges': return <g {...ink}><path d="M5 1.5 L8.5 3 V6 Q8.5 9 5 10.5 Q1.5 9 1.5 6 V3 Z" /></g>;
    case 'titles': return <g fill="none" stroke={INK} strokeWidth={1.1} strokeLinecap="round"><path d="M1 4 H9 M1 6.5 H9 M1 9 H6" /></g>;
    case 'matchdays': return <g {...ink}><rect x="1.5" y="2" width="7" height="8" /><path d="M1.5 4.5 H8.5 M4 4.5 V10 M6 4.5 V10" /></g>;
    case 'locker': return <g {...ink}><rect x="2" y="1.5" width="6" height="9" /><path d="M3.5 3.5 H6.5 M3.5 5 H6.5 M6.5 7.5 v1" /></g>;
    case 'road':
      return (
        <g fill={CREAM}>
          {[0, 1, 2].flatMap((c) => [0, 1, 2].map((r) => ((c + r) % 2 === 0 ? <rect key={`${c}${r}`} x={1.5 + c * 2.4} y={2.5 + r * 2.4} width="2.4" height="2.4" /> : null)))}
        </g>
      );
  }
}

/** One stepped cloth layer of the canopy: a straight top, a scalloped hem, stripes. */
function Canopy({ y, half, h, a, b, scallops }: { y: number; half: number; h: number; a: string; b: string; scallops: number }) {
  const w = (2 * half) / scallops;
  let hem = `M${CX - half} ${y}H${CX + half}V${y + h}`;
  for (let i = scallops - 1; i >= 0; i--) hem += `Q${CX - half + (i + 0.5) * w} ${y + h + 5} ${CX - half + i * w} ${y + h}`;
  hem += 'Z';
  return (
    <g>
      <path d={hem} fill={a} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      {Array.from({ length: scallops }, (_, i) => (i % 2 ? <rect key={i} x={CX - half + i * w} y={y + 0.6} width={w} height={h - 0.6} fill={b} /> : null))}
      <path d={`M${CX - half + 2} ${y + 2.4}H${CX + half - 2}`} stroke={b === CREAM ? CLARET_DEEP : CREAM} strokeWidth={0.7} strokeDasharray="2 1.6" />
    </g>
  );
}

/**
 * The name boards, high over the canopy either side of the middle: in the showdown's wide and phone crops at least one
 * stays clear of your figure's head.
 */
const BOARDS = [CX - 52, CX + 52];
const BOARD = { w: 72, h: 34, y: 37 };

/** The scene's whole art; `anim`: the canopy unfolds, the panels drop, the boards' text runs (about 2.8 s). */
function groundArt(m: Mode, anim: boolean): ReactNode {
  const top = 116;
  const rx = 150;
  const ry = 30;
  const n = 8;
  const b = FOOT - ry;
  const wall = m.id('fg-wall');
  const panelY = top + 12;
  return (
    <g>
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs>
        <WallGrad id={wall} base={pick(m, CREAM, '#BFAF8D')} edge={pick(m, CREAM_DEEP, '#7D6F55')} />
      </defs>
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      <path d={ribs(CX, top + 4, b - 2, rx, ry, n, 15)} stroke={CLARET_DEEP} strokeOpacity={0.35} strokeWidth={1} />
      <path d={nearLine(CX, b - 8, rx, ry, n)} fill="none" stroke={CLARET} strokeWidth={5} />
      {PANELS.map((p, i) => {
        const { x, dy } = wallAt(CX, rx, ry, n, Math.PI * (0.16 + (0.68 * i) / (PANELS.length - 1)));
        const w = 26;
        const h = 44;
        const py = panelY + dy;
        return (
          <motion.g key={p.f} data-ground-panel={p.f} {...(anim ? { initial: { y: -46, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { delay: 1.05 + i * 0.11, type: 'spring' as const, stiffness: 260, damping: 17 } } : {})}>
            <path d={`M${x - w / 2} ${py} H${x + w / 2} V${py + h} L${x} ${py + h - 6} L${x - w / 2} ${py + h} Z`} fill={p.color} stroke={INK} strokeWidth={1} />
            <path d={`M${x - w / 2 + 2} ${py + 2} H${x + w / 2 - 2} V${py + h - 3.5} L${x} ${py + h - 9} L${x - w / 2 + 2} ${py + h - 3.5} Z`} fill="none" stroke={CREAM} strokeWidth={0.7} strokeDasharray="1.8 1.4" />
            <g transform={`translate(${x - 7.5} ${py + 10}) scale(1.5)`}>
              <Sign f={p.f} />
            </g>
          </motion.g>
        );
      })}
      <Bowl m={m} top={top} rx={rx} ry={ry} n={n} tiers={[CLARET, CREAM_DEEP, CLARET_DEEP]} />
      <RoofRing y={top - 2} rx={rx} ry={ry} n={n} inner={0.82} fill={pick(m, CREAM, '#BFAF8D')} />
      {[
        { y: top - 52, half: 118, h: 12, a: CLARET, b: CREAM, n: 14 },
        { y: top - 38, half: 142, h: 12, a: CREAM, b: CLARET, n: 16 },
        { y: top - 24, half: 162, h: 14, a: CLARET, b: CLARET_DEEP, n: 18 },
      ].map((c, i) => (
        <motion.g key={c.y} {...(anim ? { initial: { scaleY: 0, opacity: 0 }, animate: { scaleY: 1, opacity: 1 }, transition: { delay: 0.1 + i * 0.22, duration: 0.35, ease: [0.2, 0.8, 0.2, 1] as const }, style: { transformBox: 'fill-box' as const, transformOrigin: 'top' } } : {})}>
          <Canopy y={c.y} half={c.half} h={c.h} a={c.a} b={c.b} scallops={c.n} />
        </motion.g>
      ))}
      {BOARDS.map((x, i) => (
        <motion.g key={x} {...(anim ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: 0.75 + i * 0.1, duration: 0.2 } } : {})}>
          <rect x={x - BOARD.w / 2} y={BOARD.y} width={BOARD.w} height={BOARD.h} rx={2} fill={CREAM} stroke={INK} strokeWidth={1.2} />
          <rect x={x - BOARD.w / 2 + 2.5} y={BOARD.y + 2.5} width={BOARD.w - 5} height={BOARD.h - 5} rx={1} fill="none" stroke={CLARET} strokeWidth={0.7} strokeDasharray="2 1.6" />
          <defs>
            <clipPath id={m.id(`fg-board${i}`)}>
              {anim ? <motion.rect x={x - BOARD.w / 2} y={BOARD.y} height={BOARD.h} initial={{ width: 0 }} animate={{ width: BOARD.w }} transition={{ delay: 1.9 + i * 0.25, duration: 0.6, ease: 'linear' }} /> : <rect x={x - BOARD.w / 2} y={BOARD.y} width={BOARD.w} height={BOARD.h} />}
            </clipPath>
          </defs>
          <g clipPath={`url(#${m.id(`fg-board${i}`)})`} fontFamily="Poppins, sans-serif" fontWeight={900} fill={CLARET} textAnchor="middle">
            <text x={x} y={BOARD.y + 12} fontSize={9.5} letterSpacing={1}>PERFECT</text>
            <text x={x} y={BOARD.y + 22.4} fontSize={9.5} letterSpacing={1}>SEASON</text>
            <text x={x} y={BOARD.y + 30.6} fontSize={7} letterSpacing={2}>· S3 ·</text>
          </g>
        </motion.g>
      ))}
    </g>
  );
}

export const FINISHED_GROUND: Scene = (m: Mode) => groundArt(m, false);

const SKY: Record<'day' | 'night', [string, string]> = { day: ['#3A7DC4', '#A9D5F2'], night: ['#030814', '#15264C'] };
const GROUND = { day: '#5FA86A', night: '#0E2219' };

/** The Finished Ground drawn like StadiumArt (sky, ground, the scene), filling its box. */
export function FinishedGroundArt({ night = false, align = 'xMidYMax', animate = false, className }: { night?: boolean; align?: 'xMidYMax' | 'xMidYMid'; animate?: boolean; className?: string }) {
  const uid = useId().replace(/:/g, '');
  const m: Mode = useMemo(() => ({ night, id: (k: string) => `${uid}${k}` }), [night, uid]);
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio={`${align} meet`} className={cn('absolute inset-0 size-full overflow-visible', className)} role="img" aria-label="The Finished Ground" data-stadium="finished-ground">
      <SkyAndGround m={m} sky={pick(m, SKY.day, SKY.night)} ground={pick(m, GROUND.day, GROUND.night)} />
      {groundArt(m, animate)}
    </svg>
  );
}
