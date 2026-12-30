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

/**
 * The loop as the boards run it: for each slot the face to draw and the line it is counted for. Two lines may share a
 * creative (one face, drawn once), but a view in a slot always belongs to that slot's own line.
 */
export function loopSlots<F>(boards: readonly (SponsorSlot | null)[], faceOf: (slot: SponsorSlot) => F | undefined): ({ face: F; lineId: string } | null)[] {
  return boards.map((slot) => {
    const face = slot ? faceOf(slot) : undefined;
    return slot && face !== undefined ? { face, lineId: slot.lineId } : null;
  });
}
