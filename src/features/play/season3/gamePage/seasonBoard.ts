"use client";

import { leaderboardGame, rankLayerBoardOf, type LeaderboardMode } from "@/features/leaderboard/boards";
import { useRankDiscovery, useRankLayerBoard, useRankLayerBoardRank } from "@/features/leaderboard/rankLayerBoards";
import { useLocale } from "@/contexts/LocaleContext";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { BoardScope, LeaderboardEntry, UserRank } from "@/lib/domain/leaderboard";
import { useBoard, useBoardRank } from "@/lib/queries/leaderboard.queries";
import type { WordBoard, WordBoardRow } from "@/features/wordgames/daily/wordDaily.api";

const WORLD: BoardScope = { kind: "global" };

const toRow = (entry: LeaderboardEntry | UserRank): WordBoardRow => ({
  rank: entry.rank,
  userId: entry.id,
  username: entry.username,
  avatarUrl: entry.avatar && entry.avatar !== entry.id ? entry.avatar : null,
  avatarCustomization: entry.avatarCustomization ?? null,
  country: entry.country ?? null,
  tier: entry.tier || null,
  score: entry.rankPoints,
});

/**
 * The world table the leaderboard shows for a game, as a small board's rows: the same choice of table as
 * LeaderboardScreen (Quiz Match and Tic Tac Toe switch to the rank layer once the backend lists them).
 */
export function useGameSeasonBoard(slug: string, userId: string | undefined) {
  const { t } = useLocale();
  const game = leaderboardGame(slug);
  const mode: LeaderboardMode = game?.board ?? "ranked";
  const exists = !!game?.board;
  const { games: rankGames, retry: retryDiscovery } = useRankDiscovery();
  const layer = rankLayerBoardOf(game, rankGames);
  const needsDiscovery = SEASON_3_ENABLED && !!game?.rankLayer;
  const retryLayer = needsDiscovery ? retryDiscovery : undefined;
  const known = !needsDiscovery || (rankGames !== null && !retryLayer);
  const legacy = exists && known && !layer;
  const legacyRows = useBoard(mode, WORLD, userId, undefined, legacy);
  const legacyRank = useBoardRank(mode, WORLD, userId, undefined, legacy);
  const layerRows = useRankLayerBoard(layer, WORLD, userId, exists);
  const layerRank = useRankLayerBoardRank(layer, WORLD, userId, exists);
  const rows = layer ? layerRows : legacyRows;
  const rank = layer ? layerRank : legacyRank;
  const mine = rank.data?.entry ?? null;
  // Only a successful null response means the viewer hasn't played.
  const waitingForRank = !!userId && rank.data === undefined;
  const data: WordBoard | null = known && rows.data && !waitingForRank
    ? { day: "season", players: mine?.total ?? 0, top: rows.data.slice(0, 10).map(toRow), me: mine ? toRow(mine) : null }
    : null;
  const unit = mode === "auction" ? t("leaderboard.colAP") : mode === "ticTacToe" && !layer ? t("leaderboard.colTP") : t("leaderboard.colRP");
  return {
    exists,
    data,
    unit,
    isPending: !retryLayer && (!known || rows.isPending || (!rows.isError && waitingForRank && rank.isPending)),
    isError: !!retryLayer || (known && (rows.isError || (waitingForRank && rank.isError))),
    refetch: () => {
      if (retryLayer) { retryLayer(); return; }
      void rows.refetch();
      if (userId) void rank.refetch();
    },
  };
}
