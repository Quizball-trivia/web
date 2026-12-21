import type { RecentMatchSummary } from "@/lib/domain/recentMatch";

export interface FormattedMatchScore {
  /** Main score text, e.g. "2-0", "0-0" */
  score: string;
  /** Optional suffix like "(P 3-1)" */
  suffix: string | null;
  /** Optional fixed badge label like "FF" */
  badge: string | null;
  /** Optional localized badge key for user-facing labels. */
  badgeI18nKey: "recentMatches.cancelled" | null;
  /** Badge color variant */
  badgeVariant: "red" | "muted" | null;
}

export function formatMatchScore(match: Pick<
  RecentMatchSummary,
  "status" | "playerGoals" | "opponentGoals" | "playerPenaltyGoals" | "opponentPenaltyGoals" | "winnerDecisionMethod"
> & Partial<Pick<RecentMatchSummary, "game">>): FormattedMatchScore {
  // Tic Tac Toe has no goals: a line wins it, so the result says it all.
  const goalScore = match.game === "football_grid" ? "" : `${match.playerGoals}-${match.opponentGoals}`;

  if (match.status === "abandoned") {
    return { score: goalScore, suffix: null, badge: null, badgeI18nKey: "recentMatches.cancelled", badgeVariant: "muted" };
  }

  if (match.winnerDecisionMethod === "forfeit") {
    return { score: goalScore, suffix: null, badge: "FF", badgeI18nKey: null, badgeVariant: "red" };
  }

  // A ranked shootout that ended level is decided as "draw"; it still went to
  // penalties, so keep the (P x-x) suffix.
  if (match.game !== "football_grid" && (match.winnerDecisionMethod === "penalty_goals" || match.winnerDecisionMethod === "draw")) {
    const penaltyScore = `${match.playerPenaltyGoals}-${match.opponentPenaltyGoals}`;
    return { score: goalScore, suffix: `(P ${penaltyScore})`, badge: null, badgeI18nKey: null, badgeVariant: null };
  }

  return { score: goalScore, suffix: null, badge: null, badgeI18nKey: null, badgeVariant: null };
}
