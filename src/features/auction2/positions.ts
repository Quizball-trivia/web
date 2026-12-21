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
  // A lineup the manager set himself says what each slot costs; a line laid out by the server costs a point out of position.
  return footballer.rating - (typeof footballer.penalty === 'number' ? footballer.penalty : footballer.outOfPosition ? OUT_OF_POSITION_PENALTY : 0);
}

// ── The manager's own lineup, set after the auction ──────────────────────────────────────────────────────────
// Mirrors the server (auction2.positions.ts), which has the last word: this side only shows what a move costs.

/** Every shape a squad can be lined up in. The first three are the ones a manager can buy for. */
export const LINEUP_FORMATIONS = ['4-3-3', '4-4-2', '3-5-2', '4-2-3-1', '4-5-1', '3-4-3', '5-3-2', '4-1-2-1-2', '5-4-1'] as const;
export type LineupFormation = (typeof LINEUP_FORMATIONS)[number];

Object.assign(FORMATION_SLOTS, {
  '4-2-3-1': { GK: ['GK'], DEF: ['LB', 'CB', 'CB', 'RB'], MID: ['LM', 'CDM', 'CAM', 'CDM', 'RM'], FWD: ['ST'] },
  '4-5-1': { GK: ['GK'], DEF: ['LB', 'CB', 'CB', 'RB'], MID: ['LM', 'CM', 'CM', 'CM', 'RM'], FWD: ['ST'] },
  '3-4-3': { GK: ['GK'], DEF: ['CB', 'CB', 'CB'], MID: ['LM', 'CM', 'CM', 'RM'], FWD: ['LW', 'ST', 'RW'] },
  '5-3-2': { GK: ['GK'], DEF: ['LB', 'CB', 'CB', 'CB', 'RB'], MID: ['CM', 'CM', 'CM'], FWD: ['ST', 'ST'] },
  '4-1-2-1-2': { GK: ['GK'], DEF: ['LB', 'CB', 'CB', 'RB'], MID: ['CM', 'CDM', 'CAM', 'CM'], FWD: ['ST', 'ST'] },
  '5-4-1': { GK: ['GK'], DEF: ['LB', 'CB', 'CB', 'CB', 'RB'], MID: ['LM', 'CM', 'CM', 'RM'], FWD: ['ST'] },
} satisfies Record<string, Record<PositionGroup, readonly Auction2Position[]>>);

export const isLineupFormation = (value: unknown): value is LineupFormation => typeof value === 'string' && (LINEUP_FORMATIONS as readonly string[]).includes(value);

const SLOT_FITS: Record<Auction2Position, readonly Auction2Position[]> = {
  GK: ['GK'], CB: ['CB'], LB: ['LB'], RB: ['RB'],
  CDM: ['CDM', 'CM'], CM: ['CM', 'CDM', 'CAM'], CAM: ['CAM', 'CM'],
  LM: ['LM', 'LW'], RM: ['RM', 'RW'], LW: ['LW', 'LM'], RW: ['RW', 'RM'], ST: ['ST'],
};
const LINE_POSITIONS: Record<PositionGroup, readonly Auction2Position[]> = {
  GK: ['GK'],
  DEF: ['CB', 'LB', 'RB'],
  MID: ['CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW'],
  FWD: ['ST', 'LW', 'RW', 'LM', 'RM'],
};
const LINE_ORDER: readonly PositionGroup[] = ['GK', 'DEF', 'MID', 'FWD'];

export const NEXT_LINE_PENALTY = 3;
export const FAR_LINE_PENALTY = 6;
export const GOALKEEPER_SWAP_PENALTY = 15;

export interface LineupSlot { line: PositionGroup; slotIndex: number; slot: Auction2Position }

/** The slots of a shape in lineup order: the goalkeeper, then each line left to right, defence first. */
export function lineupSlots(formation: LineupFormation): LineupSlot[] {
  const slots = FORMATION_SLOTS[formation];
  return LINE_ORDER.flatMap((line) => slots[line].map((slot, slotIndex) => ({ line, slotIndex, slot })));
}

export function lineupShape(formation: LineupFormation): Record<PositionGroup, number> {
  const slots = FORMATION_SLOTS[formation];
  return { GK: slots.GK.length, DEF: slots.DEF.length, MID: slots.MID.length, FWD: slots.FWD.length };
}

