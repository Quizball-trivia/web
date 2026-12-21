import { describe, expect, it } from "vitest";
import type { RankedProfileResponse } from "@/lib/repositories/ranked.repo";
import { profileRanks } from "../rankRows";

const ranked = (over: Partial<RankedProfileResponse>): RankedProfileResponse => ({
  rp: 0, tier: "Academy", placementStatus: "placed", placementPlayed: 3, placementRequired: 3, placementWins: 1, currentWinStreak: 0, lastRankedMatchAt: null, ...over,
});

describe("profileRanks", () => {
  it("placed in Kick Off: a tiered row with the place, progress and the next tier; it is the best rank", () => {
    const { rows, best, unranked } = profileRanks(ranked({ rp: 1700 }), { rank: 88, total: 900 }, null);
    expect(rows).toEqual([{ kind: "tiered", slug: "match", tier: "Rotation", rp: 1700, rank: 88, progress: 29, next: { tier: "Starting11", rpToGo: 500 } }]);
    expect(best).toEqual({ tier: "Rotation", rp: 1700, slug: "match", rank: 88 });
    expect(unranked).not.toContain("match");
    expect(unranked).toEqual(["mini-football-grid", "auction"]);
  });

  it("the top tier has no next tier", () => {
    expect(profileRanks(ranked({ rp: 9500 }), null, null).rows[0]).toMatchObject({ tier: "GOAT", next: null, rank: null });
  });

  it("in placements: a placement row, no best rank; no Kick Off games at all: not listed", () => {
    expect(profileRanks(ranked({ placementStatus: "in_progress", placementPlayed: 1 }), null, null)).toMatchObject({
      rows: [{ kind: "placement", slug: "match", played: 1, required: 3 }],
      best: null,
    });
    expect(profileRanks(ranked({ placementStatus: "in_progress", placementPlayed: 1 }), null, null)).toMatchObject({ rankedCount: 0, unranked: ["mini-football-grid", "auction"] });
    const none = profileRanks(ranked({ placementStatus: "unplaced", placementPlayed: 0 }), null, null);
    expect(none.rows).toEqual([]);
    expect(none.unranked).toEqual(["match", "mini-football-grid", "auction"]);
  });

  it("ignores extra standings for rows, placement progress, counts and the best rank", () => {
    const ranks = profileRanks(null, null, { auction: { rank: 5, total: 12, points: 505 }, ticTacToe: null }, {
      tenable: { placed: true, placement: { played: 3, needed: 3 }, rp: 650, tier: "Bench", rank: 4, bands: [] },
      "football-draft": { placed: false, placement: { played: 2, needed: 3 }, bands: [] },
      minuto: null,
    });
    expect(ranks).toEqual({
      rows: [{ kind: "points", slug: "auction", rank: 5, points: 505 }],
      best: null,
      rankedCount: 1,
      unranked: ["match", "mini-football-grid"],
    });
  });

  it("Tic Tac Toe and Auction places are points rows, best place first; never invented for other games", () => {
    const { rows, unranked, rankedCount } = profileRanks(null, null, {
      ticTacToe: { rank: 40, total: 300, points: 120 },
      auction: { rank: 3, total: 50, points: 900 },
    });
    expect(rows.map((row) => row.slug)).toEqual(["auction", "mini-football-grid"]);
    expect(unranked).toEqual(["match"]);
    expect(rankedCount).toBe(2);
  });
});

describe("profileRanks with Kick Off / Tic Tac Toe on the rank layer", () => {
  const bands = [{ tier: "Academy", minRp: 0 }, { tier: "Reserve", minRp: 400 }, { tier: "Bench", minRp: 600 }, { tier: "Rotation", minRp: 800 }];
  const tttBoard = { ticTacToe: { rank: 40, total: 300, points: 120 }, auction: null };

  it("two games in the same tier: the best rank is the higher number", () => {
    const standing = (rp: number) => ({ placed: true, placement: { played: 3, needed: 3 }, rp, tier: "Rotation", rank: 4, bands });
    expect(profileRanks(null, null, null, { match: standing(1110), auction: standing(1180) }).best).toMatchObject({ slug: "auction", rp: 1180 });
    expect(profileRanks(null, null, null, { match: standing(1190), auction: standing(1180) }).best).toMatchObject({ slug: "match", rp: 1190 });
  });

  it("a Kick Off standing replaces the legacy ranked row (one row, the rank layer's), and sets the best rank", () => {
    const { rows, best } = profileRanks(ranked({ rp: 1700 }), { rank: 88, total: 900 }, null, { match: { placed: true, placement: { played: 3, needed: 3 }, rp: 650, tier: "Bench", rank: 12, bands } });
    expect(rows.filter((row) => row.slug === "match")).toEqual([{ kind: "tiered", slug: "match", tier: "Bench", rp: 650, rank: 12, progress: 25, next: { tier: "Rotation", rpToGo: 150 } }]);
    expect(best).toEqual({ tier: "Bench", rp: 650, slug: "match", rank: 12 });
  });

  it("listed but not played yet: no legacy row, Kick Off is unranked", () => {
    const { rows, unranked, best } = profileRanks(ranked({ rp: 1700 }), { rank: 88, total: 900 }, null, { match: null });
    expect(rows).toEqual([]);
    expect(best).toBeNull();
    expect(unranked).toContain("match");
  });

  it("placements on the rank layer replace a legacy placement", () => {
    const { rows } = profileRanks(ranked({ placementStatus: "in_progress", placementPlayed: 1 }), null, null, { match: { placed: false, placement: { played: 2, needed: 3 }, bands } });
    expect(rows).toEqual([{ kind: "placement", slug: "match", played: 2, required: 3 }]);
  });

  it("a Tic Tac Toe standing replaces the points row; not listed, the points row stays", () => {
    const replaced = profileRanks(null, null, tttBoard, { "mini-football-grid": { placed: true, placement: { played: 3, needed: 3 }, rp: 420, tier: "Reserve", rank: 3, bands } });
    expect(replaced.rows).toEqual([{ kind: "tiered", slug: "mini-football-grid", tier: "Reserve", rp: 420, rank: 3, progress: 10, next: { tier: "Bench", rpToGo: 180 } }]);
    expect(profileRanks(null, null, tttBoard, { tenable: null }).rows).toEqual([{ kind: "points", slug: "mini-football-grid", points: 120, rank: 40 }]);
  });

  it("nothing listed: exactly today's legacy rows", () => {
    expect(profileRanks(ranked({ rp: 1700 }), { rank: 88, total: 900 }, tttBoard, {})).toEqual(profileRanks(ranked({ rp: 1700 }), { rank: 88, total: 900 }, tttBoard));
    expect(profileRanks(ranked({ rp: 1700 }), { rank: 88, total: 900 }, tttBoard).rows.map((row) => row.slug)).toEqual(["match", "mini-football-grid"]);
  });
});
