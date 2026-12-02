"use client";

import { ProfileScreen } from "@/features/profile/ProfileScreen";
import type { ProfileRecentMatch } from "@/features/profile/ProfileWeb";
import type { RankedProfileResponse } from "@/lib/repositories/ranked.repo";
import type { PlayerStats } from "@/types/game";
import { ME } from "@/features/leaderboard/preview/fixtures";
import { COINS, STREAK } from "../fixtures";

export const PROTO_TIER = "Rotation" as const;
export const PROTO_AVATAR = { base: "avatar-2" };

export const PROTO_PLAYER: PlayerStats = {
  id: ME.id, username: ME.username, avatar: "avatar-2", avatarCustomization: PROTO_AVATAR,
  coins: COINS, level: 34, xp: 620, xpToNextLevel: 1000, totalScore: 48210, gamesPlayed: 412,
  correctAnswers: 3120, currentStreak: STREAK.current, bestStreak: STREAK.best,
  achievements: [], badges: [], rank: 412, ownedItems: [], rankPoints: ME.points,
};

const RANKED: RankedProfileResponse = {
  rp: ME.points, tier: PROTO_TIER, placementStatus: "placed", placementPlayed: 3, placementRequired: 3,
  placementWins: 2, currentWinStreak: 4, lastRankedMatchAt: null,
};

const stats = (w: number, l: number, d: number) => ({ gamesPlayed: w + l + d, wins: w, losses: l, draws: d, winRate: Math.round((w / (w + l + d)) * 100) });

/** Today's profile page, unchanged, fed with sample data. */
export function CurrentProfile() {
  return (
    <div className="xl:p-6">
      <ProfileScreen
        player={PROTO_PLAYER}
        country={ME.country}
        favoriteClub={ME.club}
        preferredLanguage="en"
        globalRank={{ rank: 412, total: 48210 }}
        countryRank={{ rank: 9, total: 1630 }}
        matchStatsSummary={{ overall: stats(231, 158, 23), ranked: stats(180, 121, 15), friendly: stats(51, 37, 8) }}
        rankedProfile={RANKED}
        recentMatches={[] as ProfileRecentMatch[]}
      />
    </div>
  );
}
