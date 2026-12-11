'use client';

import type { ComponentType, SVGProps } from 'react';
import {
  Award, BadgeCheck, BookOpen, Crown, Flag, Footprints, Frame, Grid3X3, Hand, Landmark, LayoutGrid, Library, Link, ListOrdered, Medal,
  NotebookPen, Package, PartyPopper, Route, Shield, Shirt, Stamp, Sticker, Target, Timer, Trophy as TrophyIcon, Ruler,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import type { FullBodyColors } from '@/features/zone-match/zoneMatch.fullBody';
import { GoldenBallIcon } from '../art/GoldenBall';
import { TROPHIES, type TrophyId } from '../art/trophies';
import type { AwardDef, AwardItem, GoatGame } from '../catalog';
import { METAL, metalOf, type Metal } from './data';

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number | string }>;

/** A whistle (lucide has none): flat, for Quiz Match's golden item. */
function Whistle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 10h9l2-2h7v4l-5 1a6 6 0 1 1-13-3z" />
      <circle cx="9" cy="14" r="2" />
      <path d="M17 6V4" />
    </svg>
  );
}

const GAME_ICON: Record<GoatGame, Icon> = {
  'quiz-match': Whistle as Icon,
  'tic-tac-toe': Grid3X3,
  'darts-501': Target,
  tenable: ListOrdered,
  'football-draft': NotebookPen,
  'played-for-both': Shield,
  minesweeper: Flag,
  'what-minute': Timer,
  'closest-wins': Ruler,
  'name-chain': Link,
};

const KIND_ICON: Record<AwardItem['kind'], Icon> = {
  trophy: TrophyIcon, frame: Frame, title: BadgeCheck, ball: TrophyIcon, boots: Footprints, gloves: Hand, kit: Shirt,
  celebration: PartyPopper, armband: Award, sticker: Sticker, album_cover: BookOpen, game_item: TrophyIcon, stand_name: Landmark,
  statue: Landmark, pin: Award, featured_sticker: Sticker, card_animation: PartyPopper, pack: Sticker,
};

export const gameIcon = (g: GoatGame) => GAME_ICON[g];

/** An item as a flat metal token with its icon (golden items gold, others in their award's metal). */
export function ItemToken({ kind, game, icon, metal = 'gold', size = 28, dim = false, className }: { kind: AwardItem['kind']; game?: GoatGame; icon?: Icon; metal?: Metal; size?: number; dim?: boolean; className?: string }) {
  const I = icon ?? (kind === 'game_item' && game ? GAME_ICON[game] : KIND_ICON[kind]);
  const m = METAL[metal];
  if (kind === 'ball') {
    return <span className={className} style={{ width: size, height: size, display: 'inline-flex', flexShrink: 0, opacity: dim ? 0.35 : 1 }} aria-hidden><GoldenBallIcon metal={metal} className="size-full" /></span>;
  }
  return (
    <span
      className={className}
      style={{ width: size, height: size, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: dim ? 'rgba(255,255,255,0.06)' : m.base, boxShadow: dim ? 'inset 0 0 0 1px rgba(255,255,255,0.1)' : `inset 0 -${Math.max(2, size / 9)}px 0 ${m.dark}` }}
      aria-hidden
    >
      <I width={size * 0.56} height={size * 0.56} strokeWidth={2.4} style={{ color: dim ? 'rgba(255,255,255,0.35)' : m.ink }} />
    </span>
  );
}

/** The golden boots, as AvatarFullBody boot colours. */
export const GOLD_BOOT: Partial<FullBodyColors> = { boots: '#D4AF37', bootShade: '#A8740F', bootTrim: '#F1CB70', sole: '#5A4208', laces: '#FFF4C2' };
export const GOLD_BOOTS = { L: GOLD_BOOT, R: GOLD_BOOT };

/**
 * The Ever-present armband on the figure's left arm (upper canvas units, 496 × 543). `held`: the arm is lowered to grip
 * a trophy, so the band sits higher on the upper arm.
 */
export function Armband({ held = false }: { held?: boolean }) {
  const [x, y, r, w] = held ? [400, 372, -20, 46] : [392, 369, -14, 64];
  return (
    <svg viewBox="0 0 496 543" className="pointer-events-none absolute inset-x-0 top-0 w-full" aria-hidden data-armband={held ? 'held' : 'raised'}>
      <g transform={`rotate(${r} ${x} ${y})`}>
        <rect x={x - w / 2} y={y - 17} width={w} height="34" rx="6" fill="#D4AF37" stroke="#0E1B3D" strokeWidth="5" />
        <rect x={x - w / 2} y={y - 17} width={w} height="9" rx="4" fill="#F1CB70" />
      </g>
    </svg>
  );
}

/** The Perfect Season statue outside your stadium: a flat stone figure on a plinth. */
export function Statue({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 120" className={className} aria-hidden data-statue>
      <rect x="8" y="96" width="44" height="22" rx="2" fill="#6E7B86" />
      <rect x="8" y="96" width="44" height="5" fill="#8C99A4" />
      <circle cx="30" cy="20" r="8" fill="#B4BEC6" />
      <path d="M20 32h20l3 30h-6l-2 34h-6l-1-26-1 26h-6l-2-34h-6z" fill="#B4BEC6" />
      <path d="M40 34l12-14 4 3-12 16z" fill="#B4BEC6" />
      <rect x="49" y="12" width="9" height="12" rx="2" fill="#D4AF37" transform="rotate(20 53 18)" />
    </svg>
  );
}

export const trophyIdOf = (a: AwardDef) => a.trophy as TrophyId | undefined;
export const plateOf = (a: AwardDef) => a.plate ?? (a.when === 'era' ? 'S3–S6' : 'S3');

/**
 * A results trophy, drawn by the shared trophy set in its metal. `lit` false: the same outline as one flat silhouette.
 */
export function ResultTrophy({ award, lit = true, className }: { award: AwardDef; lit?: boolean; className?: string }) {
  const id = trophyIdOf(award);
  if (!id) return null;
  const { Component } = TROPHIES[id];
  return (
    <span className={cn('inline-flex justify-center', className)} style={lit ? undefined : { filter: 'brightness(0) invert(1)', opacity: 0.075 }}
      role="img" aria-label={award.name} data-trophy={award.id} data-lit={lit || undefined}>
      <Component metal={award.metal} plate={plateOf(award)} spot={9} className="h-full w-auto" />
    </span>
  );
}

/** The thing a during-season award gives you to wear or use, as its token (the trophies are for results only). */
const AWARD_ICON: Partial<Record<string, Icon>> = {
  'album-page': Stamp, treble: Shield, 'hall-of-famer': Medal, 'complete-cabinet': Library, 'every-title': BadgeCheck,
  'full-locker': Package, 'road-complete': Route, 'perfect-season': Crown, collector: BookOpen, 'grand-slam': Shirt, 'all-extras': LayoutGrid,
};
export function AwardToken({ award, lit = true, size = 44, className }: { award: AwardDef; lit?: boolean; size?: number; className?: string }) {
  const item = award.items.find((i) => i.kind !== 'trophy') ?? award.items[0];
  return <ItemToken kind={item.kind} game={award.game} icon={AWARD_ICON[award.id]} metal={metalOf(award)} size={size} dim={!lit} className={className} />;
}
