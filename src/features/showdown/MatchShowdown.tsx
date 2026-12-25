'use client';

/** The versus screen of a queued 1v1: design F, both looks as worn, this game's rank (patch, tier, Elo). */

import { useHideRank } from '@/contexts/HideRankContext';
import { slugOfRankKey } from '@/features/leaderboard/boards';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth.store';
import { fetchUserStandings, standingsBySlug } from '@/features/online-kit/useGameStandings';
import type { FormResult as MatchResultLetter } from '@/features/flair/FormPills';
import type { KarmaBand } from '@/lib/realtime/socket.types';
import { useSeatLoadout, type SeatWear } from './seatLoadout';
import { useDuelStakes } from './useDuelStakes';
import { ShowdownV2 } from './ShowdownV2';

export interface ShowdownSeat extends Omit<SeatWear, 'tier'> {
  userId: string;
  /** A ranked match karma is kept in: this player's, by colour. */
  karma?: KarmaBand;
  name: string;
  country?: string | null;
  clubId?: string | null;
  /** Newest first. */
  form?: MatchResultLetter[];
  pingMs?: number | null;
}

function useSeatRank(id: string, slug: string | null) {
  const viewer = useAuthStore((s) => s.status === 'authenticated' ? s.user?.id : undefined);
  const { data } = useQuery({
    queryKey: ['showdown-standing', viewer, id],
    enabled: !!slug && !!viewer && !!id,
    queryFn: () => fetchUserStandings(id),
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  return slug && data?.visible && data.viewerId === viewer ? standingsBySlug(data.games)[slug] : null;
}

export function MatchShowdown({ source, matchId, rated: queued, gameName, you, them, onComplete, wrapperClassName }: {
  source: 'room' | 'grid';
  matchId: string | null;
  /** A queued match. The server confirms the ranked game for this seat. */
  rated: boolean;
  gameName: string;
  you: ShowdownSeat;
  them: ShowdownSeat;
  onComplete: () => void;
  wrapperClassName?: string;
}) {
  const hidden = useHideRank();
  const { game, stakes } = useDuelStakes(source, queued && !hidden ? matchId : null);
  const slug = game ? slugOfRankKey(game) : null;
  const rated = !!game;
  const mine = useSeatRank(you.userId, slug);
  const rival = useSeatRank(them.userId, slug);
  const yourLoadout = useSeatLoadout(you);
  const theirLoadout = useSeatLoadout(them);
  const info = (seat: ShowdownSeat, rank: typeof mine) => ({
    username: seat.name, avatar: 'avatar-1', avatarCustomization: seat.customization ?? undefined,
    rankPoints: rank?.rp, tier: rank?.tier, placement: rank && !rank.placed ? rank.placement : undefined,
    countryCode: seat.country ?? undefined, favoriteClub: seat.clubId ?? null, recentForm: seat.form, karma: seat.karma, pingMs: seat.pingMs,
  });
  return (
    <ShowdownV2 design="f" rankless={!rated} stakes={stakes} matchType={rated ? 'ranked' : 'friendly'} gameMode={gameName} onComplete={onComplete} wrapperClassName={wrapperClassName}
      playerUsername={you.name} playerAvatar="avatar-1" opponentUsername={them.name} opponentAvatar="avatar-1"
      playerInfo={info(you, mine)} opponentInfo={info(them, rival)} playerLoadout={yourLoadout} opponentLoadout={theirLoadout} />
  );
}
