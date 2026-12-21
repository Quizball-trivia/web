/**
 * The stage's timings a game needs to know (when a kicked ball lands, how long a celebration plays): no three.js, so
 * the game's 2D chunk can import them without pulling in the canvas.
 */

import { CELEBRATION_LIST, CLASSIC_CELEBRATION } from '@/features/zone-match/zoneMatch.celebrations';

/** From onKick to the ball landing in the square (ms), whichever kick: the run takes up the rest. */
export const KICK_LAND_MS = 2300;
/** A street trick on the spot takes longer than a run-up and a kick (`?moves=street`). */
export const STREET_KICK_LAND_MS = 3300;

/** A shot at a set from where the player stands (cue.onShoot with `quick`). */
export const QUICK_SHOT_LAND_MS = 1300;

/** How long a win celebration takes on the stage (ms), so a game can hold its result card until it has played. */
export const stageCelebrationMs = (celebration: string, reduced = false) =>
  reduced ? 600 : ((CELEBRATION_LIST.find((c) => c.id === celebration) ?? CLASSIC_CELEBRATION).length + 1.6) * 1000;
