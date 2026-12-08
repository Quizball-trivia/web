import type { Auction2Footballer, Auction2Seat, PositionGroup } from './types';

/** Exact positions: where a footballer plays, and the named slots of each formation. The server decides who stands where. */

export type Auction2Position = 'GK' | 'CB' | 'LB' | 'RB' | 'CDM' | 'CM' | 'CAM' | 'LM' | 'RM' | 'LW' | 'RW' | 'ST';

/** What a player gives up, in rating points, in a slot he does not play. */
export const OUT_OF_POSITION_PENALTY = 1;

/** The slots of each line, left to right. Mirrors the server's table; only used to label slots nobody stands in yet. */
const FORMATION_SLOTS: Record<string, Record<PositionGroup, readonly Auction2Position[]>> = {
  '4-3-3': { GK: ['GK'], DEF: ['LB', 'CB', 'CB', 'RB'], MID: ['CM', 'CM', 'CM'], FWD: ['LW', 'ST', 'RW'] },
  '4-4-2': { GK: ['GK'], DEF: ['LB', 'CB', 'CB', 'RB'], MID: ['LM', 'CM', 'CM', 'RM'], FWD: ['ST', 'ST'] },
  '3-5-2': { GK: ['GK'], DEF: ['CB', 'CB', 'CB'], MID: ['LM', 'CM', 'CM', 'CM', 'RM'], FWD: ['ST', 'ST'] },
};

export function slotNames(formation: string | null | undefined, line: PositionGroup, count: number): readonly (Auction2Position | null)[] {
  const slots = formation ? FORMATION_SLOTS[formation]?.[line] : undefined;
  return slots && slots.length === count ? slots : Array.from({ length: count }, () => null);
}

/** A line as it stands on the pitch, left to right: each player in the slot the server gave him, gaps where nobody is yet. */
export function lineBySlot(seat: Auction2Seat, line: PositionGroup, count: number): (Auction2Footballer | null)[] {
  const placed: (Auction2Footballer | null)[] = Array.from({ length: count }, () => null);
  const loose: Auction2Footballer[] = [];
  for (const footballer of seat.squad[line]) {
    const at = footballer.slotIndex;
    if (typeof at === 'number' && at >= 0 && at < count && placed[at] === null) placed[at] = footballer;
    else loose.push(footballer);
  }
  // A server that sends no slots (or a slot twice): first free place, in signing order.
  for (const footballer of loose) {
    const free = placed.indexOf(null);
    if (free < 0) break;
    placed[free] = footballer;
  }
  return placed;
}

/** His rating as it counts on the pitch. */
export function playedRating(footballer: Auction2Footballer): number | null {
  if (typeof footballer.rating !== 'number') return null;
  return footballer.rating - (footballer.outOfPosition ? OUT_OF_POSITION_PENALTY : 0);
}
