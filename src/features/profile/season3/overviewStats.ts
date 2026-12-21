import type { PlayStatsResponse } from "./collection/api";

export interface OverviewRecord {
  gamesPlayed: number;
  wins: number;
  /** Percent, 0–100. */
  winRate: number;
}

/** The Overview's match tiles from the per-game play stats (the Stats tab's numbers); null when they are not shown. */
export function playRecord(stats: PlayStatsResponse | undefined): OverviewRecord | null {
  if (!stats?.visible || stats.pending || !stats.totals || !stats.games) return null;
  const wins = stats.games.reduce((sum, game) => sum + game.wins, 0);
  const decided = stats.games.reduce((sum, game) => sum + game.decided, 0);
  return { gamesPlayed: stats.totals.plays, wins, winRate: decided > 0 ? (wins / decided) * 100 : 0 };
}
