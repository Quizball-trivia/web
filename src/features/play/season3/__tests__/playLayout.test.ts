import { describe, expect, it } from "vitest";
import type { DemoModeCard } from "@/features/demos/demoModes";
import { cardBadges, layoutPlayCards } from "../playLayout";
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
    card("tenable"),
    card("mini-final-third", { group: "coins" }),
    card("football-darts-501"),
    card("football-draft"),
    card("lab-missing-xi"),
    card("pistas"),
  ];

  it("ranked row: Kick Off, Auction, Tic Tac Toe, in that order", () => {
    expect(layoutPlayCards(cards).ranked.map((c) => c.slug)).toEqual(["match", "auction", "mini-football-grid"]);
  });

  it("all games: the full games, Football Draft then Darts first, the rest in their order", () => {
    expect(layoutPlayCards(cards).games.map((c) => c.slug)).toEqual(["football-draft", "football-darts-501", "football-codenames", "tenable", "pistas"]);
  });

  it("daily challenge: Sky Shot first, then the other daily challenges", () => {
    expect(layoutPlayCards(cards).daily.map((c) => c.slug)).toEqual(["sky-shot", "daily-trueFalse"]);
  });

  it("other games: the coin games and minis", () => {
    expect(layoutPlayCards(cards).other.map((c) => c.slug)).toEqual(["mini-final-third", "lab-missing-xi"]);
  });

  it("no card appears twice; the friends room's mode card is left to its own section", () => {
    const layout = layoutPlayCards(cards.filter((c) => c.slug !== "auction" && c.slug !== "sky-shot"));
    expect(layout.ranked.map((c) => c.slug)).toEqual(["match", "mini-football-grid"]);
    expect(layout.daily.map((c) => c.slug)).toEqual(["daily-trueFalse"]);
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
    expect(cardBadges(card("football-treble", { group: "page" }))).toEqual(["friends", "solo"]);
  });

  it("Sky Shot is a solo daily", () => {
    expect(cardBadges(card("sky-shot"))).toEqual(["solo", "daily"]);
  });

  it("a game that is not out yet has no badges", () => {
    expect(cardBadges(card("football-chess", { group: "page", soon: true }))).toEqual([]);
  });
});
