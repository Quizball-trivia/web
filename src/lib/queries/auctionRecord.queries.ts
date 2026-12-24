import { api } from '@/lib/api/api';
import type { Auction2Seat } from '@/features/auction2/types';

/** A member's ranked Auction record (`GET /api/v1/auction/record/me`). */
export interface AuctionRecordData {
  played: number;
  wins: number;
  finals: number;
  averageRating: number | null;
  best: {
    matchId: string;
    rating: number;
    place: number;
    playedAt: string;
    pack: { slug: string; title: Record<string, string> } | null;
    seat: { formation: string; required: NonNullable<Auction2Seat['required']>; squad: Auction2Seat['squad']; paid: Record<string, number>; manager?: Auction2Seat['manager'] };
  } | null;
}

export const auctionRecordQueryKey = (owner: string) => ['auction', 'record', owner] as const;

/** The generated API types predate this route. */
export async function fetchAuctionRecord(signal?: AbortSignal): Promise<AuctionRecordData | null> {
  const response = await api.GET('/api/v1/auction/record/me' as never, { signal } as never) as { data?: unknown; error?: unknown };
  const body = (response && typeof response === 'object' && 'data' in response ? response.data : response) as AuctionRecordData | undefined;
  return body && typeof body.played === 'number' ? body : null;
}