/** The positions a card is judged on: none when it has none on file, so it is at home anywhere in its own line. */
function positionsOf(footballer: Auction2Footballer): Auction2Position[] {
  const all = [footballer.position, ...(footballer.altPositions ?? [])].filter((position): position is Auction2Position => Boolean(position));
  return [...new Set(all)].filter((position) => LINE_POSITIONS[footballer.positionGroup].includes(position));
}

/** The rating points a player loses in a slot of a hand-set lineup. */
export function slotPenalty(footballer: Auction2Footballer, slot: Auction2Position, line: PositionGroup): number {
  const own = footballer.positionGroup;
  const positions = positionsOf(footballer);
  const fits = positions.some((position) => SLOT_FITS[slot].includes(position));
  if (own === line) return positions.length === 0 || fits ? 0 : OUT_OF_POSITION_PENALTY;
  if (own === 'GK' || line === 'GK') return GOALKEEPER_SWAP_PENALTY;
  // Outside his line every position on his card counts, alternates in other lines included.
  const declared = [footballer.position, ...(footballer.altPositions ?? [])].filter((position): position is Auction2Position => Boolean(position));
  if (declared.some((position) => SLOT_FITS[slot].includes(position))) return 0;
  return Math.abs(LINE_ORDER.indexOf(own) - LINE_ORDER.indexOf(line)) === 1 ? NEXT_LINE_PENALTY : FAR_LINE_PENALTY;
}

/** The squad as the server laid it out, in lineup order: what a manager starts from. */
export function squadInOrder(seat: Auction2Seat, required: Record<PositionGroup, number>): Auction2Footballer[] {
  return LINE_ORDER.flatMap((line) => lineBySlot(seat, line, Math.max(required[line], seat.squad[line].length)).filter((footballer): footballer is Auction2Footballer => footballer !== null));
}

/**
 * The cheapest way to stand these players in a shape: the fewest rating points lost, and between equal
 * layouts the one that moves the fewest players from where they stand now.
 */
export function arrangeLineup(players: readonly Auction2Footballer[], formation: LineupFormation): Auction2Footballer[] {
  const slots = lineupSlots(formation);
  const count = players.length;
  if (count !== slots.length || count > 12) return [...players];
  // Cost of player p in slot s: the points lost, with a small charge for leaving his current place.
  const cost = players.map((player, at) => slots.map((slot, s) => slotPenalty(player, slot.slot, slot.line) * 100 + (s === at ? 0 : 1)));
  const full = (1 << count) - 1;
  const best = new Float64Array(full + 1).fill(Infinity);
  const from = new Int16Array(full + 1).fill(-1);
  best[0] = 0;
  // Slots are filled in order; `mask` is the set of players already standing somewhere.
  for (let mask = 0; mask < full; mask++) {
    if (best[mask] === Infinity) continue;
    let slot = 0;
    for (let bits = mask; bits; bits &= bits - 1) slot++;
    for (let player = 0; player < count; player++) {
      if (mask & (1 << player)) continue;
      const next = mask | (1 << player);
      const total = best[mask] + cost[player][slot];
      if (total < best[next]) {
        best[next] = total;
        from[next] = player;
      }
    }
  }
  const order: Auction2Footballer[] = new Array(count);
  for (let mask = full, slot = count - 1; slot >= 0; slot--) {
    const player = from[mask];
    order[slot] = players[player];
    mask &= ~(1 << player);
  }
  return order;
}

/** A lineup's line averages as they will count on the pitch. */
export function lineupStrength(order: readonly Auction2Footballer[], formation: LineupFormation): Record<PositionGroup, number | null> {
  const sums: Record<PositionGroup, number[]> = { GK: [], DEF: [], MID: [], FWD: [] };
  lineupSlots(formation).forEach((slot, at) => {
    const footballer = order[at];
    if (footballer && typeof footballer.rating === 'number') sums[slot.line].push(footballer.rating - slotPenalty(footballer, slot.slot, slot.line));
  });
  const average = (values: number[]) => (values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null);
  return { GK: average(sums.GK), DEF: average(sums.DEF), MID: average(sums.MID), FWD: average(sums.FWD) };
}
