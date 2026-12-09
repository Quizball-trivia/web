'use client';

/**
 * The honour marks other players see: small icons after a name (at most 3, then "+N"), the GOAT stamp and the
 * Ever-present armband. Results show their real trophy (features/awards/art), small; during-season awards have our
 * own flat marks and never a trophy.
 */

import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GoldenBallIcon, type BallMetal } from '@/features/awards/art/GoldenBall';
import { TROPHIES, type TrophyId } from '@/features/awards/art/trophies';
import { awardById } from '@/features/awards/catalog';
import { cn } from '@/lib/utils';

export const GOLD = { base: '#D4AF37', dark: '#8A6A12', light: '#F1D77A', ink: '#3A2A00' } as const;

export type HonourId =
  /* Results (after the season, engraved S3): trophies you lift. */
  | 'golden-ball'
  | 'silver-ball'
  | 'bronze-ball'
  | 'season-cup'
  | 'golden-boot'
  | 'silver-boot'
  | 'bronze-boot'
  | 'golden-glove'
  | 'playmaker'
  | 'the-wall'
  | 'challenger-cup'
  | 'nations-globe'
  | 'team-of-season'
  | 'breakthrough'
  /* During the season (complete it, wear it): no trophy, no season engraving. */
  | 'grand-slam'
  | 'goat'
  | 'treble'
  | 'ever-present';

type BallId = 'golden-ball' | 'silver-ball' | 'bronze-ball';
export const BALL_METAL: Record<BallId, BallMetal> = { 'golden-ball': 'gold', 'silver-ball': 'silver', 'bronze-ball': 'bronze' };
const isBall = (id: HonourId): id is BallId => id in BALL_METAL;

/** The results drawn as their real trophy, small. */
const TROPHY_OF: Partial<Record<HonourId, { trophy: TrophyId; metal: BallMetal }>> = {
  'season-cup': { trophy: 'season-cup', metal: 'gold' },
  'golden-boot': { trophy: 'boot', metal: 'gold' },
  'silver-boot': { trophy: 'boot', metal: 'silver' },
  'bronze-boot': { trophy: 'boot', metal: 'bronze' },
  'golden-glove': { trophy: 'glove', metal: 'gold' },
  playmaker: { trophy: 'playmaker', metal: 'gold' },
  'the-wall': { trophy: 'the-wall', metal: 'gold' },
  'challenger-cup': { trophy: 'challenger-cup', metal: 'silver' },
  'nations-globe': { trophy: 'nations-globe', metal: 'gold' },
  'team-of-season': { trophy: 'team-of-season', metal: 'gold' },
  breakthrough: { trophy: 'breakthrough', metal: 'gold' },
};
export const trophyOf = (id: HonourId) => TROPHY_OF[id];

/** A held honour; GOATs are one mark with a count ("GOAT ×3"); a Season Cup names its game. */
export interface Held {
  id: HonourId;
  count?: number;
  games?: string[];
}

/** Which marks win the 3 places after a name: results first, then what was completed this season. */
const ORDER: HonourId[] = ['golden-ball', 'silver-ball', 'bronze-ball', 'season-cup', 'golden-boot', 'golden-glove', 'playmaker', 'the-wall', 'challenger-cup', 'nations-globe', 'silver-boot', 'bronze-boot', 'breakthrough', 'team-of-season', 'grand-slam', 'goat', 'treble', 'ever-present'];

export function honourName(h: Held): string {
  if (h.id === 'goat') return `GOAT${h.count && h.count > 1 ? ` ×${h.count}` : ''}${h.games?.length ? ` (${h.games.join(', ')})` : ''}`;
  if (h.id === 'season-cup') return `${h.games?.[0] ?? ''} Season Cup S3`.trim();
  const name = awardById(h.id)?.name ?? h.id;
  return TROPHY_OF[h.id] || isBall(h.id) ? `${name} S3` : name;
}

