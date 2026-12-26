import type { KarmaBand, KarmaStatePayload, RankStakesPayload } from '@/lib/realtime/socket.types';
import type { Auction2Seat } from './types';

export type SeatRank = { elo?: number; tier?: string; placement?: { played: number; needed: number } };

/**
 * A seat's Season 3 rank at this table, as the table was admitted (the stakes answer). Null: not rated, so a seat's old
 * ladder points are never shown as Elo. Rivals come in seat order; a seat without a shown id is matched by its place.
 */
export function seatRank(seats: readonly Pick<Auction2Seat, 'seatId' | 'userId'>[], seat: Pick<Auction2Seat, 'seatId' | 'userId'>, self: string | null, stakes: RankStakesPayload | null): SeatRank | null {
  if (stakes?.state !== 'rated') return null;
  if (seat.seatId === self) return stakes;
  const at = seats.filter((s) => s.seatId !== self).findIndex((s) => s.seatId === seat.seatId);
  return (seat.userId ? stakes.rivals.find((r) => r.userId === seat.userId) : undefined) ?? stakes.rivals[at] ?? {};
}

/** A seat's karma by colour, matched like its rank. Null: karma isn't kept at this table. */
export function seatKarma(seats: readonly Pick<Auction2Seat, 'seatId' | 'userId'>[], seat: Pick<Auction2Seat, 'seatId' | 'userId'>, self: string | null, karma: KarmaStatePayload | null | undefined): KarmaBand | undefined {
  if (!karma?.me) return undefined;
  if (seat.seatId === self) return karma.me.band;
  const at = seats.filter((s) => s.seatId !== self).findIndex((s) => s.seatId === seat.seatId);
  return ((seat.userId ? karma.rivals.find((r) => r.userId === seat.userId) : undefined) ?? karma.rivals[at])?.band;
}
