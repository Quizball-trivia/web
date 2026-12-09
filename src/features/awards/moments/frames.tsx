'use client';

/**
 * Every card frame a player can wear, as one list for the dev views (the showdown lab's picker set): the six cloth
 * completion frames, the rank frames Academy → GOAT, the results frames, Weekend League, the Season Road frame and
 * the store frames. Each draws on its own, or with your figure standing in it, at any width.
 */

import type { ReactNode } from 'react';
import { FlairFrame, type FrameRef } from '@/features/flair/FlairFrame';
import { FrameWindowFigure } from '@/features/flair/FrameWindowFigure';
import { RARITY_LABEL, STORE_FRAME_BY_ID, TIERS, tierLabel, type StoreFrameId, type Tier } from '@/features/flair/catalog';
import { COMPLETION_FRAME_OPTIONS, EARNED_FRAMES, STORE_FRAMES_SHOWN, frameRef } from '@/features/showdown/loadout';
import type { AvatarCustomization } from '@/types/game';
import { awardById, type AwardDef } from '../catalog';
import { completionFrameB } from '../art/completion/framesB';
import { COMPLETION_ART, completionFrame } from '../profile/completion';

export type FrameGroup = 'cloth' | 'tier' | 'results' | 'wl' | 'road' | 'store';

export interface FrameChoice {
  /** URL id: 'completion:collector', 'tier:GOAT', 'earned:golden-ball', 'wl:1', 'road', 'store:frame_greece'. */
  id: string;
  name: string;
  group: FrameGroup;
  /** The rank the card shows (the rank frames draw this tier). */
  tier: Tier;
  /** Cloth frames: 'b' draws the bolder iteration (art/completion/framesB). */
  variant?: 'a' | 'b';
}

export const isB = (c: FrameChoice) => c.group === 'cloth' && c.variant === 'b';
/** The cloth frame art for this choice (variant A or B), or null for other frames. */
export function clothArt(c: FrameChoice, o: { backdrop?: boolean } = {}): ReactNode {
  const cloth = clothOf(c);
  if (!cloth) return null;
  return isB(c) ? completionFrameB(cloth) : completionFrame(cloth, { date: '14 FEB 2027', backdrop: o.backdrop });
}

export const GROUP_NAME: Record<FrameGroup, string> = {
  cloth: 'Season 3 completion · cloth',
  tier: 'Rank frames',
  results: 'Season results',
  wl: 'Weekend League',
  road: 'Season Road',
  store: 'Store',
};

export const FRAME_CHOICES: FrameChoice[] = [
  ...COMPLETION_FRAME_OPTIONS.map((f) => ({ id: `completion:${f.id}`, name: f.name, group: 'cloth' as const, tier: 'Legend' as Tier })),
  ...TIERS.map((t) => ({ id: `tier:${t}`, name: tierLabel(t), group: 'tier' as const, tier: t })),
  ...EARNED_FRAMES.map((f) => ({ id: `earned:${f.id}`, name: f.name, group: 'results' as const, tier: 'GOAT' as Tier })),
  ...([1, 2, 3] as const).map((n) => ({ id: `wl:${n}`, name: `Weekend League · ${['1st', '2nd', '3rd'][n - 1]}`, group: 'wl' as const, tier: 'GOAT' as Tier })),
  { id: 'road', name: 'Season Road · Finisher', group: 'road', tier: 'Legend' },
  ...STORE_FRAMES_SHOWN.map((id) => ({ id: `store:${id}`, name: STORE_FRAME_BY_ID[id].name, group: 'store' as const, tier: 'Legend' as Tier })),
];
export const DEFAULT_FRAME = 'completion:collector';
export const choiceById = (id: string | null | undefined) => FRAME_CHOICES.find((c) => c.id === id) ?? null;