const ICON: Record<'goat' | 'treble' | 'grand-slam' | 'ever-present', () => ReactNode> = {
  goat: () => <GoatGlyph />,
  // A crest, not a cup: Treble is completed during the season, and only results are trophies.
  treble: () => (
    <>
      <path d="M12 2.5l8 3v6.2c0 5-3.4 8.4-8 9.8-4.6-1.4-8-4.8-8-9.8V5.5z" fill={GOLD.base} stroke={GOLD.dark} strokeWidth="1.3" />
      <circle cx="8.6" cy="11" r="1.6" fill={GOLD.ink} />
      <circle cx="12" cy="11" r="1.6" fill={GOLD.ink} />
      <circle cx="15.4" cy="11" r="1.6" fill={GOLD.ink} />
    </>
  ),
  'grand-slam': () => (
    <>
      <circle cx="12" cy="12" r="10" fill={GOLD.ink} stroke={GOLD.base} strokeWidth="2" />
      <polygon points="12,5 13.9,9.8 19,10.1 15,13.3 16.3,18.3 12,15.5 7.7,18.3 9,13.3 5,10.1 10.1,9.8" fill={GOLD.base} />
    </>
  ),
  'ever-present': () => (
    <>
      <rect x="2.5" y="7" width="19" height="10" rx="2.5" fill={GOLD.base} stroke={GOLD.dark} strokeWidth="1.3" />
      <path d="M8.2 12c0-1.4 1.2-2.2 2.2-1.4L12 12l1.6 1.4c1 .8 2.2 0 2.2-1.4s-1.2-2.2-2.2-1.4L12 12l-1.6 1.4c-1 .8-2.2 0-2.2-1.4z" fill="none" stroke={GOLD.ink} strokeWidth="1.4" />
    </>
  ),
};

/** Our goat: horns, ears, face and beard (no borrowed mark). */
export function GoatGlyph({ fill = GOLD.base, ink = GOLD.ink }: { fill?: string; ink?: string }) {
  return (
    <>
      <path d="M9.2 8.6C6.6 7.4 5.6 4.6 7.4 2.4M14.8 8.6c2.6-1.2 3.6-4 1.8-6.2" stroke={fill} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <path d="M8.4 9.4L3.6 10.6l4.6 1.6M15.6 9.4l4.8 1.2-4.6 1.6" fill={fill} />
      <path d="M8 8.8Q12 6.8 16 8.8L15 16.6Q12 19.6 9 16.6Z" fill={fill} />
      <path d="M10.8 18l1.2 4 1.2-4" fill={fill} />
      <circle cx="10.4" cy="11.6" r="0.95" fill={ink} />
      <circle cx="13.6" cy="11.6" r="0.95" fill={ink} />
    </>
  );
}

function HonourGlyph({ honour, size, label }: { honour: Held; size: number; label: string }) {
  if (isBall(honour.id)) {
    return (
      <span role="img" aria-label={label} className="inline-flex" style={{ width: size, height: size }}>
        <GoldenBallIcon metal={BALL_METAL[honour.id]} className="size-full" />
      </span>
    );
  }
  const t = TROPHY_OF[honour.id];
  if (t) {
    const { Component } = TROPHIES[t.trophy];
    // Trophies are 2:3: a little taller than the round marks, same width.
    return (
      <span role="img" aria-label={label} className="inline-flex justify-center" style={{ width: size, height: Math.round(size * 1.25) }}>
        <Component metal={t.metal} plate="" className="h-full w-auto" />
      </span>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} role="img" aria-label={label}>
      {ICON[honour.id as keyof typeof ICON]()}
    </svg>
  );
}

export function HonourIcon({ honour, size = 16, className }: { honour: Held; size?: number; className?: string }) {
  const label = honourName(honour);
  return (
    <span className={cn('relative inline-flex shrink-0 items-center', className)} title={label} data-honour={honour.id}>
      <HonourGlyph honour={honour} size={size} label={label} />
      {honour.id === 'goat' && (honour.count ?? 1) > 1 && (
        <span className="ml-px font-poppins font-black leading-none text-[#F1D77A]" style={{ fontSize: Math.max(8, size * 0.6) }}>×{honour.count}</span>
      )}
    </span>
  );
}

