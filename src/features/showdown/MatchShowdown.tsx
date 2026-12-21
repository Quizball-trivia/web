'use client';

/** The versus screen of a ranked game's 1v1 (Kick Off, Tic Tac Toe): design F, both looks as worn, this game's rank (patch, tier, Elo). */

import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth.store';
import { fetchUserStandings, standingsBySlug } from '@/features/online-kit/useGameStandings';
import type { FormResult as MatchResultLetter } from '@/features/flair/FormPills';
import { useSeatLoadout, type SeatWear } from './seatLoadout';
import { ShowdownV2 } from './ShowdownV2';

export interface ShowdownSeat extends Omit<SeatWear, 'tier'> {
  userId: string;
  name: string;
  country?: string | null;
  clubId?: string | null;
  /** Newest first. */
  form?: MatchResultLetter[];
  pingMs?: number | null;
}

function useSeatRank(id: string, slug: string, rated: boolean) {
  const viewer = useAuthStore((s) => s.status === 'authenticated' ? s.user?.id : undefined);
  const { data } = useQuery({
    queryKey: ['showdown-standing', viewer, id],
    enabled: rated && !!viewer && !!id,
    queryFn: () => fetchUserStandings(id),
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  return rated && data?.visible && data.viewerId === viewer ? standingsBySlug(data.games)[slug] : null;
}

export function MatchShowdown({ source, rated, gameName, you, them, onComplete, wrapperClassName }: {
  source: 'room' | 'grid';
  matchId: string | null;
  /** From a ranked search (a rated match reopened elsewhere says so by its stakes). */
  rated: boolean;
  gameName: string;
  you: ShowdownSeat;
  them: ShowdownSeat;
  onComplete: () => void;
  wrapperClassName?: string;
}) {
  const slug = source === 'room' ? 'match' : 'mini-football-grid';
  const mine = useSeatRank(you.userId, slug, rated);
  const rival = useSeatRank(them.userId, slug, rated);
  const yourLoadout = useSeatLoadout(you);
  const theirLoadout = useSeatLoadout(them);
  const info = (seat: ShowdownSeat, rank: typeof mine) => ({
    username: seat.name, avatar: 'avatar-1', avatarCustomization: seat.customization ?? undefined,
    rankPoints: rank?.rp, tier: rank?.tier, placement: rank && !rank.placed ? rank.placement : undefined,
    countryCode: seat.country ?? undefined, favoriteClub: seat.clubId ?? null, recentForm: seat.form, pingMs: seat.pingMs,
  });
  return (
    <ShowdownV2 design="f" matchType={rated ? 'ranked' : 'friendly'} gameMode={gameName} onComplete={onComplete} wrapperClassName={wrapperClassName}
      playerUsername={you.name} playerAvatar="avatar-1" opponentUsername={them.name} opponentAvatar="avatar-1"
      playerInfo={info(you, mine)} opponentInfo={info(them, rival)} playerLoadout={yourLoadout} opponentLoadout={theirLoadout} />
  );
}
