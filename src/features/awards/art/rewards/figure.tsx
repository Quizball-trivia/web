'use client';

/**
 * Season 3 rewards v3 (proposal): the rewards worn on the figure and the panel. Three Ends (a stance: a scarf held
 * overhead in two hands), All Ten (a kit), Kit Check (a card animation: a locker drawer under the info panel).
 * Figures use the zone-match pose engine (AvatarFullBody, 496 × 840 art units; upper canvas 496 × 543).
 */

import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import { GOAT_GAMES, type GoatGame } from '@/features/awards/catalog';
import { BALL_R, STANCE_BY_ID, stancePose, type Stance } from '@/features/showdown/stances';
import { AvatarFullBody } from '@/features/zone-match/AvatarFullBody';
import { FULL_H, FULL_W, armJoints, reachArm, type FullBodyColors } from '@/features/zone-match/zoneMatch.fullBody';
import { getAvatarPart } from '@/lib/avatars/parts';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { CREAM, INK, STITCH } from '../completion/shared';
import { MarkGlyph, MatchdayTapeOnSleeve, OCHRE } from './marks';

/** Three Ends: the shared foot-on-ball legs, both fists high and wide, stretching the scarf. */
export const THREE_ENDS: Stance = {
  ...STANCE_BY_ID.thumbs,
  id: 'sky',
  name: 'Three Ends',
  armsOnly: true,
  body: { ...STANCE_BY_ID.thumbs.body, lean: STANCE_BY_ID.thumbs.body.lean - 2 },
  arms: { L: reachArm('L', 70, 52, -168, 'fist'), R: reachArm('R', 426, 52, 168, 'fist') },
};

/** The scarf between the two fists (upper-canvas units): three panels in your games' colours, each with its mark. */
export function ThreeEndsScarf({ games, colors }: { games: readonly [GoatGame, GoatGame, GoatGame]; colors: readonly [string, string, string] }) {
  const l = armJoints('L', THREE_ENDS.arms!.L).wrist;
  const r = armJoints('R', THREE_ENDS.arms!.R).wrist;
  const x0 = l[0] - 26;
  const x1 = r[0] + 26;
  const y = Math.min(l[1], r[1]) - 52;
  const h = 64;
  const pw = (x1 - x0) / 3;
  return (
    <svg viewBox="0 0 496 543" className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible" aria-hidden data-three-ends>
      {[x0 + 4, x1 - 22].map((x) => (
        <g key={x}>
          <rect x={x} y={y + h - 4} width="18" height="62" fill={colors[x < 248 ? 0 : 2]} />
          {Array.from({ length: 4 }, (_, i) => <path key={i} d={`M${x + 2 + i * 4.6} ${y + h + 58} v14`} stroke={colors[x < 248 ? 0 : 2]} strokeWidth="2.6" />)}
        </g>
      ))}
      {colors.map((c, i) => (
        <g key={i}>
          <rect x={x0 + i * pw} y={y} width={pw + 0.5} height={h} fill={c} />
          <rect x={x0 + i * pw} y={y + 6} width={pw} height="5" fill={CREAM} opacity="0.85" />
          <rect x={x0 + i * pw} y={y + h - 11} width={pw} height="5" fill={CREAM} opacity="0.85" />
          <MarkGlyph game={games[i]!} x={x0 + i * pw + pw / 2 - 18} y={y + 14} s={1.5} color={CREAM} />
        </g>
      ))}
      <rect x={x0} y={y} width={x1 - x0} height={h} fill="none" stroke={INK} strokeOpacity="0.35" strokeWidth="3" />
      <path d={`M${x0 + 6} ${y + 3} H${x1 - 6} M${x0 + 6} ${y + h - 3} H${x1 - 6}`} stroke={CREAM} strokeWidth="1.6" {...STITCH} strokeDasharray="5 4" />
    </svg>
  );
}

