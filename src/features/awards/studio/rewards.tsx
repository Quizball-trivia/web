'use client';

/**
 * Reward Studio: each during-season award's rewards in the current set (the catalogue, through the ceremony's own
 * reward list), the v3 proposal (rewards/proposal.ts) and v5 (./v5), each with its art, slot, a one-line why, and what it puts
 * on the player (`Worn`).
 */

import type { ReactNode } from 'react';
import { awardById, type AwardDef } from '../catalog';
import type { AlbumPage } from '../ceremony/album';
import { specOf } from '../ceremony/completion';
import type { You } from '../ceremony/figure';
import { heroOf } from '../rewards/proposal';
import { HeroArtView } from '../rewards/v3';
import type { Worn } from './worn';
import { V5, V5_KEEPS_CURRENT } from './v5';

export type SetId = 'current' | 'v3' | 'v5';

export interface WearDef {
  id: string;
  name: string;
  slot: string;
  why: string;
  art: ReactNode;
  /** What it puts on the player; null: nothing to wear (a pack, a cover, a celebration in the locker). */
  worn: Partial<Worn> | null;
}

export const STUDIO_FAMILIES: { name: string; ids: string[] }[] = [
  { name: 'Shmanini album', ids: ['album-page', 'collector', 'all-extras'] },
  { name: 'Games', ids: ['goat-darts-501', 'treble', 'grand-slam'] },
  { name: 'Cabinet', ids: ['hall-of-famer', 'complete-cabinet', 'every-title'] },
  { name: 'Every day', ids: ['ever-present'] },
  { name: 'Locker', ids: ['full-locker'] },
  { name: 'Season Road', ids: ['road-complete'] },
  { name: 'Capstone', ids: ['perfect-season'] },
];
export const STUDIO_IDS = STUDIO_FAMILIES.flatMap((f) => f.ids);
export const studioName = (a: AwardDef) => (a.game ? 'GOAT ×10 (Darts 501 shown)' : a.name);
/** Any GOAT award id falls on the GOAT entry. */
export const studioId = (id: string | null) => (id?.startsWith('goat-') ? 'goat-darts-501' : id && STUDIO_IDS.includes(id) ? id : 'collector');

/** Today's rewards, in the ceremony's reward order: what each one puts on the player. */
const CURRENT_WORN: Record<string, (Partial<Worn> | null)[]> = {
  'album-page': [{ crest: true }, null],
  collector: [{ frame: 'collector' }, null, null, { title: { text: 'Collector', kind: 'plain' } }],
  'all-extras': [{ sticker: 'holo' }],
  'goat-darts-501': [{ special: 'goat-darts-501' }],
  treble: [{ frame: 'treble' }],
  'grand-slam': [{ goldKit: true }, { frame: 'grand-slam' }],
  'hall-of-famer': [null],
  'complete-cabinet': [{ frame: 'complete-cabinet' }, { title: { text: 'Full Cabinet', kind: 'plain' } }],
  'every-title': [{ title: { text: 'Name on the Shirt', kind: 'woven' } }],
  'ever-present': [{ dayBand: true }],
  'full-locker': [{ locker: true }],
  'road-complete': [{ frame: 'road-complete' }, { title: { text: 'Finisher', kind: 'plain' } }, null],
  'perfect-season': [{ frame: 'perfect-season' }, { statue: true }, { title: { text: 'Perfect Season S3', kind: 'marble' } }],
};

/** v3: the hero reward's mark on the player. */
const V3_WORN: Record<string, Partial<Worn>> = {
  'album-page': { crest: true },
  collector: { frame: 'last-space' },
  'all-extras': { sticker: 'no00' },
  goat: { mark: 'darts-501' },
  treble: { threeEnds: true },
  'grand-slam': { allTen: true },
  'complete-cabinet': { quilt: true },
  'every-title': { title: { text: 'Name on the Shirt', kind: 'roll' } },
  'ever-present': { tape: true },
  'full-locker': { drawer: true },
  'road-complete': { ball: 'finish' },
  'perfect-season': { ground: 'finished' },
};

const KIND_SLOT: Record<string, string> = {
  frame: 'Frame', title: 'Title', pin: 'Pinned badge', pack: 'Pack', album_cover: 'Album cover', sticker: 'Sticker', featured_sticker: 'Featured sticker',
  game_item: 'Game item', kit: 'Kit', armband: 'Armband', card_animation: 'Card animation', celebration: 'Celebration', statue: 'Stadium',
};

export function wearsOf(award: AwardDef, set: SetId, you: You, page: AlbumPage | null): WearDef[] {
  if (set === 'v5') {
    const key = award.game ? 'goat' : award.id;
    if (!V5_KEEPS_CURRENT.has(key)) return (V5[key] ?? []).map((r) => ({ id: `v5:${r.id}`, name: r.name, slot: r.slot, why: r.why, art: r.art(you), worn: r.worn }));
  }
  if (set === 'v3') {
    const key = award.game ? 'goat' : award.id;
    const h = heroOf(key);
    if (!h) return [];
    return [{ id: `${key}:hero`, name: h.name + (h.plus ? ` ${h.plus}` : ''), slot: h.slot, why: h.looks, art: <HeroArtView k={h.art} you={you} />, worn: V3_WORN[key] ?? null }];
  }
  const spec = specOf(award, you, page);
  const worn = CURRENT_WORN[award.id] ?? [];
  const kinds = award.id === 'album-page' ? ['pin', 'pack'] : award.items.map((i) => i.kind);
  return spec.rewards.map((r, i) => ({ id: `${award.id}:${i}`, name: r.name, slot: KIND_SLOT[kinds[i] ?? ''] ?? 'Reward', why: r.where, art: r.icon, worn: worn[i] ?? null }));
}

export const awardOfStudio = (id: string) => awardById(id)!;
