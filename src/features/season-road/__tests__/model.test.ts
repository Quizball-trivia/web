import { describe, expect, it } from "vitest";

import { devRoadView, devXpForLevel } from "../devRoad";
import { entriesAt, passLevel, presentReward, progressToward, rewardsAt, roadProgress, toRoadModel, unlockedBy, xpFor, type RoadModel } from "../model";
import { PASS_COPY } from "../passCopy";
import { chapterCount, chapterLevels, gamesFor, tierState } from "../road";
import { serverRoad } from "./serverRoad.fixture";

const model = (over = {}) => toRoadModel(serverRoad(over)) as RoadModel;

describe("the server's Road as the web draws it", () => {
  it("keeps the server's levels, thresholds and order", () => {
    const road = model();
    expect(road.lastLevel).toBe(10);
    expect(xpFor(road, 1)).toBe(0);
    expect(xpFor(road, 4)).toBe(360);
    expect(xpFor(road, 99)).toBe(1620);
    expect(road.itemLevels).toEqual([2, 4, 5, 7, 8, 10]);
    expect(road.passItems.map((p) => p.entry.server.key)).toEqual(["road-ball", "nebula-scarf", "road-tifo-live", "comet-trail"]);
  });

  it("pairs a known key with its art and turns an unknown key into a plain tile under its slot", () => {
    const road = model();
    expect(rewardsAt(road, 2)[0]).toEqual({ kind: "item", item: { id: "road-ball", slot: "ball", rarity: "common" } });
    expect(rewardsAt(road, 4)[0]).toEqual({ kind: "unknown", key: "nebula-scarf", slot: "tifo" });
    expect(rewardsAt(road, 8)[0]).toMatchObject({ kind: "item", item: { id: "road-badge", grade: 2 } });
    expect(rewardsAt(road, 3)[0]).toEqual({ kind: "coins", amount: 40 });
    expect(rewardsAt(road, 6)[0]).toEqual({ kind: "helpline", id: "fifty" });
    // A known key sent in another slot is not drawn with the wrong art.
    expect(presentReward({ key: "road-ball", kind: "skin", slot: "frame", state: "locked", owed: false })).toEqual({ kind: "unknown", key: "road-ball", slot: "frame" });
    // A helpline paid as coins (no Quiz Match this season) shows the coins.
    expect(presentReward({ key: "helpline-fans", kind: "helpline", helpline: "fans", swapped: true, coins: 100, state: "earned", owed: false })).toEqual({ kind: "coins", amount: 100 });
  });

  it("has no Road when this season has none", () => {
    expect(toRoadModel(serverRoad({ roadSeason: null }))).toBeNull();
    expect(toRoadModel(serverRoad({ levels: [] }))).toBeNull();
  });

  it("reads tiles as reached by level or held through the pass (the server's state)", () => {
    const road = model();
    expect(unlockedBy(road, 5)).toBe("level");
    expect(unlockedBy(road, 7)).toBe("pass");
    expect(unlockedBy(road, 10)).toBeNull();
    expect(passLevel(road, 7)).toBe(true);
    expect(passLevel(road, 8)).toBe(false);
    expect(entriesAt(road, 5)[0]!.server.owed).toBe(true);
  });
});

describe("progress from the server's XP", () => {
  it("points at the next item, skipping one already held through the pass", () => {
    const road = model();
    const p = roadProgress(road);
    expect(p.level).toBe(5);
    expect(p.nextLevel).toEqual({ level: 6, xpLeft: 100, fraction: (600 - 520) / (700 - 520) });
    // L7 is held through the pass: the next item is the L8 badge.
    expect(p.nextItem).toMatchObject({ level: 8, xpLeft: 520 });
    expect(p.nextItem!.fraction).toBeCloseTo((600 - 520) / (1120 - 520));
    expect(tierState(8, p)).toBe("next");
    expect(tierState(9, p)).toBe("locked");
    expect(progressToward(road, 10, p)).toBeCloseTo((600 - 520) / (1620 - 520));
  });

  it("at another XP (the level-up beat) re-reads the level from the thresholds", () => {
    const road = model();
    expect(roadProgress(road, 359).level).toBe(3);
    expect(roadProgress(road, 360).level).toBe(4);
  });

  it("ends at the last level", () => {
    const road = model({ level: 10, xp: 2000 });
    const p = roadProgress(road);
    expect(p).toMatchObject({ complete: true, nextItem: null, nextLevel: null });
  });

  it("estimates games and pages the track in chapters of five", () => {
    expect(gamesFor(0, 85)).toBe(1);
    expect(gamesFor(340, 85)).toBe(4);
    expect(chapterCount(10)).toBe(2);
    expect(chapterCount(50)).toBe(10);
    expect(chapterLevels(2)).toEqual([6, 7, 8, 9, 10]);
  });
});

describe("the /dev fixture mirrors the Season 3 Road the backend serves", () => {
  it("matches the band totals and the 13 pass skins", () => {
    expect([6, 10, 30, 50].map(devXpForLevel)).toEqual([750, 1750, 13750, 34250]);
    const road = toRoadModel(devRoadView(1410))!;
    expect(road.level).toBe(8);
    expect(road.passItems).toHaveLength(13);
    expect(roadProgress(road).nextItem).toMatchObject({ level: 10, xpLeft: 340 });
  });
});

describe("Season Pass copy", () => {
  it("has every string in every language", () => {
    const keys = Object.keys(PASS_COPY.en).sort();
    for (const copy of Object.values(PASS_COPY)) expect(Object.keys(copy).sort()).toEqual(keys);
  });
});