/** All Ten: two rows of five dark woven squares across the chest, each square a game's mark (upper-canvas units). */
/** `animate`: the squares stitch on one by one, starting after that many seconds. */
export function AllTenChest({ animate }: { animate?: number } = {}) {
  const size = 22;
  const gap = 4;
  const x0 = 248 - (5 * size + 4 * gap) / 2;
  return (
    <svg viewBox="0 0 496 543" className="pointer-events-none absolute inset-x-0 top-0 w-full" aria-hidden data-all-ten>
      {GOAT_GAMES.map((g, i) => {
        const x = x0 + (i % 5) * (size + gap);
        const y = 352 + Math.floor(i / 5) * (size + gap);
        const d = (animate ?? 0) + i * 0.13;
        const square = (
          <>
            <rect x={x} y={y} width={size} height={size} rx="2.4" fill="#3A2708" />
            <path d={`M${x + 2} ${y + 6} H${x + size - 2} M${x + 2} ${y + 11} H${x + size - 2} M${x + 2} ${y + 16} H${x + size - 2}`} stroke="#000" strokeOpacity="0.25" strokeWidth="0.8" />
            <MarkGlyph game={g.id} x={x + 2} y={y + 2} s={(size - 4) / 24} color={OCHRE} />
          </>
        );
        if (animate === undefined) return <g key={g.id}>{square}</g>;
        return (
          <g key={g.id}>
            <motion.rect x={x - 1.5} y={y - 1.5} width={size + 3} height={size + 3} rx="3" fill="none" stroke={CREAM} strokeWidth="1.4" strokeDasharray="2.6 1.6" initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: 1, opacity: [1, 1, 0] }} transition={{ delay: d, duration: 0.35, opacity: { delay: d, duration: 0.6, times: [0, 0.7, 1] } }} />
            <motion.g initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: d + 0.22, duration: 0.18 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
              {square}
            </motion.g>
          </g>
        );
      })}
    </svg>
  );
}

/** All Ten's matte amber, and the plain shirt it is cut from (its silhouette masks a flat amber fill). */
export const AMBER = '#D08A1E';
export const ALL_TEN_JERSEY = 'jersey_yellow';
const SHIRT_URL = getAvatarPart(ALL_TEN_JERSEY)?.asset ?? '';
/** The amber shorts and socks under the shirt. */
export const ALL_TEN_LOWER: Partial<FullBodyColors> = { shorts: '#3A2708', shortsShade: '#2A1C05', socks: AMBER, sockShade: '#A86C12', sockBand: '#3A2708' };

/**
 * The shirt in flat matte amber: the plain jersey's own shape as a mask, clipped at the hem like the art under it
 * (it copies the clip from AvatarFullBody's art layer). Goes in AvatarFullBody's upper overlay.
 */
export function AmberShirt() {
  const [clip, setClip] = useState<string | undefined>(undefined);
  const mask = `url("${SHIRT_URL}")`;
  return (
    <div
      ref={(el) => {
        if (!el) return;
        let p = el.parentElement;
        let art: Element | null = null;
        while (p && !(art = p.querySelector(':scope > [data-clip-art]'))) p = p.parentElement;
        const c = art ? getComputedStyle(art).clipPath : undefined;
        if (c && c !== 'none' && c !== clip) setClip(c);
      }}
      className="pointer-events-none absolute inset-x-0 top-0"
      style={{ aspectRatio: '496 / 543', clipPath: clip }}
      data-amber-shirt
    >
      <div className="absolute" style={{ left: '13%', top: '44%', width: '70%', aspectRatio: '354 / 294', backgroundColor: AMBER, maskImage: mask, WebkitMaskImage: mask, maskSize: '100% 100%', WebkitMaskSize: '100% 100%' }} />
    </div>
  );
}

/** All Ten over the upper body: the amber shirt, then the ten squares. */
export function AllTenUpper() {
  return (
    <>
      <AmberShirt />
      <AllTenChest />
    </>
  );
}

export type Ball = 'plain' | 'finish';

