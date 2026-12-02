import { describe, expect, it } from "vitest";
import { DAILY_CHALLENGE_SLUGS, HOT_GAME_SLUGS, HOT_ROW_SIZE } from "@/features/play/playCatalog";
import { LEADERBOARD_GAMES } from "../boards";
import { orderLeaderboardGames, popularityOrder } from "../gameOrder";

const GAMES = ["match", "tenable", "mini-football-grid", "football-draft", "minuto", "auction", "ultimo"];
const POPULAR = ["auction", "match", "football-draft", "tenable", "mini-football-grid", "minuto"];

describe("leaderboard game order", () => {
  it("guests and players without a place: popularity only", () => {
    expect(orderLeaderboardGames(GAMES, POPULAR)).toEqual(["auction", "match", "football-draft", "tenable", "mini-football-grid", "minuto", "ultimo"]);
    expect(orderLeaderboardGames(GAMES, POPULAR, { match: undefined, auction: null })).toEqual(orderLeaderboardGames(GAMES, POPULAR));
  });

  it("games where the player has a place come first, best place first", () => {
    expect(orderLeaderboardGames(GAMES, POPULAR, { "mini-football-grid": 3, match: 120 })).toEqual([
      "mini-football-grid",
      "match",
      "auction",
      "football-draft",
      "tenable",
      "minuto",
      "ultimo",
    ]);
  });

  it("equal places: the more popular game first", () => {
    expect(orderLeaderboardGames(GAMES, POPULAR, { match: 7, auction: 7, "mini-football-grid": 7 }).slice(0, 3)).toEqual(["auction", "match", "mini-football-grid"]);
  });

  it("ignores places that are not real ranks", () => {
    expect(orderLeaderboardGames(GAMES, POPULAR, { match: 0, auction: Number.NaN, tenable: -2 })).toEqual(orderLeaderboardGames(GAMES, POPULAR));
  });

  it("games the Play page doesn't rank keep their own order at the end", () => {
    expect(orderLeaderboardGames(["b", "a", "match", "c"], ["match"])).toEqual(["match", "b", "a", "c"]);
  });

  it("popularity is the Play page's: its hot row as shown (switched-off cards out, four cards), then its daily row", () => {
    const hot = ["football-draft", "match", "tenable", "auction", "mini-football-grid"];
    const daily = ["minuto", "tenable", "football-draft", "pistas"];
    expect(popularityOrder({ hot, daily })).toEqual(["football-draft", "match", "tenable", "auction", "minuto", "pistas"]);
    expect(popularityOrder({ hot, daily }, (slug) => slug !== "auction")).toEqual(["football-draft", "match", "tenable", "mini-football-grid", "minuto", "pistas"]);
    // Without numbers: both rows' hand-made order.
    expect(popularityOrder({ hot: null, daily: null }).slice(0, HOT_ROW_SIZE)).toEqual(HOT_GAME_SLUGS.slice(0, HOT_ROW_SIZE));
    expect(popularityOrder({ hot: null, daily: null }).slice(HOT_ROW_SIZE).filter((slug) => !HOT_GAME_SLUGS.includes(slug))).toEqual(DAILY_CHALLENGE_SLUGS.filter((slug) => !HOT_GAME_SLUGS.includes(slug)));
  });

  it("every leaderboard game appears exactly once", () => {
    const slugs = LEADERBOARD_GAMES.map((game) => game.slug);
    const order = orderLeaderboardGames(slugs, popularityOrder({ hot: null, daily: null }), { auction: 2 });
    expect([...order].sort()).toEqual([...slugs].sort());
    expect(order[0]).toBe("auction");
  });
});
