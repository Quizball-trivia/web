/**
 * Tifos you can buy for Quiz Match (Season 3 shop, "Tifos"): today's crowd scenes (stadium/crowd/scenes.ts), each under
 * a neutral shop name. Matchday Mix is the free default: a different famous tifo at each kick-off, as before. `team`:
 * the scene is played in your own two colours. Prices come from the cosmetics rarity bands (locker.ts RARITY_PRICE).
 */

import { createContext } from 'react';
import { findScene, recolorScene, type CrowdScene } from '@/features/stadium/crowd/scenes';
import { roadTifoScene } from '@/features/season-road/art/roadTifoScenes';

export type TifoRarity = 'free' | 'starter' | 'common' | 'rare' | 'epic' | 'legendary';

export interface TifoDef {
  id: string;
  /** English shop name; the other languages' are in play-redesign/helplines/cosmeticNames.ts. */
  name: string;
  rarity: TifoRarity;
  /** The crowd scene it plays (null: Matchday Mix). */
  scene: string | null;
  team?: boolean;
}

export const MATCHDAY_MIX = 'matchday-mix';

export const TIFOS: TifoDef[] = [
  { id: MATCHDAY_MIX, name: 'Matchday Mix', rarity: 'free', scene: null },
  { id: 'flag-wave', name: 'Flag Wave', rarity: 'starter', scene: 'starter-flags', team: true },
  { id: 'paper-rain', name: 'Paper Rain', rarity: 'starter', scene: 'starter-paper', team: true },
  { id: 'scarf-twirl', name: 'Scarf Twirl', rarity: 'starter', scene: 'starter-scarf-twirl', team: true },
  { id: 'big-clap', name: 'Big Clap', rarity: 'starter', scene: 'starter-clap', team: true },
  { id: 'hoops', name: 'Hoops', rarity: 'common', scene: 'celtic-hoops', team: true },
  { id: 'scarf-wall', name: 'Scarf Wall', rarity: 'common', scene: 'ynwa-liverpool', team: true },
  { id: 'torch-wave', name: 'Torch Wave', rarity: 'common', scene: 'torches-wave' },
  { id: 'twelfth-man', name: 'Twelfth Man', rarity: 'rare', scene: 'barca-shirt-12' },
  { id: 'sinister-eyes', name: 'Sinister Eyes', rarity: 'rare', scene: 'brondby-eyes' },
  { id: 'inferno', name: 'Inferno', rarity: 'rare', scene: 'gala-hell' },
  { id: 'lookout', name: 'The Lookout', rarity: 'epic', scene: 'dortmund-binoculars' },
  { id: 'devil-reveal', name: 'Devil Reveal', rarity: 'epic', scene: 'milan-devil' },
  { id: 'roaring-lion', name: 'Roaring Lion', rarity: 'epic', scene: 'copenhagen-lion' },
  { id: 'boxer-victory', name: 'Boxer Victory', rarity: 'epic', scene: 'gala-boxer' },
  { id: 'cannon-goal', name: 'Cannon to Goal', rarity: 'epic', scene: 'copenhagen-cannon' },
  { id: 'giant-scarf', name: 'Giant Scarf', rarity: 'epic', scene: 'lens-giant-scarf' },
  { id: 'matrix-save', name: 'Matrix Save', rarity: 'epic', scene: 'milan-matrix-save' },
  { id: 'power-hero', name: 'Power-Up Hero', rarity: 'legendary', scene: 'psg-power-hero' },
  { id: 'lions-cup', name: "Lions' Cup", rarity: 'legendary', scene: 'celtic-lisbon' },
];

export const findTifo = (id: string | null | undefined): TifoDef | undefined => TIFOS.find((t) => t.id === id);

/** The scene a tifo plays (a shop tifo or a Season Road one), in `colors` when it is a team tifo (null: Matchday Mix / unknown). */
export function tifoScene(id: string | null | undefined, colors?: [string, string]): CrowdScene | null {
  // Season Road tifos are earned, never in the shop's list: their own card mosaics.
  const road = roadTifoScene(id);
  if (road) return road;
  const def = findTifo(id);
  if (!def?.scene) return null;
  const scene = findScene(def.scene);
  return def.team && colors ? recolorScene(scene, colors, colors.join('')) : scene;
}

/** A card mosaic on the far stand (vs. a scarf / torch scene, played by your own half). */
export const isMosaic = (scene: CrowdScene) => scene.sprite !== undefined;

/** Dev storyboard: play this tifo instead of the one you equipped (undefined: your own). */
export const TifoOverride = createContext<string | null | undefined>(undefined);