/** The ball under the figure's boot (art units), drawn behind the figure. */
function BallUnder({ stance, ball }: { stance: Stance; ball: Ball }) {
  const b = stance.ball;
  const clip = useId();
  if (ball === 'finish') {
    return (
      <svg viewBox={`0 0 ${FULL_W} ${FULL_H}`} className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <g transform={`translate(${b.x - 150} ${b.y + BALL_R - 22}) skewX(-30)`}>
          {Array.from({ length: 2 }, (_, r) => Array.from({ length: 16 }, (_, c) => <rect key={`${r}${c}`} x={c * 19} y={r * 12} width="19" height="12" fill={(r + c) % 2 ? CREAM : INK} />))}
        </g>
        <defs>
          <clipPath id={clip}>
            <circle cx={b.x} cy={b.y} r={BALL_R} />
          </clipPath>
        </defs>
        <circle cx={b.x} cy={b.y} r={BALL_R} fill={CREAM} />
        <g clipPath={`url(#${clip})`} transform={`rotate(-24 ${b.x} ${b.y})`}>
          {Array.from({ length: 2 }, (_, r) => Array.from({ length: 9 }, (_, c) => ((r + c) % 2 === 0 ? <rect key={`${r}${c}`} x={b.x - BALL_R - 10 + c * 16} y={b.y - 8 + r * 16} width="16" height="16" fill={INK} /> : null)))}
          <text x={b.x} y={b.y - 16} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="30" fill={INK}>50</text>
        </g>
        <circle cx={b.x} cy={b.y} r={BALL_R} fill="none" stroke={INK} strokeWidth="7" />
      </svg>
    );
  }
  return (
    <svg viewBox={`0 0 ${FULL_W} ${FULL_H}`} className="absolute inset-0 size-full overflow-visible" aria-hidden>
      <circle cx={b.x} cy={b.y} r={BALL_R} fill="#F7F4EC" stroke={INK} strokeWidth="7" />
      <circle cx={b.x} cy={b.y} r={BALL_R * 0.36} fill={INK} />
    </svg>
  );
}

/** Your figure in the showdown pose with any of the worn rewards. */
export function RewardFigure({ look, threeEnds, allTen = false, stitchAllTen = false, tape = false, ball = 'plain', className }: {
  look: AvatarCustomization;
  /** Three Ends: the scarf's games (and their colours). */
  threeEnds?: { games: readonly [GoatGame, GoatGame, GoatGame]; colors: readonly [string, string, string] };
  allTen?: boolean;
  /** All Ten's unlock: the squares stitch onto your own shirt, then it fills amber (about 2.6 s). */
  stitchAllTen?: boolean;
  tape?: boolean;
  ball?: Ball;
  className?: string;
}) {
  const stance = threeEnds ? THREE_ENDS : STANCE_BY_ID.thumbs;
  const pose = useMemo(() => stancePose(stance, 1), [stance]);
  const [filled, setFilled] = useState(!stitchAllTen);
  useEffect(() => {
    if (!stitchAllTen) return;
    const id = window.setTimeout(() => setFilled(true), 1950);
    return () => window.clearTimeout(id);
  }, [stitchAllTen]);
  const amber = allTen && filled;
  const customization = useMemo(() => (amber ? { ...look, jersey: ALL_TEN_JERSEY } : look), [look, amber]);
  const upper = !allTen ? undefined : stitchAllTen ? (
    <>
      <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: filled ? 1 : 0 }} transition={{ duration: 0.4 }}>
        <AmberShirt />
      </motion.div>
      <AllTenChest animate={0.15} />
    </>
  ) : (
    <AllTenUpper />
  );
  return (
    <div className={cn('relative', className)} style={{ aspectRatio: `${FULL_W} / ${FULL_H}` }} data-reward-figure>
      <BallUnder stance={stance} ball={ball} />
      <AvatarFullBody customization={customization} pose={pose} movingArms={!!threeEnds} upperOverlay={upper} kit={amber ? ALL_TEN_LOWER : undefined} className="absolute inset-0 w-full" />
      {tape && <MatchdayTapeOnSleeve />}
      {threeEnds && <ThreeEndsScarf games={threeEnds.games} colors={threeEnds.colors} />}
    </div>
  );
}

/* ── Kit Check: a locker drawer slides out under the info panel, compartments filled, and stays open ── */

function Compartment({ label, fill, children }: { label: string; fill?: number; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-[3%] rounded-[6%] bg-[#0A1430] py-[6%] ring-1 ring-inset ring-white/10">
      <motion.div className="grid h-[52%] w-[70%] place-items-center" initial={fill === undefined ? false : { scale: 0, opacity: 0, y: '-40%' }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ delay: fill ?? 0, type: 'spring', stiffness: 320, damping: 17 }}>
        {children}
      </motion.div>
      <span className="text-[0.62em] font-extrabold uppercase tracking-[0.1em] text-white/70">{label}</span>
    </div>
  );
}

