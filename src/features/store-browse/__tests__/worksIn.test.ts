import { describe, expect, it } from "vitest";
import { SLOTS } from "../catalog";
import { worksLines } from "../worksIn";

describe("Works in: only where the item shows today", () => {
  it("match flair and helplines are used by Quiz Match only", () => {
    for (const slot of ["balls", "entrances", "celebrations", "helplines"] as const) {
      expect(worksLines(slot).map((line) => line.game)).toEqual(["zone_match"]);
    }
  });

  it("card animations show on the profile only", () => {
    expect(worksLines("cardAnimations").map((line) => line.game)).toEqual(["Profile"]);
  });

  it("names no game that does not read the loadout yet", () => {
    const games = SLOTS.flatMap((slot) => worksLines(slot).map((line) => line.game));
    for (const absent of ["darts501", "football_race", "draft", "Football Chess", "Stat Sniper", "VS · lobby", "tenable", "auction", "football_grid", "Search · lobby", "Every online game"]) {
      expect(games).not.toContain(absent);
    }
  });
});
