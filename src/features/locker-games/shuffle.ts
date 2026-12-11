/**
 * Which celebration, tifo and kick a player shows (owner 12-08): everyone has a default set; once you have bought
 * items of a kind, the game picks at random from the ones you bought instead. Picks are seeded (a match id, a goal or
 * claim number) so both screens of a match show the same thing. Pure.
 */

import type { StreetTrick } from '@/features/stage/streetKicks';

/** The free celebrations everyone has (none of them is sold). */
export const DEFAULT_CELEBRATIONS = ['classic', 'folded', 'shush'] as const;
const FREE_CELEBRATIONS = new Set<string>(DEFAULT_CELEBRATIONS);

/** The card animations that also work as a claim's kick (the trick on the spot, the ball away on its last touch). */
export const TRICK_OF: Readonly<Record<string, StreetTrick>> = {
  'keepy-ups': 'keepy',
  'rabona-lift': 'rabona',
  'rainbow-flick': 'rainbow',
  groove: 'aroundWorld',
  'header-juggle': 'header',
  'scorpion-kick': 'scorpion',
};

/** A whole number from a string (a match id), the same on every screen. */
export function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** One of `pool` (non-empty) for `seed` (a scrambled index, so seeds 1, 2, 3 don't walk the list in order). */
export function pickOne<T>(pool: readonly [T, ...T[]] | readonly T[], seed: number): T {
  const x = Math.imul((seed >>> 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  // `>>> 0` again: the XOR is signed, and a negative index picked nothing for a quarter of the seeds.
  return pool[((x ^ (x >>> 13)) >>> 0) % pool.length];
}

/** The bought celebrations among `owned` (the free ones don't count as bought). */
export const boughtCelebrations = (owned: readonly string[]) => owned.filter((id) => !FREE_CELEBRATIONS.has(id));

/** The celebration for one goal or win: one you bought, else the default set's. */
export function celebrationFor(owned: readonly string[], seed: number): string {
  const bought = boughtCelebrations(owned);
  return pickOne(bought.length ? bought : DEFAULT_CELEBRATIONS, seed);
}

/** Is this a free default (it stands for "the default set": cycle it per goal rather than repeat it)? */
export const isDefaultCelebration = (id: string | null | undefined) => !id || FREE_CELEBRATIONS.has(id);

/** The free tifos a stage game raises for a player who bought none (Quiz Match has its own Matchday Mix). */
export const DEFAULT_TIFOS = ['flag-wave', 'paper-rain', 'scarf-twirl', 'big-clap'] as const;
/** A stage game's tifo: one you bought, else one of the free ones (never none: the walk-on and the win raise it). */
export const stageTifoFor = (owned: readonly string[], seed: number): string => tifoFor(owned, seed) ?? pickOne(DEFAULT_TIFOS, seed);

/** The tifo for a match: one you bought, else null (the default Matchday Mix). */
export function tifoFor(owned: readonly string[], seed: number): string | null {
  return owned.length ? pickOne(owned, seed) : null;
}

/** The free ball everyone has. */
export const DEFAULT_BALL = 'classic';

/** Your ball for a match: one you bought, else the free classic. */
export function ballFor(owned: readonly string[], seed: number): string {
  const bought = owned.filter((id) => id !== DEFAULT_BALL);
  return bought.length ? pickOne(bought, seed) : DEFAULT_BALL;
}

/** The kick names, as the store calls their card animations. */
export const TRICK_LABEL: Readonly<Record<StreetTrick, string>> = {
  keepy: 'Keepy-Ups',
  rabona: 'Rabona Lift',
  rainbow: 'Rainbow Flick',
  aroundWorld: 'Groove',
  header: 'Header Juggle',
  scorpion: 'Scorpion Kick',
};

/** Your kick for a game (owner 12-09: one per game, like the other items): one bought trick, or none (default kicks). */
export function trickFor(cardAnimations: readonly string[], seed: number): StreetTrick[] {
  const tricks = tricksOf(cardAnimations);
  return tricks.length ? [pickOne(tricks, seed)] : [];
}

/** The claim tricks your bought card animations give (empty: the default match kicks). */
export function tricksOf(cardAnimations: readonly string[]): StreetTrick[] {
  return [...new Set(cardAnimations.flatMap((id) => (TRICK_OF[id] ? [TRICK_OF[id]] : [])))];
}
