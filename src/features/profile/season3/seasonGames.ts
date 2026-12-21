import type { ModeMatchStatsSummary, RankPosition } from "@/lib/domain";
import type { RankedProfileResponse } from "@/lib/repositories/ranked.repo";
import { getRankedTierProgress, type RankedTier } from "@/utils/rankedTier";
import type { ProfileBoards } from "./rankRows";

/** One game on the Season card. Only Quiz Match has tiers, a match record and past seasons; the boards have a place and points. */
export type SeasonGame =
  | {
      kind: "tiered";
      slug: "match";
      /** null while unplaced. */
      tier: RankedTier | null;
      rp: number | null;
      rank: number | null;
      placement: { played: number; required: number } | null;
      /** This season's ranked record; null while the stats haven't loaded (never shown as zero). */
      record: ModeMatchStatsSummary | null;
    }
  | { kind: "points"; slug: "mini-football-grid" | "auction"; rank: number; points: number };

export interface SeasonGames {
  games: SeasonGame[];
  /** The game the card opens on: Quiz Match (the only game with seasons) when played this season, else the best board place. */
  defaultSlug: string;
}

/**
 * The games this player holds a place in. Quiz Match also counts while in placement, with season matches played or
 * with a past-season finish (so that history stays reachable); with nothing at all, Quiz Match stays as the single
 * unranked entry.
 */
export function seasonGames(
  ranked: RankedProfileResponse | null,
  globalRank: RankPosition | null,
  boards: ProfileBoards | null,
  record: ModeMatchStatsSummary | null,
  hasPastSeasons = false,
): SeasonGames {
  const games: SeasonGame[] = [];
  // Lower is better: place / board size. Without a board size the place can't be compared, so it sorts last.
  const share = new Map<string, number>();

  const placed = ranked?.placementStatus === "placed";
  const inPlacement = !!ranked && !placed && ranked.placementPlayed > 0;
  const quizMatch: SeasonGame = {
    kind: "tiered",
    slug: "match",
    tier: placed ? getRankedTierProgress(ranked.rp).tier : null,
    rp: placed ? ranked.rp : null,
    rank: placed ? globalRank?.rank ?? null : null,
    placement: inPlacement ? { played: ranked.placementPlayed, required: Math.max(1, ranked.placementRequired) } : null,
    record,
  };
  if (placed || inPlacement || (record?.gamesPlayed ?? 0) > 0 || hasPastSeasons) {
    games.push(quizMatch);
    if (placed && globalRank && globalRank.total > 0) share.set("match", globalRank.rank / globalRank.total);
  }

  const boardGames = [
    { slug: "mini-football-grid" as const, place: boards?.ticTacToe ?? null },
    { slug: "auction" as const, place: boards?.auction ?? null },
  ];
  for (const { slug, place } of boardGames) {
    if (!place) continue;
    games.push({ kind: "points", slug, rank: place.rank, points: place.points });
    if (place.total > 0) share.set(slug, place.rank / place.total);
  }

  if (games.length === 0) games.push(quizMatch);

  if (placed || inPlacement || (record?.gamesPlayed ?? 0) > 0) return { games, defaultSlug: "match" };
  const best = games.reduce((a, b) => ((share.get(b.slug) ?? Infinity) < (share.get(a.slug) ?? Infinity) ? b : a));
  return { games, defaultSlug: best.slug };
}
