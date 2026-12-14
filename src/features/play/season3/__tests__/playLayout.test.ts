import { describe, expect, it } from "vitest";
import type { DemoModeCard } from "@/features/demos/demoModes";
import { cardBadges, layoutPlayCards } from "../playLayout";
import type { Season3Card } from "../season3Cards";

const card = (slug: string, extra: Partial<Season3Card> = {}): Season3Card => ({
  slug, kind: "quiz", title: slug, description: "", isNew: false, group: "daily", dailyDone: false, dailyCoins: null, searchTexts: [], ...extra,
});

describe("Play page layout", () => {
  const cards = [
    card("match", { group: "online", online: "ranked" }),
    card("mini-football-grid", { group: "online", online: "grid" }),
    card("football-codenames", { group: "online", online: "codenames" }),
    card("auction", { group: "online", online: "auction" }),
    card("sky-shot"),
    card("tenable"),
    card("football-darts-501"),
    card("football-draft"),
    card("pistas"),
  ];

  it("ranked row: Kick Off, Auction, Tic Tac Toe, in that order", () => {
    expect(layoutPlayCards(cards).ranked.map((c) => c.slug)).toEqual(["match", "auction", "mini-football-grid"]);
  });

  it("the daily challenge is Sky Shot, and it is not repeated in the library", () => {
    const layout = layoutPlayCards(cards);
    expect(layout.daily?.slug).toBe("sky-shot");
    expect(layout.library.map((c) => c.slug)).not.toContain("sky-shot");
  });

  it("library opens with Football Draft then Darts, the rest keep their order", () => {
    expect(layoutPlayCards(cards).library.map((c) => c.slug)).toEqual(["football-draft", "football-darts-501", "football-codenames", "tenable", "pistas"]);
  });

  it("a ranked game that is switched off simply leaves the row; no card appears twice", () => {
    const layout = layoutPlayCards(cards.filter((c) => c.slug !== "auction" && c.slug !== "sky-shot"));
    expect(layout.ranked.map((c) => c.slug)).toEqual(["match", "mini-football-grid"]);
    expect(layout.daily).toBeNull();
    const all = [...layout.ranked, ...layout.library].map((c) => c.slug);
    expect(new Set(all).size).toBe(all.length);
    expect(all).toHaveLength(cards.length - 2);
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
