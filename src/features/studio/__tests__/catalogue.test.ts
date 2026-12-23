import { afterEach, describe, expect, it, vi } from "vitest";
import { MatchBuilder } from "@/features/zone-match/storyboard/storyboard.fixtures";
import { feedOf, flowPath } from "../protocol";
import type { StudioGame } from "../types";

const catalogue = async (env: Record<string, string> = {}): Promise<StudioGame[]> => {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return (await import("../catalogue")).studioGames();
};
afterEach(() => vi.unstubAllEnvs());

describe("Game Studio's list of games", () => {
  it("can open every flow by its own address", async () => {
    const games = await catalogue({ NODE_ENV: "development" });
    expect(games.length).toBeGreaterThan(25);
    expect(new Set(games.map((g) => g.key)).size).toBe(games.length);
    for (const g of games) {
      expect(g.key).toMatch(/^[\w-]+$/);
      expect(new Set(g.flows.map((f) => f.id)).size, g.key).toBe(g.flows.length);
      expect(g.flows.some((f) => f.kind === "play"), `${g.key} can be played`).toBe(true);
      for (const f of g.flows) expect(f.id, g.key).toMatch(/^[\w.-]+$/);
      expect(g.cover, `${g.key} has a cover, of a flow it has`).toBeDefined();
    }
  }, 60_000);

  it("shows Kick Off as it is played: without cards", async () => {
    const kickOff = (await catalogue()).find((g) => g.key === "zone-match")!;
    expect(kickOff.flows.length).toBeGreaterThan(40);
    expect(kickOff.flows.filter((f) => /\bcard-|fifty|substitution|\bfog\b|second ball/i.test(`${f.id} ${f.name}`)).map((f) => f.id)).toEqual([]);
    // Its sample matches too: an empty deck is filled at random, no deck means no cards.
    const match = new MatchBuilder(1_000).intro("player").pick().state;
    expect([match.battleStep, match.deck]).toEqual(["mcq", { player: [], opponent: [] }]);
  }, 60_000);

  it("shares one game as a concept: only what can be played, nothing from a development page", async () => {
    const all = await catalogue({ NEXT_PUBLIC_CONCEPT_GAME: "minuto" });
    expect(all.map((g) => g.key)).toEqual(["minuto"]);
    expect(all[0].flows.every((f) => f.kind === "play" && !f.devOnly)).toBe(true);
  }, 60_000);

  it("tells HQ names and addresses, never the screens themselves", () => {
    const game: StudioGame = { key: "g", name: "Game", cover: { flow: "a.b", after: 2 }, flows: [{ id: "a.b", name: "Play", kind: "play", group: "1v1", params: { bar: "0" }, render: () => null }] };
    expect(flowPath(game, game.flows[0])).toBe("/dev/studio/play?bar=0&game=g&flow=a.b");
    expect(feedOf([game])).toEqual([{ key: "g", name: "Game", cover: { flow: "a.b", after: 2 }, flows: [{ id: "a.b", name: "Play", kind: "play", group: "1v1", note: undefined, path: "/dev/studio/play?bar=0&game=g&flow=a.b" }] }]);
  });
});
