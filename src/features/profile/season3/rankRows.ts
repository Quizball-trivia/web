import { LEADERBOARD_GAMES } from "@/features/leaderboard/boards";
import type { RankPosition } from "@/lib/domain";
import type { RankedProfileResponse } from "@/lib/repositories/ranked.repo";
import { getRankedTierProgress, RANKED_TIER_BANDS, type RankedTier } from "@/utils/rankedTier";

export interface BoardPlace {
  rank: number;
  total: number;
  points: number;
}

export interface ProfileBoards {
  ticTacToe: BoardPlace | null;
  auction: BoardPlace | null;
}

/** One game the player has a place in. Quiz Match has tiers (RP); Tic Tac Toe and Auction only points and a place. */
export type RankRow =
  | {
      kind: "tiered";
      slug: string;
      tier: RankedTier;
      rp: number;
      rank: number | null;
      /** 0–100 through the current tier. */
      progress: number;
      next: { tier: RankedTier; rpToGo: number } | null;
    }
  | { kind: "placement"; slug: string; played: number; required: number }
  | { kind: "points"; slug: string; points: number; rank: number };

export interface ProfileRanks {
  rows: RankRow[];
  /** The best tier (the card's frame), null while unranked. */
  best: { tier: RankedTier; rp: number; slug: string; rank: number | null } | null;
  /** Games with a table where the player has no place yet, in the leaderboard's order. */
  unranked: string[];
  /** Games whose ranked table hasn't started yet (no rank can be earned there today). */
  soon: string[];
  /** Places actually held (placement in progress is not a rank). */
  rankedCount: number;
}

const QUIZ_MATCH = "match";
const TIC_TAC_TOE = "mini-football-grid";

function nextBand(maxRpExclusive: number | null) {
  return maxRpExclusive === null ? null : RANKED_TIER_BANDS.find((band) => band.minRp === maxRpExclusive) ?? null;
}

/** A Season 3 per-game rank (rank layer), by the game's slug; `null` standing: the game's ranked queue is open, no match yet. */
export interface GameRankStanding {
  placed: boolean;
  placement: { played: number; needed: number };
  rp?: number;
  tier?: string;
  rank?: number | null;
  bands: Array<{ tier: string; minRp: number }>;
}
export type ProfileGameRanks = Record<string, GameRankStanding | null>;

/**
 * Only real places: Quiz Match from the ranked profile, the Tic Tac Toe and Auction boards, and the Season 3 per-game
 * ranks of the games whose ranked queue is open (`games`; a game missing from it has not started: "soon"). Once
 * `games` has Quiz Match or Tic Tac Toe (their rank-layer queue is open), that standing replaces the legacy row.
 */
export function profileRanks(ranked: RankedProfileResponse | null, globalRank: RankPosition | null, boards: ProfileBoards | null, games: ProfileGameRanks = {}): ProfileRanks {
  const rows: RankRow[] = [];
  let best: ProfileRanks["best"] = null;
  // Quiz Match's legacy rank, unless the rank layer's standing replaces it (below, in the leaderboard's order).
  const legacy = QUIZ_MATCH in games ? null : ranked;
  if (legacy && legacy.placementStatus === "placed") {
    const progress = getRankedTierProgress(legacy.rp);
    const next = nextBand(progress.maxRpExclusive);
    rows.push({
      kind: "tiered",
      slug: QUIZ_MATCH,
      tier: progress.tier,
      rp: legacy.rp,
      rank: globalRank?.rank ?? null,
      progress: Math.round(progress.progress),
      next: next ? { tier: next.tier, rpToGo: Math.max(0, next.minRp - legacy.rp) } : null,
    });
    best = { tier: progress.tier, rp: legacy.rp, slug: QUIZ_MATCH, rank: globalRank?.rank ?? null };
  } else if (legacy && legacy.placementPlayed > 0) {
    rows.push({ kind: "placement", slug: QUIZ_MATCH, played: legacy.placementPlayed, required: Math.max(1, legacy.placementRequired) });
  }
  for (const game of LEADERBOARD_GAMES) {
    const standing = game.rankKey || game.rankLayer ? games[game.slug] : undefined;
    if (!standing) continue;
    if (standing.placed && standing.rp !== undefined && standing.tier) {
      const index = standing.bands.reduce((at, band, i) => (standing.rp! >= band.minRp ? i : at), 0);
      const from = standing.bands[index]?.minRp ?? 0;
      const next = standing.bands[index + 1] ?? null;
      const tier = standing.tier as RankedTier;
      rows.push({
        kind: "tiered", slug: game.slug, tier, rp: standing.rp, rank: standing.rank ?? null,
        progress: next ? Math.round(Math.min(100, Math.max(0, ((standing.rp - from) / (next.minRp - from)) * 100))) : 100,
        next: next ? { tier: next.tier as RankedTier, rpToGo: Math.max(0, next.minRp - standing.rp) } : null,
      });
      // The card's frame is the highest tier held in any game (tiers share one ladder of names).
      const order = (name: RankedTier) => RANKED_TIER_BANDS.findIndex((band) => band.tier === name);
      if (!best || order(tier) > order(best.tier)) best = { tier, rp: standing.rp, slug: game.slug, rank: standing.rank ?? null };
    } else if (standing.placement.played > 0) {
      rows.push({ kind: "placement", slug: game.slug, played: standing.placement.played, required: Math.max(1, standing.placement.needed) });
    }
  }
  const pointRows: RankRow[] = [];
  if (boards?.ticTacToe && !(TIC_TAC_TOE in games)) pointRows.push({ kind: "points", slug: TIC_TAC_TOE, points: boards.ticTacToe.points, rank: boards.ticTacToe.rank });
  if (boards?.auction) pointRows.push({ kind: "points", slug: "auction", points: boards.auction.points, rank: boards.auction.rank });
  pointRows.sort((a, b) => (a.kind === "points" && b.kind === "points" ? a.rank - b.rank : 0));
  rows.push(...pointRows);
  const placed = new Set(rows.filter((row) => row.kind !== "placement").map((row) => row.slug));
  const open = LEADERBOARD_GAMES.filter((game) => !placed.has(game.slug));
  return {
    rows,
    best,
    unranked: open.filter((game) => game.board !== null && (!game.rankKey || game.slug in games)).map((game) => game.slug),
    soon: open.filter((game) => game.board === null || (game.rankKey && !(game.slug in games))).map((game) => game.slug),
    rankedCount: placed.size,
  };
}
