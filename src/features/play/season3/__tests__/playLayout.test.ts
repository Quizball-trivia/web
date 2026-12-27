import { SEASON_3_ENABLED } from "@/lib/config";
import { describe, expect, it } from "vitest";
import type { DemoModeCard } from "@/features/demos/demoModes";
import { cardBadges, featuredDailies, layoutPlayCards, orderPlayList } from "../playLayout";
import type { Season3Card } from "../season3Cards";

const card = (slug: string, extra: Partial<Season3Card> = {}): Season3Card => ({
  slug, kind: "quiz", title: slug, description: "", isNew: false, group: "daily", dailyDone: false, dailyCoins: null, searchTexts: [], ...extra,
});

describe("Play page layout", () => {
  const dailyMode = (slug: string) => ({ slug, dailyType: slug.replace("daily-", "") }) as unknown as DemoModeCard;
  const cards = [
    card("match", { group: "online", online: "ranked" }),
    card("friendly", { group: "online", online: "friendly" }),
    card("mini-football-grid", { group: "online", online: "grid" }),
    card("football-codenames", { group: "online", online: "codenames" }),
    card("auction", { group: "online", online: "auction" }),
    card("daily-trueFalse", { mode: dailyMode("daily-trueFalse") }),
    card("sky-shot"),
    card("football-chess"),
    card("football-treble"),
    card("shared-player"),
    card("daily-statSniper", { mode: dailyMode("daily-statSniper") }),
    card("tenable"),
    card("mini-final-third", { group: "coins" }),
    card("football-darts-501"),
    card("football-draft"),
    card("lab-missing-xi"),
    card("pistas"),
  ];

  it("shows the six featured ranked games in order", () => {
    expect(layoutPlayCards(cards).ranked.map((c) => c.slug)).toEqual(["match", "auction", "mini-football-grid", "tenable", "sky-shot", "football-darts-501"]);
  });

  it("keeps the unranked games in the library", () => {
    expect(layoutPlayCards(cards).games.map((c) => c.slug)).toEqual(["football-treble", "football-chess", "shared-player", "daily-statSniper", "football-codenames", "pistas"]);
  });

  it("daily challenge: Draft first, then the other daily challenges", () => {
    expect(layoutPlayCards(cards).daily.map((c) => c.slug)).toEqual(["football-draft", "daily-trueFalse"]);
  });

  it("offers Sky Shot in both Ranked and Daily alongside Draft without duplicating catalog entries", () => {
    const layout = layoutPlayCards(cards);
    const choices = featuredDailies(layout);
    expect(choices.map((c) => c.slug)).toEqual(["sky-shot", "football-draft"]);
    expect(layout.ranked).toContain(choices[0]);
    expect(layout.daily).toContain(choices[1]);
    expect(featuredDailies({ ...layout, ranked: [] })).toEqual([choices[1]]);
  });

  it("other games: the coin games and minis", () => {
    expect(layoutPlayCards(cards).other.map((c) => c.slug)).toEqual(["mini-final-third", "lab-missing-xi"]);
  });

  it("no card appears twice; the friends room's mode card is left to its own section", () => {
    const layout = layoutPlayCards(cards.filter((c) => c.slug !== "auction" && c.slug !== "sky-shot"));
    expect(layout.ranked.map((c) => c.slug)).toEqual(["match", "mini-football-grid", "tenable", "football-darts-501"]);
    expect(layout.daily.map((c) => c.slug)).toEqual(["football-draft", "daily-trueFalse"]);
    const all = [...layout.ranked, ...layout.games, ...layout.daily, ...layout.other].map((c) => c.slug);
    expect(new Set(all).size).toBe(all.length);
    expect(all).not.toContain("friendly");
    expect(all).toHaveLength(cards.length - 3);
  });
});

describe("Card badges", () => {
  it("an online mode is online and with friends", () => {
    expect(cardBadges(card("match", { group: "online", online: "ranked" }))).toEqual(["online", "friends"]);
  });

  it("a daily game with an open ranked queue shows all four", () => {
    const mode = { slug: "daily-statSniper", dailyType: "statSniper" } as unknown as DemoModeCard;
    expect(cardBadges(card("daily-statSniper", { mode }), new Set(["daily-statSniper"]))).toEqual(["online", "friends", "solo", "daily"]);
    expect(cardBadges(card("daily-statSniper", { mode }))).toEqual(["friends", "solo", "daily"]);
  });

  it("a game with one run a day is a daily too", () => {
    expect(cardBadges(card("football-darts-501"))).toEqual(["friends", "solo", "daily"]);
    expect(cardBadges(card("football-treble", { group: "page" }))).toEqual(SEASON_3_ENABLED ? ["online", "friends"] : ["friends"]);
  });

  it("Sky Shot is a solo daily", () => {
    expect(cardBadges(card("sky-shot"))).toEqual(["solo", "daily"]);
  });

  it("a game that is not out yet has no badges", () => {
    expect(cardBadges(card("football-chess", { group: "page", soon: true }))).toEqual([]);
  });
});

describe("Play list order", () => {
  const games = ["football-chess", "auction", "daily-statSniper", "tenable"].map((slug) => card(slug));
  const reach = { auction: 200, "daily:statSniper": 100, tenable: 300 };
  it("pins favourites and orders each group by distinct players using API keys", () => {
    expect(orderPlayList(games, ["football-chess", "daily-statSniper"], reach).map(c => c.slug))
      .toEqual(["daily-statSniper", "football-chess", "tenable", "auction"]);
    expect(orderPlayList(games, [], reach).map(c => c.slug))
      .toEqual(["tenable", "auction", "daily-statSniper", "football-chess"]);
  });
  it("keeps ties stable and respects favourites without a feed", () => {
    expect(orderPlayList(games, [], { auction: 5, tenable: 5 })).toEqual([games[1], games[3], games[0], games[2]]);
    expect(orderPlayList(games, ["tenable"], undefined)).toEqual([games[3], ...games.slice(0, 3)]);
    expect(games[0].slug).toBe("football-chess");
  });
});
