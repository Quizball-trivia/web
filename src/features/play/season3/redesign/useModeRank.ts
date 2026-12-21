"use client";

import { leaderboardGame, rankLayerBoardOf } from "@/features/leaderboard/boards";
import { useRankLayerBoardRank } from "@/features/leaderboard/rankLayerBoards";
import { useBoardRank } from "@/lib/queries/leaderboard.queries";

const world = { kind: "global" } as const;

/** The member's world rank, points and tier (games that have tiers) in one ranked mode (Kick Off, Tic Tac Toe or Auction). */
export function useModeRank(slug: string, userId: string | undefined, games: readonly string[] | null, enabled = true) {
  const mode = slug === "match" ? "ranked" : slug === "mini-football-grid" ? "ticTacToe" : "auction";
  const layer = rankLayerBoardOf(leaderboardGame(slug), games);
  const legacy = useBoardRank(mode, world, userId ?? "", undefined, enabled && !!userId && !layer && (games !== null || mode === "auction"));
  const current = useRankLayerBoardRank(layer, world, userId, enabled && !!userId && !!layer);
  const entry = (layer ? current : legacy).data?.entry;
  // The legacy Tic Tac Toe and Auction tables send the player's Kick Off tier, not one of their own.
  const tier = layer || mode === "ranked" ? entry?.tier || null : null;
  return { rank: entry?.rank, points: entry?.rankPoints, tier, layer: !!layer };
}
