'use client';

/**
 * Shared parts of the completion unlock (COMPLETION-AWARDS-DESIGN §3): timers, the stage's card size, the player's
 * card in every completion frame with its woven tag, and the demo's invented picks (the three GOAT games, the pins).
 */

import { starPackOfItem } from '@/features/star-packs/catalog';
import { isStarItem } from '@/features/star-packs/types';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { FlairFrame } from '@/features/flair/FlairFrame';
import { tierLabel as labelOf, type Tier } from '@/features/flair/catalog';
import { ClassicIcon, type ClassicId } from '@/features/flair/art/BadgeIcons';
import type { GoatGame } from '@/features/awards/catalog';
import { StadiumArt } from '@/features/stadiums/art/StadiumArt';
import type { StadiumId } from '@/features/stadiums/art/scenes';
import { AlbumFrame, CabinetFrame, CompletionCard, FinisherFrame, FRAME_TAG, FRAME_WINDOW, SashFrame, TenFrame, WhiteCardFrame, WovenTag, type SashBand, type TagFamily } from '@/features/awards/art/completion';
import type { You } from './figure';

/** Steps at the given times (ms) after mount; reduced motion: the last step at once. */
export function useSteps(at: number[]): number {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const key = at.join(',');
  useEffect(() => {
    if (reduce) return;
    const ids = key.split(',').map((ms, i) => window.setTimeout(() => setStep(i + 1), Number(ms)));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [key, reduce]);
  return reduce ? at.length : step;
}

/** 0 → 1 over `ms`, starting `delay` ms after mount (rAF); reduced motion: 1. */
export function useTween(ms: number, delay = 0): number {
  const reduce = useReducedMotion();
  const [p, setP] = useState(0);
  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (now: number) => {
      const v = Math.min(1, Math.max(0, (now - t0) / ms));
      setP(v);
      if (v < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ms, delay, reduce]);
  return reduce ? 1 : p;
}

/** A rubber stamp slamming down. */
export function Slam({ children, className, style, rotate = -10, delay = 0 }: { children: ReactNode; className?: string; style?: CSSProperties; rotate?: number; delay?: number }) {
  return (
    <motion.div className={className} style={style} initial={{ scale: 2.2, opacity: 0, rotate: rotate - 10 }} animate={{ scale: 1, opacity: 1, rotate }} transition={{ delay, type: 'spring', stiffness: 520, damping: 26, opacity: { delay, duration: 0.08 } }}>
      {children}
    </motion.div>
  );
}

/** The card's width on the stage: as big as fits under the header, never past 240 px. */
export const STAGE_CARD_W = 'min(56vw, 240px, calc((100dvh - 250px) * 0.6))';

/** Flat family colours (the woven tags' cloth), for the progress notch and accents. */
export const FAMILY_INK: Record<string, string> = {
  album: '#D7262E',
  games: '#F1CB70',
  cabinet: '#B07A4E',
  everyday: '#0E9A97',
  locker: '#2F5FD0',
  road: '#2B9A4A',
  capstone: '#F3EBD6',
};

/** The demo player (invented): GOAT in these three games, their sash colours, their pinned badges. */
export const DEMO_GOATS: GoatGame[] = ['darts-501', 'tenable', 'tic-tac-toe'];
export const DEMO_SASH: readonly [SashBand, SashBand, SashBand] = [
  { game: 'darts-501', color: '#D93A3A' },
  { game: 'tenable', color: '#F2B705' },
  { game: 'tic-tac-toe', color: '#1CB0F6' },
];
export const DEMO_PINS: ClassicId[] = ['hat_trick_hero', 'clean_sheet', 'winning_streak'];
/** The completion date stamped on the Ten frame (never a "No. x of y"). */
export const DEMO_DATE = '14 FEB 2027';
export const DEMO_TIER: Tier = 'Legend';
export const DEMO_RP = '2860RP';

export function Pin({ id }: { id: ClassicId }) {
  return (
    <svg viewBox="0 0 64 64" className="size-full overflow-visible" aria-hidden>
      <ClassicIcon id={id} />
    </svg>
  );
}

export type CardKind = 'tier' | 'album' | 'sash' | 'ten' | 'cabinet' | 'white' | 'finisher';

/**
 * Where each card's own tag sits, in card units (200 × 320): the sewing tag lands exactly there. The frames' come from
 * the art (FRAME_TAG); the rank card is a shield, so its tag sits up inside the straight edge.
 */
export const TAG_AT: Record<CardKind, { x: number; y: number; w: number }> = { ...FRAME_TAG, tier: { x: 14, y: 244, w: 40 } };

/**
 * The player's card: a completion frame (or, for awards that give no frame, the rank frame they wear) with the figure
 * and the woven tag. `tag`: its draw-on (0 hidden … 1); undefined: sewn.
 */
export function MomentCard({ kind, you, family = 'season', tag, tier = DEMO_TIER, rp = DEMO_RP, figure, badges, filled, stamped, sewn, frameLayer, scene = false, className, style }: {
  kind: CardKind;
  you: You;
  /** The tag sewn on a rank card (the frames carry the season tag). */
  family?: TagFamily;
  tag?: number;
  tier?: Tier;
  rp?: string;
  figure?: ReactNode;
  /** The Cabinet frame's 3 pins. */
  badges?: readonly ReactNode[];
  /** Ten frame: patches in so far, and whether the postmark is struck (the beat drives them). */
  filled?: number;
  stamped?: boolean;
  /** White card: family tags sewn so far. */
  sewn?: number;
  /** Replaces the frame art (a beat that builds the frame up). */
  frameLayer?: ReactNode;
  /** Your home stadium in the frame's window (the big moments' end card, as the showdown draws it). */
  scene?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const withScene = scene && kind !== 'tier';
  const frame = frameLayer ?? frameOf(kind, { tag, badges, tier, filled, stamped, sewn, backdrop: !withScene });
  const stadium: StadiumId = you.stadium === 'road' ? 'floodlit' : isStarItem(you.stadium) ? (starPackOfItem(you.stadium)?.ground ?? 'floodlit') as StadiumId : you.stadium;
  return (
    <div className={className ?? 'relative w-full'} style={style} data-moment-card={kind}>
      <CompletionCard frame={frame} scene={withScene ? <Scene kind={kind as Exclude<CardKind, 'tier'>} stadium={stadium} /> : undefined} look={you.look} tierLabel={labelOf(tier)} rpLabel={rp} figure={figure} className="w-full" />
      {kind === 'tier' && <TagAt kind="tier" family={family} progress={tag} />}
    </div>
  );
}

interface FrameOpts {
  tag?: number;
  badges?: readonly ReactNode[];
  tier: Tier;
  filled?: number;
  stamped?: boolean;
  sewn?: number;
  backdrop: boolean;
}

function frameOf(kind: CardKind, { tag, badges, tier, filled, stamped, sewn, backdrop }: FrameOpts): ReactNode {
  switch (kind) {
    case 'tier':
      return <FlairFrame frame={{ kind: 'tier', tier }} />;
    case 'album':
      return <AlbumFrame tagProgress={tag} backdrop={backdrop} />;
    case 'sash':
      return <SashFrame bands={DEMO_SASH} tagProgress={tag} backdrop={backdrop} />;
    case 'ten':
      return <TenFrame date={DEMO_DATE} filled={filled} stamped={stamped} tagProgress={tag} backdrop={backdrop} />;
    case 'cabinet':
      return <CabinetFrame badges={badges ?? DEMO_PINS.map((id) => <Pin key={id} id={id} />)} tagProgress={tag} backdrop={backdrop} />;
    case 'white':
      return <WhiteCardFrame sewn={sewn} tagProgress={tag} backdrop={backdrop} />;
    case 'finisher':
      return <FinisherFrame tagProgress={tag} backdrop={backdrop} />;
  }
}

/** Your stadium at night over a strip of pitch, in the frame's window (the showdown's backdrop). */
export function Scene({ kind, stadium }: { kind: Exclude<CardKind, 'tier'>; stadium: StadiumId }) {
  const w = FRAME_WINDOW[kind];
  return (
    <div className="absolute overflow-hidden bg-[#0B1A2E]" style={{ left: `${w.x / 2}%`, top: `${(w.y / 320) * 100}%`, width: `${w.w / 2}%`, height: `${(w.h / 320) * 100}%` }} data-card-scene={stadium}>
      <div className="absolute inset-x-0 bottom-[19%] top-0">
        <StadiumArt id={stadium} night animate={false} align="xMidYMax" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[22%]" style={{ background: 'repeating-linear-gradient(90deg, #123B22 0 12%, #174829 12% 24%)' }} />
    </div>
  );
}

/** A woven tag placed in card units over a card (the rank card's tag, and the big tag being sewn). */
export function TagAt({ kind, family, progress, scale = 1 }: { kind: CardKind; family: TagFamily; progress?: number; scale?: number }) {
  const a = TAG_AT[kind];
  return (
    <div className="pointer-events-none absolute" style={{ left: `${(a.x / 200) * 100}%`, top: `${(a.y / 320) * 100}%`, width: `${(a.w / 200) * 100}%`, transform: scale === 1 ? undefined : `scale(${scale})`, transformOrigin: 'center' }} data-tag-at={kind}>
      <WovenTag family={family} progress={progress} className="block w-full" />
    </div>
  );
}
