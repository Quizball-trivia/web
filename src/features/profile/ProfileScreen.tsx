'use client';

import type { PlayerStats } from '@/types/game';
import type { MatchStatsSummary, RankPosition, PreviousNickname } from '@/lib/domain';
import type { RankedProfileResponse } from '@/lib/repositories/ranked.repo';
import { ProfileWeb, type ProfileRecentMatch } from './ProfileWeb';

interface ProfileScreenProps {
  player: PlayerStats;
  avatarUrl?: string | null;
  country?: string | null;
  favoriteClub?: string | null;
  preferredLanguage?: string | null;
  globalRank?: RankPosition | null;
  countryRank?: RankPosition | null;
  matchStatsSummary?: MatchStatsSummary | null;
  rankedProfile?: RankedProfileResponse | null;
  rankedProfileLoading?: boolean;
  recentMatches?: ProfileRecentMatch[];
  recentMatchesLoading?: boolean;
  recentMatchesError?: string | null;
  previousNicknames?: PreviousNickname[];
  nicknameChangesRemaining?: number;
  nicknameChangesTotal?: number;
  nicknameNextChangeAt?: string | null;
  onNameChange?: (newName: string) => Promise<void> | void;
  onAvatarChange?: (avatarUrl: string) => Promise<void> | void;
  /** Null: no club any more. */
  onClubChange?: (club: string | null) => Promise<void> | void;
  onLanguageChange?: (language: string) => Promise<void> | void;
  /** Whether a profile update is in progress (disables inputs/buttons) */
  isUpdating?: boolean;
}

export function ProfileScreen(props: ProfileScreenProps) {
  return (
      <ProfileWeb
        player={props.player}
        avatarUrl={props.avatarUrl}
        country={props.country}
        favoriteClub={props.favoriteClub}
        preferredLanguage={props.preferredLanguage}
        globalRank={props.globalRank}
        countryRank={props.countryRank}
        matchStatsSummary={props.matchStatsSummary}
        rankedProfile={props.rankedProfile}
        rankedProfileLoading={props.rankedProfileLoading}
        recentMatches={props.recentMatches}
        recentMatchesLoading={props.recentMatchesLoading}
        recentMatchesError={props.recentMatchesError}
        previousNicknames={props.previousNicknames}
        nicknameChangesRemaining={props.nicknameChangesRemaining}
        nicknameChangesTotal={props.nicknameChangesTotal}
        nicknameNextChangeAt={props.nicknameNextChangeAt}
        onNameChange={props.onNameChange}
        onAvatarChange={props.onAvatarChange}
        onClubChange={props.onClubChange}
        onLanguageChange={props.onLanguageChange}
        isUpdating={props.isUpdating}
      />
  );
}
