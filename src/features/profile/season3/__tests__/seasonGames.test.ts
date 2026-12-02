import { describe, expect, it } from "vitest";
import type { RankedProfileResponse } from "@/lib/repositories/ranked.repo";
import { seasonGames } from "../seasonGames";

const ranked = (over: Partial<RankedProfileResponse>): RankedProfileResponse => ({
  rp: 0, tier: "Academy", placementStatus: "placed", placementPlayed: 3, placementRequired: 3, placementWins: 1, currentWinStreak: 0, lastRankedMatchAt: null, ...over,
});
const record = { gamesPlayed: 14, wins: 10, draws: 1, losses: 3, winRate: 71 };

describe("seasonGames", () => {
  it("one entry per game held, each with its own data; Quiz Match alone carries a tier and a match record", () => {
    const { games } = seasonGames(ranked({ rp: 2300 }), { rank: 10, total: 900 }, {
      ticTacToe: { rank: 40, total: 300, points: 120 },
      auction: { rank: 3, total: 50, points: 900 },
    }, record);
    expect(games).toEqual([
      { kind: "tiered", slug: "match", tier: "Starting11", rp: 2300, rank: 10, placement: null, record },
      { kind: "points", slug: "mini-football-grid", rank: 40, points: 120 },
      { kind: "points", slug: "auction", rank: 3, points: 900 },
    ]);
  });

  it("opens on Quiz Match when played this season, even when a board place is relatively better", () => {
    const boards = { ticTacToe: { rank: 40, total: 300, points: 120 }, auction: { rank: 3, total: 50, points: 900 } };
    expect(seasonGames(ranked({ rp: 2300 }), { rank: 10, total: 900 }, boards, record).defaultSlug).toBe("match");
    expect(seasonGames(ranked({ rp: 2300 }), { rank: 200, total: 900 }, boards, record).defaultSlug).toBe("match");
    expect(seasonGames(ranked({ rp: 2300 }), null, boards, record).defaultSlug).toBe("match");
  });

  it("without Quiz Match this season, opens on the best board place relative to its size", () => {
    const boards = { ticTacToe: { rank: 40, total: 300, points: 120 }, auction: { rank: 3, total: 50, points: 900 } };
    expect(seasonGames(null, null, boards, null).defaultSlug).toBe("auction");
  });

  it("a missing season record stays null (never a made-up zero); a past-season finish keeps Quiz Match reachable", () => {
    const boards = { ticTacToe: null, auction: { rank: 3, total: 50, points: 900 } };
    expect(seasonGames(null, null, boards, null).games.map((g) => g.slug)).toEqual(["auction"]);
    const withHistory = seasonGames(null, null, boards, null, true);
    expect(withHistory.games[0]).toMatchObject({ slug: "match", tier: null, record: null });
    expect(withHistory.defaultSlug).toBe("auction");
  });

  it("only real games: no boards, no Quiz Match matches → Quiz Match alone, unranked", () => {
    const { games, defaultSlug } = seasonGames(null, null, null, null);
    expect(games).toEqual([{ kind: "tiered", slug: "match", tier: null, rp: null, rank: null, placement: null, record: null }]);
    expect(defaultSlug).toBe("match");
  });

  it("Quiz Match in placement is listed with its placement, never a tier; with no Quiz Match games only the boards are", () => {
    const placing = seasonGames(ranked({ placementStatus: "in_progress", placementPlayed: 1 }), { rank: 5, total: 10 }, null, null);
    expect(placing.games[0]).toMatchObject({ tier: null, rank: null, placement: { played: 1, required: 3 } });
    const zero = { gamesPlayed: 0, wins: 0, draws: 0, losses: 0, winRate: 0 };
    const boardsOnly = seasonGames(ranked({ placementStatus: "unplaced", placementPlayed: 0 }), null, { ticTacToe: { rank: 1, total: 2, points: 5 }, auction: null }, zero);
    expect(boardsOnly.games.map((g) => g.slug)).toEqual(["mini-football-grid"]);
    expect(boardsOnly.defaultSlug).toBe("mini-football-grid");
  });
});
