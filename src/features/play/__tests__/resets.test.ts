import { describe, expect, it } from "vitest";
import { DAILY_CHALLENGE_MODES, doneTodayGames, msUntilReset, resetZoneOf, type ResetZone } from "../playCards";
import { buildSeason3Cards } from "../season3/season3Cards";

const HOUR = 3600_000;

describe("each group of dailies counts down to its own midnight", () => {
  it("knows the clock of every game", () => {
    expect(resetZoneOf("football-codenames")).toBe("America/Argentina/Buenos_Aires");
    expect(resetZoneOf("sky-shot")).toBe("America/Argentina/Buenos_Aires");
    expect(resetZoneOf("mini-guess-the-goal")).toBe("Asia/Tbilisi");
    expect(resetZoneOf("daily-countdown")).toBe("UTC");
  });

  it("midnight in each zone", () => {
    const now = new Date("2026-12-17T19:00:00Z");
    expect(msUntilReset("UTC", now)).toBe(5 * HOUR);
    expect(msUntilReset("America/Argentina/Buenos_Aires", now)).toBe(8 * HOUR);
    expect(msUntilReset("Asia/Tbilisi", now)).toBe(HOUR);
    expect(msUntilReset("Asia/Tbilisi", new Date("2026-12-17T20:00:00Z"))).toBe(24 * HOUR);
    expect(msUntilReset("UTC", new Date("2026-12-31T23:59:59.500Z"))).toBe(500);
  });

  it("counts a day the clocks change on (a zone that has them, should one of ours start again)", () => {
    const berlin = "Europe/Berlin" as ResetZone;
    expect(msUntilReset(berlin, new Date("2026-03-28T23:00:00Z"))).toBe(23 * HOUR);
    expect(msUntilReset(berlin, new Date("2026-10-24T22:00:00Z"))).toBe(25 * HOUR);
  });
});

describe("daily done for Codenames and Guess the Goal", () => {
  it("Guess the Goal's mark follows Georgia's day, the run games' Buenos Aires'", () => {
    const answer = { day: "2026-12-17", games: ["football-codenames"], ownDay: [{ game: "mini-guess-the-goal", day: "2026-12-17" }] };
    expect([...doneTodayGames(answer, new Date("2026-12-17T19:00:00Z"))]).toEqual(["football-codenames", "mini-guess-the-goal"]);
    // 20:30 UTC: the 18th in Georgia, still the 17th in Buenos Aires.
    expect([...doneTodayGames(answer, new Date("2026-12-17T20:30:00Z"))]).toEqual(["football-codenames"]);
    expect([...doneTodayGames({ ...answer, day: "2026-12-16" }, new Date("2026-12-17T19:00:00Z"))]).toEqual(["mini-guess-the-goal"]);
  });

  it("both cards carry the mark; Tic Tac Toe's live card never does", () => {
    const cards = buildSeason3Cards({
      online: [{ id: "codenames", title: "Codenames", description: "" }, { id: "grid", title: "Tic Tac Toe", description: "" }],
      dailyModes: DAILY_CHALLENGE_MODES, coinModes: [], newSlugs: [], locale: "en",
      isDailyCompleted: (mode) => ["football-codenames", "mini-guess-the-goal", "mini-football-grid"].includes(mode.slug), coinRewardFor: () => undefined,
    });
    const done = (slug: string) => cards.find((card) => card.slug === slug)?.dailyDone;
    expect(done("football-codenames")).toBe(true);
    expect(done("mini-guess-the-goal")).toBe(true);
    expect(done("mini-football-grid")).toBe(false);
  });
});
