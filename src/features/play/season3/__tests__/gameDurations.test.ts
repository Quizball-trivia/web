import { describe, expect, it } from "vitest";
import { GAME_DURATIONS, QUICK_MIN_WITHIN_5_MIN_PCT, isQuickByDuration } from "../gameDurations";
import { isQuick } from "../gameKinds";
import { ONLINE_MODE_SLUG } from "../season3Cards";
import { DAILY_CHALLENGE_SLUGS, PLAY_WITH_COINS_SLUGS } from "../../playCatalog";

describe("Under 5 min filter", () => {
  it("has a measured or estimated duration for every game on the Season 3 Play page", () => {
    const online = Object.values(ONLINE_MODE_SLUG).filter((slug) => slug !== "friendly");
    const onPage = [...DAILY_CHALLENGE_SLUGS, ...PLAY_WITH_COINS_SLUGS, ...online, "football-treble", "football-chess"];
    for (const slug of onPage) expect(GAME_DURATIONS[slug], slug).toBeDefined();
  });

  it("follows the duration table: quick exactly when enough plays end within five minutes", () => {
    for (const [slug, duration] of Object.entries(GAME_DURATIONS)) {
      const expected = duration.within5MinPct != null && duration.within5MinPct >= QUICK_MIN_WITHIN_5_MIN_PCT;
      expect(isQuick(slug), slug).toBe(expected);
      expect(isQuickByDuration(slug), slug).toBe(expected);
    }
  });

  it("keeps out games whose plays often run long, and games it has no numbers for", () => {
    expect(isQuick("match")).toBe(false);
    expect(isQuick("auction")).toBe(false);
    expect(isQuick("football-treble")).toBe(false);
    expect(isQuick("brand-new-game")).toBe(false);
    expect(isQuick("daily-trueFalse")).toBe(true);
  });

  it("only lists games whose typical play is well under five minutes", () => {
    for (const [slug, duration] of Object.entries(GAME_DURATIONS)) {
      if (isQuick(slug)) expect(duration.medianSec, slug).toBeLessThanOrEqual(300);
    }
  });
});