/** The cloth frame's award id ('collector', …), or null. */
export const clothOf = (c: FrameChoice) => (c.group === 'cloth' ? (c.id.slice(11) as keyof typeof COMPLETION_ART) : null);
/** The showdown lab's choice string for this frame. */
export const labChoice = (c: FrameChoice) => (c.group === 'tier' ? 'tier' : c.id);
/** The FrameRef the card is laid out by (cloth frames use the rank card's layout). */
export const refOf = (c: FrameChoice, nick: string): FrameRef => frameRef(labChoice(c), c.tier, nick);

/** The award that gives this frame, if one does. */
export function awardOf(c: FrameChoice): AwardDef | null {
  const id = c.group === 'cloth' ? c.id.slice(11) : c.group === 'results' ? c.id.slice(7) : null;
  return id ? awardById(id) ?? null : null;
}

/** The frame's rarity, as the unlock card and the store colour it. */
export function rarityOf(c: FrameChoice): AwardDef['rarity'] {
  const a = awardOf(c);
  if (a) return a.rarity;
  if (c.group === 'store') return STORE_FRAME_BY_ID[c.id.slice(6) as StoreFrameId].rarity;
  if (c.group === 'wl') return 'legendary';
  if (c.group === 'road') return 'epic';
  return c.tier === 'GOAT' || c.tier === 'Legend' ? 'legendary' : c.tier === 'World-Class' || c.tier === 'Captain' ? 'epic' : 'rare';
}

/** How you get it, in plain words (catalogue fields; prices from the store catalogue). */
export function sourceOf(c: FrameChoice): { how: string; lines: string[] } {
  const a = awardOf(c);
  if (a && c.group === 'cloth') {
    return {
      how: `${a.name}: ${a.how}`,
      lines: [`Unlocks during the season, the moment you complete it · usually ${a.perSeason} players a season`, `Rewards: ${a.items.map((i) => i.name).join(' · ')}`],
    };
  }
  if (a) return { how: `${a.name}: ${a.how}`, lines: [`Season result, given once at the season close · usually ${a.perSeason} ${a.perSeason === '1' ? 'player' : 'players'}`, `Rewards: ${a.items.map((i) => i.name).join(' · ')}`] };
  if (c.group === 'tier') return { how: `Reach ${tierLabel(c.tier)} in a game's ranked`, lines: ['Free: your card wears the frame of your rank in the game you are playing, and changes as you move up or down'] };
  if (c.group === 'wl') return { how: `Finish ${c.name.slice(17)} in a Weekend League`, lines: ['Weekend League prize frame, engraved with the season and place'] };
  if (c.group === 'road') return { how: 'Season Road: finish the road (level 50)', lines: ['A Season Road reward, stamped with the season'] };
  const f = STORE_FRAME_BY_ID[c.id.slice(6) as StoreFrameId];
  return { how: `Store · ${f.price.toLocaleString('en')} coins`, lines: [`${RARITY_LABEL[f.rarity]} frame${f.group === 'country' ? ' · country set' : f.group === 'starter' ? ' · starter set' : ''}`] };
}

/** The frame art alone (200:320), filling its box. */
export function FrameArt({ c, nick, words = false }: { c: FrameChoice; nick: string; words?: boolean }): ReactNode {
  if (clothOf(c)) return clothArt(c);
  return <FlairFrame frame={refOf(c, nick)} size={words ? 'card' : 'row'} words={words} />;
}

/** The frame with your figure standing in it, `width` px wide. */
export function FramedYou({ c, look, nick, width, className }: { c: FrameChoice; look: AvatarCustomization; nick: string; width: number; className?: string }) {
  return (
    <span className={className ?? 'relative block shrink-0'} style={{ width, height: Math.round((width * 320) / 200) }} data-framed={c.id}>
      <span className="absolute inset-0">
        <FrameArt c={c} nick={nick} words={width >= 120} />
      </span>
      <FrameWindowFigure frame={refOf(c, nick)} customization={look} cardWidth={width} />
    </span>
  );
}
