/**
 * The sponsor loop: time is cut into `slots` slots of `seconds` seconds, over and over. Slot i belongs to `boards[i]`
 * (a sponsor, or null = QuizBall's own boards).
 */

import type { SponsorSlot } from './feed';

export interface LoopSpec { slots: number; seconds: number }

/** The slot `t` (seconds) falls in: `turn` counts slots since t = 0 (never repeats), `index` is its place in the loop. */
export function slotAt(t: number, loop: LoopSpec): { turn: number; index: number } {
  if (!(loop.slots >= 1) || !(loop.seconds > 0) || !Number.isFinite(t)) return { turn: 0, index: 0 };
  const turn = Math.floor(t / loop.seconds);
  return { turn, index: ((turn % loop.slots) + loop.slots) % loop.slots };
}

/** The sponsor on the boards at `t`, or null for a house slot. */
export function sponsorAt(t: number, loop: LoopSpec, boards: readonly (SponsorSlot | null)[]): SponsorSlot | null {
  return boards[slotAt(t, loop).index] ?? null;
}
