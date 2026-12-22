import { afterEach, describe, expect, it, vi } from "vitest";

const LOCALES = ["en", "es", "ka", "tr", "ru", "pt", "de", "fr", "el", "it", "id", "ar"];

/** Every leaf of a copy object as "path:type" (a function's result is checked by calling it with sample numbers). */
function shape(value: unknown, path = ""): string[] {
  if (typeof value === "function") return [`${path}:fn`];
  if (value && typeof value === "object") return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k)).sort();
  return [`${path}:${typeof value}`];
}

afterEach(() => { vi.resetModules(); vi.unstubAllGlobals(); });

describe("online kit copy", () => {
  it("has the same keys in all supported languages, none empty", async () => {
    const { onlineCopy } = await import("../copy");
    const en = shape(onlineCopy("en"));
    for (const locale of LOCALES) {
      const c = onlineCopy(locale);
      expect(shape(c), locale).toEqual(en);
      expect(c.result.placement(1, 3)).toMatch(/1/);
      expect(c.result.placementLeft(2)).toMatch(/2/);
      expect(c.result.guestTitleCoins(450)).toMatch(/\+450/);
      for (const text of [c.playRanked, c.searching, c.found, c.cancel, c.result.guestTitle, c.result.findNew, c.result.coinLimit, c.errors.default]) expect(text.trim().length, locale).toBeGreaterThan(1);
    }
    expect(onlineCopy("xx")).toBe(onlineCopy("en"));
  });

  it("never tells the player what kind of opponent they met", async () => {
    const { onlineCopy } = await import("../copy");
    for (const locale of LOCALES) expect(JSON.stringify(onlineCopy(locale)).toLowerCase(), locale).not.toMatch(/\bbot\b|computer|робот|ბოტ/);
  });
});

describe("Season 3 flag", () => {
  it("off: no online game is known, the release state is never asked for, nothing ranked can be drawn", async () => {
    vi.doMock("@/lib/config", () => ({ SEASON_3_ENABLED: false, API_BASE_URL: "http://api.invalid" }));
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const games = await import("../onlineGames");
    const state = await import("../useRankState");
    expect(games.onlineGameById("tenable")).toBeNull();
    expect(games.onlineGameBySlug("tenable")).toBeNull();
    expect(await state.fetchRankState()).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("on: the game is known, and it is open only when the backend lists it under an open season", async () => {
    vi.doMock("@/lib/config", () => ({ SEASON_3_ENABLED: true, API_BASE_URL: "http://api.invalid" }));
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ season: { number: 3 }, games: ["tenable"], placementGames: 3 }) })));
    const games = await import("../onlineGames");
    const state = await import("../useRankState");
    expect(games.onlineGameById("tenable")?.home).toBe("/football-tenable");
    expect(games.onlineQueuePath(games.onlineGameById("tenable")!)).toBe("/online/tenable");
    expect((await state.fetchRankState())?.games).toEqual(["tenable"]);
  });

  it("the last answer is handed out for 30 s only, so a page never starts from an old switch", async () => {
    vi.useFakeTimers();
    try {
      vi.doMock("@/lib/config", () => ({ SEASON_3_ENABLED: true, API_BASE_URL: "http://api.invalid" }));
      vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ season: { number: 3 }, games: ["tenable"], placementGames: 3 }) })));
      const state = await import("../useRankState");
      expect(state.lastRankState()).toBeNull();
      await state.fetchRankState();
      expect(state.lastRankState()?.games).toEqual(["tenable"]);
      vi.advanceTimersByTime(30_000);
      expect(state.lastRankState()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("a backend that cannot be reached means closed, not open", async () => {
    vi.doMock("@/lib/config", () => ({ SEASON_3_ENABLED: true, API_BASE_URL: "http://api.invalid" }));
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    const state = await import("../useRankState");
    expect(await state.fetchRankState()).toBeNull();
  });
});
