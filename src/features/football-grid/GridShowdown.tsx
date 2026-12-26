'use client';

/** Season 3's versus screen of a Tic Tac Toe match. */

import { useFlairCopy } from '@/features/flair/copy';
import type { MatchKarma } from '@/features/karma/useMatchKarma';
import { MatchShowdown } from '@/features/showdown/MatchShowdown';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { usePublicProfile } from '@/lib/queries/users.queries';
import type { OpponentInfo } from '@/lib/realtime/socket.types';
import { useAuthStore } from '@/stores/auth.store';
import type { AvatarCustomization } from '@/types/game';

export function GridShowdown({ karma, matchId, rated, selfUserId, selfName, selfLook, opponent, onComplete }: {
  karma?: MatchKarma | null; matchId: string; rated: boolean; selfUserId: string | null; selfName: string; selfLook: AvatarCustomization; opponent: OpponentInfo; onComplete: () => void;
}) {
  const user = useAuthStore((s) => s.user);
  const gear = useMyLoadout(selfLook);
  const flair = usePublicProfile(user?.id).data?.flair;
  const gameName = useFlairCopy().copy.games.football_grid;
  return (
    <MatchShowdown source="grid" matchId={matchId} rated={rated} gameName={gameName} onComplete={onComplete}
      you={{ karma: karma?.state.me.band, userId: selfUserId ?? '', name: selfName, customization: gear.look, flair, ball: gear.ball, tifo: gear.tifo, country: user?.country, clubId: user?.favorite_club }}
      them={{ karma: karma?.state.rivals.find((r) => r.userId === opponent.id)?.band, userId: opponent.id, name: opponent.username, customization: opponent.avatarCustomization ?? { base: opponent.avatarUrl ?? undefined }, flair: opponent.flair,
        ball: opponent.ballId, tifo: opponent.items?.tifo, country: opponent.countryCode ?? opponent.country, clubId: opponent.favoriteClub, pingMs: opponent.pingMs }} />
  );
}
