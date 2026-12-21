import { renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useModeRank } from "../redesign/useModeRank";

const boards = vi.hoisted(() => ({ layer: new Set<string>() }));

vi.mock("@/features/leaderboard/boards", () => ({
  leaderboardGame: (slug: string) => slug,
  rankLayerBoardOf: (game: string) => (boards.layer.has(game) ? `layer:${game}` : null),
}));
vi.mock("@/features/leaderboard/rankLayerBoards", () => ({
  useRankLayerBoardRank: () => ({ data: { entry: { rank: 3, rankPoints: 1450, tier: "Captain" } } }),
}));
// Every legacy table sends the player's Kick Off tier, whatever the game.
vi.mock("@/lib/queries/leaderboard.queries", () => ({
  useBoardRank: () => ({ data: { entry: { rank: 5, rankPoints: 505, tier: "Starting11" } } }),
}));

it("gives a tier only where it is the game's own: Kick Off's table and rank-layer games", () => {
  boards.layer = new Set(["mini-football-grid"]);
  const tierOf = (slug: string) => renderHook(() => useModeRank(slug, "me", [])).result.current.tier;
  expect(tierOf("match")).toBe("Starting11");
  expect(tierOf("mini-football-grid")).toBe("Captain");
  expect(tierOf("auction")).toBeNull();
  boards.layer = new Set(["auction"]);
  expect(tierOf("auction")).toBe("Captain");
  expect(tierOf("mini-football-grid")).toBeNull();
});
