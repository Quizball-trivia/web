import type { LeaderboardEntry } from "@/lib/domain/leaderboard";
import type { WordBoardRow } from "./wordDaily.api";

export const toEntry = (row: WordBoardRow, myId: string | undefined, formatPoints?: (row: WordBoardRow) => string): LeaderboardEntry => ({
  id: row.userId, rank: row.rank, username: row.username, avatar: row.avatarUrl || row.userId, avatarCustomization: row.avatarCustomization,
  country: row.country, tier: row.tier ?? "", rankPoints: row.score, isCurrentUser: row.userId === myId, trend: "same", trendValue: 0,
  ...(formatPoints ? { pointsText: formatPoints(row) } : {}),
});
