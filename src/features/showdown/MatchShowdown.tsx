'use client';

/** The versus screen of a real 1v1 (Panorama): both looks as worn, this game's tier and Elo, and what the match is worth to you. */

import { useLocale } from '@/contexts/LocaleContext';
import { StakesPills } from '@/features/online-kit/RankStakes';
import { useRankStakesAnswer } from '@/features/online-kit/useRankStakes';
import type { MatchResultLetter } from '@/components/ShowdownScreen';
import { useMediaQuery } from '@/features/zone-match/ZoneMatchCards';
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

export function MatchShowdown({ source, matchId, rated, gameName, you, them, onComplete, wrapperClassName }: {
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
  const { locale } = useLocale();
  const answer = useRankStakesAnswer(source, matchId);
  const stakes = answer?.state === 'rated' ? answer : null;
  // A 1v1 has one rival, whatever id the opponent's seat shows.
  const rival = stakes?.rivals.find((r) => r.userId === them.userId) ?? (stakes?.rivals.length === 1 ? stakes.rivals[0] : undefined);
  const yourLoadout = useSeatLoadout({ ...you, tier: stakes?.tier });
  const theirLoadout = useSeatLoadout({ ...them, tier: rival?.tier });
  const wide = useMediaQuery('(min-width: 720px)');
  const info = (seat: ShowdownSeat, rank: { elo?: number; tier?: string; placement?: { played: number; needed: number } } | null | undefined) => ({
    username: seat.name, avatar: 'avatar-1', avatarCustomization: seat.customization ?? undefined,
    rankPoints: rank?.elo, tier: rank?.tier, placement: rank?.placement, countryCode: seat.country ?? undefined, favoriteClub: seat.clubId ?? null,
    recentForm: seat.form, pingMs: seat.pingMs,
  });
  return (
    <ShowdownV2 design="a" matchType={stakes || (rated && answer?.state !== 'unrated') ? 'ranked' : 'friendly'} gameMode={gameName} onComplete={onComplete} wrapperClassName={wrapperClassName}
      playerUsername={you.name} playerAvatar="avatar-1" opponentUsername={them.name} opponentAvatar="avatar-1"
      playerInfo={info(you, stakes)} opponentInfo={info(them, rival)} playerLoadout={yourLoadout} opponentLoadout={theirLoadout}
      stakes={stakes ? <StakesPills stakes={stakes} locale={locale} size={wide ? 19 : 12} /> : undefined} />
  );
}