/** `fill`: the compartments fill one by one, starting after that many seconds. */
function Drawer({ fill }: { fill?: number }) {
  const at = (i: number) => (fill === undefined ? undefined : fill + i * 0.28);
  return (
    <div className="flex size-full gap-[3%] rounded-b-[10px] bg-[#6B3E22] p-[3%] pt-[4%]" data-kit-drawer>
      <Compartment label="Kit" fill={at(0)}>
        <svg viewBox="0 0 40 36" className="h-full" aria-hidden><path d="M12 2 L4 7 L1 15 L8 17 V34 H32 V17 L39 15 L36 7 L28 2 Q20 8 12 2 Z" fill="#D7262E" /><path d="M14 3 Q20 7 26 3" stroke={CREAM} strokeWidth="2" fill="none" /></svg>
      </Compartment>
      <Compartment label="Ball" fill={at(1)}>
        <svg viewBox="0 0 40 40" className="h-full" aria-hidden><circle cx="20" cy="20" r="17" fill={CREAM} stroke={INK} strokeWidth="2" /><circle cx="20" cy="20" r="6" fill={INK} /></svg>
      </Compartment>
      <Compartment label="Boots" fill={at(2)}>
        <svg viewBox="0 0 48 30" className="h-full" aria-hidden><path d="M4 6 H18 L22 16 L42 19 Q46 20 46 25 V27 H4 Z" fill="#E4B43C" /><path d="M8 27 v3 M16 27 v3 M30 27 v3 M40 27 v3" stroke={INK} strokeWidth="2.4" /></svg>
      </Compartment>
    </div>
  );
}

/** The drawer alone, sliding down out of the box's top edge once (and staying open): the showdown's card animation. */
export function KitCheckDrawer({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={cn('relative size-full overflow-hidden font-poppins text-[11px]', className)} data-kit-check-drawer>
      <motion.div className="absolute inset-0" initial={{ y: reduce ? '0%' : '-100%' }} animate={{ y: '0%' }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 20, delay: 1.3 }}>
        <Drawer />
      </motion.div>
    </div>
  );
}

/**
 * The info panel with the drawer under it. `animate`: the drawer slides out (and stays open); a replay button repeats
 * it. Otherwise the still (open).
 */
export function KitCheck({ name = 'YOU', animate = false, fill = false, className }: { name?: string; animate?: boolean; fill?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const [run, setRun] = useState(0);
  const moving = animate && !reduce;
  return (
    <div className={cn('relative w-56 font-poppins text-[12px]', className)} style={{ containerType: 'inline-size' }} data-kit-check>
      <div className="relative z-[2] rounded-[10px] bg-[#13234F] px-[6%] py-[5%] ring-1 ring-white/15">
        <p className="truncate text-[1.25em] font-extrabold uppercase leading-none text-white">{name}</p>
        <p className="mt-[0.4em] text-[0.75em] font-bold uppercase tracking-[0.12em] text-white/55">Legend · 2840 RP</p>
        <span className="absolute bottom-0 left-1/2 h-[6px] w-[22%] -translate-x-1/2 translate-y-1/2 rounded-full bg-[#3B2010]" aria-hidden />
      </div>
      <div className="relative z-[1] mx-[4%] h-[38cqw] overflow-hidden">
        <motion.div
          key={run}
          className="absolute inset-0"
          initial={{ y: moving ? '-100%' : '0%' }}
          animate={{ y: '0%' }}
          transition={moving ? { type: 'spring', stiffness: 170, damping: 20, delay: 0.35 } : { duration: 0 }}
        >
          <Drawer fill={fill && moving ? 0.95 : undefined} />
        </motion.div>
      </div>
      {animate && !fill && (
        <button type="button" onClick={() => setRun((n) => n + 1)} className="absolute -right-2 -top-2 z-[3] grid size-7 place-items-center rounded-full bg-white text-[#0E1B3D]" aria-label="Replay Kit Check" data-kit-replay>
          <RotateCcw className="size-3.5" />
        </button>
      )}
    </div>
  );
}
