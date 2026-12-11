/**
 * A ground for the 3D stadium: what the engine needs to turn the default bowl into a chosen "home ground" (the
 * per-ground data lives in features/stadiums/themes.ts). Everything is parametric and built once per theme: seat
 * colours, how steep each stand is and where its tiers split, the roof, the outer skin, the floodlights and a few
 * signature pieces (an arch, towers, pylons…). Pure data and maths, no three.js.
 */

import { DEFAULT_PROFILE, TERRACE, type TerraceProfile } from './stadium3d.layout';

export { DEFAULT_PROFILE, type TerraceProfile } from './stadium3d.layout';

export type RoofKind = 'none' | 'ring' | 'closed' | 'membrane' | 'wave' | 'canopyFar';
export type FacadeKind = 'plain' | 'ribbon' | 'cushion' | 'lantern' | 'brick' | 'panels';
export type FloodStyle = 'roof' | 'masts';
export type Signature =
  | 'arch'
  | 'spiralTowers'
  | 'pylons'
  | 'redArches'
  | 'boxes'
  | 'screenRing'
  | 'ribs'
  | 'tvTower'
  | 'volcano'
  | 'sugarloaf'
  | 'cranes'
  | 'minarets'
  | 'basilica'
  | 'palms'
  | 'fortress';

/** How much of a theme a quality tier draws: colours only (low), + stands and roof shape (mid), + signatures (high). */
export type ThemeDetail = 'colors' | 'shape' | 'full';

export interface StadiumTheme {
  id: string;
  /** Terrace treads (two alternating), risers, the back wall, and the balcony front between tiers. */
  seats: { steps: [string, string]; riser: string; wall: string; band?: string };
  stands?: {
    /** Height gained per unit of depth (default 0.56). */
    rise?: number;
    /** The far stand's own steepness (a near-vertical wall of boxes). */
    farRise?: number;
    /** Depths (world units before the gain) where a new tier starts, lifted by `lift`. */
    tiers?: number[];
    lift?: number;
    /** No stand behind the +x goal. */
    openEnd?: boolean;
  };
  roof: { kind: RoofKind; color: string; reach?: number };
  facade: { kind: FacadeKind; color: string; accent?: string };
  floodlights: FloodStyle;
  signature: Signature[];
  /** The signature pieces' main colour (arch white, pylons yellow, girders red…). */
  accent: string;
}

export function profileOf(theme: StadiumTheme | null | undefined, detail: ThemeDetail = 'full'): TerraceProfile {
  if (!theme || detail === 'colors') return DEFAULT_PROFILE;
  const s = theme.stands ?? {};
  const rise = s.rise ?? TERRACE.rise;
  return { rise, farRise: s.farRise ?? rise, tiers: s.tiers ?? [], lift: s.lift ?? 0, openEnd: s.openEnd ?? false };
}
