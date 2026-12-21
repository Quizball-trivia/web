import type { MatchStatsSummary } from "./matchStatsSummary";
import type { HeadToHeadSummary } from "./headToHead";
import type { UserProgression } from "./progression";
import type { AvatarCustomization } from "@/types/game";

export interface RankPosition {
  rank: number;
  total: number;
}

export interface PreviousNickname {
  nickname: string;
  changedAt: string;
}

export interface PublicProfile {
  id: string;
  nickname: string | null;
  previousNicknames: PreviousNickname[];
  avatarUrl: string | null;
  avatarCustomization: AvatarCustomization | null;
  country: string | null;
  favoriteClub: string | null;
  progression: UserProgression;
  ranked: {
    rp: number;
    tier: string;
    placementStatus: string;
    placementPlayed: number;
    placementRequired: number;
    placementWins: number;
    currentWinStreak: number;
    lastRankedMatchAt: string | null;
  } | null;
  stats: MatchStatsSummary;
  headToHead: HeadToHeadSummary | null;
  globalRank: RankPosition | null;
  countryRank: RankPosition | null;
  /** Season 3: the card animation that plays on this profile (null/absent: still). */
  cardAnimation?: string | null;
  /** Season 3: frame + stamp, earned title, 3 pinned badges (null: switched off). */
  flair?: import("@/features/flair/api").Flair | null;
  /** Season 3: places on the global Tic Tac Toe and Auction boards. */
  boards?: {
    ticTacToe: { rank: number; total: number; points: number } | null;
    auction: { rank: number; total: number; points: number } | null;
  };
}