/** The marks after a name: the 3 highest, then "+N" (the rest are on the profile). */
export function HonourIcons({ honours, max = 3, size = 16, className }: { honours: Held[]; max?: number; size?: number; className?: string }) {
  if (!honours.length) return null;
  const sorted = [...honours].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  const shown = sorted.slice(0, max);
  const more = sorted.length - shown.length;
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1', className)} data-honour-icons={sorted.length}>
      {shown.map((h) => <HonourIcon key={h.id} honour={h} size={size} />)}
      {more > 0 && (
        <span className="rounded-full bg-white/12 px-1 font-poppins font-extrabold leading-none text-white/75" style={{ fontSize: Math.max(9, size * 0.6), paddingBlock: 2 }} title={sorted.slice(max).map(honourName).join(', ')}>
          +{more}
        </span>
      )}
    </span>
  );
}

/**
 * The GOAT stamp a holder carries on their card in that game. Earned during the season, so no season is engraved.
 * Inked, slightly turned, flat gold; `tone`: on a light card (the green "you" colour) the ink goes dark.
 */
export function GoatStamp({ game, size = 'md', tone = 'gold', className }: { game: string; size?: 'sm' | 'md'; tone?: 'gold' | 'dark'; className?: string }) {
  const ink = tone === 'dark' ? '#14213D' : GOLD.base;
  const sm = size === 'sm';
  return (
    <span
      className={cn('inline-flex -rotate-6 items-center gap-1 rounded-md border-2 font-poppins uppercase leading-none', sm ? 'px-1 py-0.5' : 'px-1.5 py-1', className)}
      style={{ borderColor: ink, color: ink, outline: `1px solid ${ink}`, outlineOffset: 1.5 }}
      role="img"
      aria-label={`GOAT · ${game}`}
      data-goat-stamp={game}
    >
      <svg viewBox="0 0 24 24" width={sm ? 14 : 20} height={sm ? 14 : 20} aria-hidden>
        <GoatGlyph fill={ink} ink={tone === 'dark' ? GOLD.base : '#14213D'} />
      </svg>
      <span className="flex flex-col">
        <span className={cn('font-black tracking-[0.08em]', sm ? 'text-[10px]' : 'text-[13px]')}>GOAT</span>
        <span className={cn('font-bold tracking-[0.04em] opacity-90', sm ? 'text-[6.5px]' : 'text-[8px]')}>{game}</span>
      </span>
    </span>
  );
}

/** The Ever-present armband on a full-body figure (the upper body's art units, 496 × 543; same spot as the captain's). */
export const ARMBAND_AT = { x: 394, y: 365, angle: -47.3 };
export function EverPresentArmband() {
  return (
    <svg className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible" style={{ aspectRatio: '496 / 543' }} viewBox="0 0 496 543" aria-hidden data-armband>
      <g transform={`translate(${ARMBAND_AT.x} ${ARMBAND_AT.y}) rotate(${ARMBAND_AT.angle})`}>
        <rect x={-27} y={-9.5} width={54} height={19} rx={4} fill={GOLD.base} stroke="#14213D" strokeWidth={2.4} />
        <rect x={-25} y={-7.5} width={50} height={3} rx={1.5} fill={GOLD.light} />
        <path d="M-10 0c0-4 3.4-6 6.2-3.8L0 0l3.8 3.8C6.6 6 10 4 10 0s-3.4-6-6.2-3.8L0 0l-3.8 3.8C-6.6 6-10 4-10 0z" fill="none" stroke="#14213D" strokeWidth={2.6} />
      </g>
    </svg>
  );
}

/** Honour art appearing in place (a small pop; with reduced motion, motion's config turns it into a plain fade). */
export function Reveal({ on, children, className, delay = 0 }: { on: boolean; children: ReactNode; className?: string; delay?: number }) {
  return (
    <AnimatePresence initial={false}>
      {on && (
        <motion.span
          className={cn('inline-block', className)}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 24, delay }}
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );
}
