import { describe, expect, it } from "vitest";

import { translate } from "@/lib/i18n/messages";
import type { MessageKey } from "@/lib/i18n/messages";
import type { CollectionEntry } from "../api";
import { getItHref, howLine, ownedLine, serialLine } from "../entry";
import { formatPlayTime, playSlugOf, winRate } from "../playTime";

const t = (key: MessageKey, params?: Record<string, string | number>) => translate("en", key, params);
const item = (over: Partial<CollectionEntry> = {}): CollectionEntry => ({ key: "p:x", kind: "item", slot: "ball", owned: true, itemId: "x", rarity: "rare", earnedOnly: false, ...over });

describe("play time display", () => {
  it("minutes under an hour, hours and minutes under ten, one decimal above", () => {
    expect(formatPlayTime(0, t, "en")).toBe("0 min");
    expect(formatPlayTime(12 * 60_000, t, "en")).toBe("12 min");
    expect(formatPlayTime(3 * 3_600_000 + 40 * 60_000, t, "en")).toBe("3 h 40 min");
    expect(formatPlayTime(2 * 3_600_000, t, "en")).toBe("2 h");
    expect(formatPlayTime(42.64 * 3_600_000, t, "en")).toBe("42.6 h");
  });
  it("win rate only with results; game keys map to Play slugs", () => {
    expect(winRate(0, 0)).toBeNull();
    expect(winRate(2, 3)).toBe(67);
    expect(playSlugOf("quiz_match")).toBe("match");
    expect(playSlugOf("football_grid")).toBe("mini-football-grid");
    expect(playSlugOf("party_quiz")).toBeNull();
    expect(playSlugOf("weekend_league")).toBe("weekend-league");
  });
});

describe("collection item lines", () => {
  it("owners: a count up to 20, else the share; nothing without owners", () => {
    expect(ownedLine(item({ ownedShare: { pct: 0.1, below: true, owners: 5 } }), t, "en")).toBe("5 own this");
    expect(ownedLine(item({ ownedShare: { pct: 3, below: false, owners: 400 } }), t, "en")).toBe("3% own this");
    expect(ownedLine(item({ ownedShare: { pct: 0.1, below: true, owners: 21 } }), t, "en")).toBe("Under 0.1% own this");
    expect(ownedLine(item({ ownedShare: { pct: 0, below: false, owners: 0 } }), t, "en")).toBeNull();
  });
  it("serial: open season, closed season, no season", () => {
    expect(serialLine(item({ serial: { no: 7, of: null, season: 3 } }), t, "en")).toBe("No. 7 · S3");
    expect(serialLine(item({ serial: { no: 7, of: 13, season: 3 } }), t, "en")).toBe("No. 7 of 13 · S3");
    expect(serialLine(item({ serial: { no: 2, of: null, season: null } }), t, "en")).toBe("No. 2");
    expect(serialLine(item(), t, "en")).toBeNull();
  });
  it("how to get it and where Get it goes", () => {
    expect(howLine(item({ price: 3000 }), t, "en")).toBe("In the store for 3,000 coins");
    expect(getItHref(item({ price: 3000 }))).toBe("/store#balls");
    expect(getItHref(item({ slot: "style", part: "hair", price: 2000 }))).toBe("/store#hair");
    expect(howLine(item({ price: null }), t, "en")).toBe("Not on sale right now");
    expect(getItHref(item({ price: null }))).toBeNull();
    expect(howLine(item({ earnedOnly: true, path: { source: "event", event: "weekend_league", place: 1, target: null } }), t, "en")).toBe("Finish on a Weekend League podium");
    expect(getItHref(item({ earnedOnly: true, path: { source: "badge", badge: "on_fire", grade: 1, target: 7 } }))).toBe("/badges");
    expect(getItHref(item({ earnedOnly: true, path: { source: "ranked_wins", wins: 50, target: 50 } }))).toBe("/play");
    expect(howLine({ key: "t:x|grant:1", kind: "title", slot: "title", owned: true, rarity: null, earnedOnly: true }, t, "en")).toBe("Earned with a badge. Titles can't be bought.");
  });
});
