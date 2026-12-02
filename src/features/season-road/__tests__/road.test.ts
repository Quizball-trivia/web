import { describe, expect, it } from "vitest";

import {
  ITEM_LEVEL_LIST,
  ROAD_ITEM_IDS,
  ROAD_ITEMS,
  badgeGradeAt,
  chapterLevels,
  chapterOf,
  gamesFor,
  levelForXp,
  openingChapter,
  progressToward,
  rewardsAt,
  roadProgress,
  tierState,
  xpForLevel,
} from "../road";

describe("XP curve (PROGRESSION §3.4)", () => {
  it("matches the band totals", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(150);
    expect(xpForLevel(6)).toBe(750);
    expect(xpForLevel(10)).toBe(1750);
    expect(xpForLevel(30)).toBe(13750);
    expect(xpForLevel(50)).toBe(34250);
    expect(xpForLevel(51)).toBe(34250);
  });

  it("round-trips level ↔ XP on and between the thresholds", () => {
    for (let level = 1; level <= 50; level++) {
      expect(levelForXp(xpForLevel(level))).toBe(level);
      if (level > 1) expect(levelForXp(xpForLevel(level) - 1)).toBe(level - 1);
    }
    expect(levelForXp(-20)).toBe(1);
    expect(levelForXp(10_000_000)).toBe(50);
  });
});

describe("rewards (PROGRESSION §3.5)", () => {
  it("has 13 item levels and pays 50 coins on the 32 filler levels", () => {
    expect(ITEM_LEVEL_LIST).toEqual([2, 4, 6, 8, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
    const filler = Array.from({ length: 47 }, (_, i) => i + 3).filter((l) => rewardsAt(l)[0]?.kind === "coins");
    expect(filler).toHaveLength(32);
    expect(rewardsAt(3)).toEqual([{ kind: "coins", amount: 50 }]);
  });

  it("puts helplines on 12, 22, 32, 42 and ends at level 50 (no Extra time)", () => {
    expect([12, 22, 32, 42].map((l) => rewardsAt(l)[0]?.kind)).toEqual(["helpline", "helpline", "helpline", "helpline"]);
    expect(rewardsAt(51)).toEqual([]);
    expect(rewardsAt(1)).toEqual([]);
  });

  it("lists every Road item once", () => {
    expect(ROAD_ITEMS.map((r) => r.item.id).sort()).toEqual([...ROAD_ITEM_IDS].sort());
  });

  it("never gives the same thing twice on levels 1–50 (owner 12-01), coins aside", () => {
    const seen = new Set<string>();
    for (let level = 1; level <= 50; level++) {
      for (const r of rewardsAt(level)) {
        if (r.kind === "coins") continue;
        const key = r.kind === "item" ? r.item.id : `helpline:${r.id}`;
        expect(seen.has(key), `${key} again at L${level}`).toBe(false);
        seen.add(key);
      }
    }
    expect([12, 22, 32, 42].map((l) => rewardsAt(l)[0])).toEqual(["fifty", "fans", "freeze", "second"].map((id) => ({ kind: "helpline", id })));
  });

  it("grades the one badge up with the Road level", () => {
    expect([6, 24, 25, 44, 45, 60].map(badgeGradeAt)).toEqual(["bronze", "bronze", "silver", "silver", "gold", "gold"]);
  });
});

describe("progress to the next item", () => {
  it("starts at level 1 with the Road ball next", () => {
    const p = roadProgress(0);
    expect(p.level).toBe(1);
    expect(p.nextItem).toMatchObject({ level: 2, xpLeft: 150, fraction: 0 });
    expect(p.nextItem?.item.id).toBe("road-ball");
  });

  it("skips coin-only and helpline levels (the owner's example: 340 XP to the L10 celebration)", () => {
    const p = roadProgress(1410);
    expect(p.level).toBe(8);
    expect(p.nextItem?.level).toBe(10);
    expect(p.nextItem?.item.id).toBe("road-celebration");
    expect(p.nextItem?.xpLeft).toBe(340);
    // From L8 (1,250) to L10 (1,750).
    expect(p.nextItem?.fraction).toBeCloseTo(160 / 500);
    // The next level is only L9 (coins), which the line does not lead with.
    expect(p.nextLevel).toMatchObject({ level: 9, xpLeft: 90 });

    const after10 = roadProgress(xpForLevel(11));
    expect(after10.nextItem?.level).toBe(15);
    const before = roadProgress(xpForLevel(12) + 10);
    expect(before.nextItem?.level).toBe(15);
  });

  it("just before an item (L9)", () => {
    const p = roadProgress(xpForLevel(10) - 40);
    expect(p.level).toBe(9);
    expect(p.nextItem).toMatchObject({ level: 10, xpLeft: 40 });
  });

  it("skips items owned another way but keeps the level's other item", () => {
    const at35 = roadProgress(xpForLevel(36), new Set(["road-frame"]));
    expect(at35.nextItem?.level).toBe(40);
    expect(at35.nextItem?.item.id).toBe("season3-road");
    const both = roadProgress(xpForLevel(36), new Set(["road-frame", "season3-road"]));
    expect(both.nextItem?.level).toBe(45);
  });

  it("ends at L50: no next item, no next level, complete", () => {
    const at50 = roadProgress(xpForLevel(50) + 5000);
    expect(at50.level).toBe(50);
    expect(at50.complete).toBe(true);
    expect(at50.nextItem).toBeNull();
    expect(at50.nextLevel).toBeNull();
    expect(roadProgress(xpForLevel(49)).complete).toBe(false);
  });

  it("has no next item when every remaining item is already owned", () => {
    const remaining = new Set(ROAD_ITEMS.filter((r) => r.level > 45).map((r) => r.item.id));
    expect(roadProgress(xpForLevel(46), remaining).nextItem).toBeNull();
  });

  it("measures a locked level from the last item reached, like the next-item line", () => {
    const p = roadProgress(1410);
    expect(progressToward(10, p)).toBeCloseTo(p.nextItem!.fraction);
    expect(progressToward(15, p)).toBeCloseTo((1410 - 1250) / (xpForLevel(15) - 1250));
    expect(progressToward(2, roadProgress(0))).toBe(0);
  });

  it("marks tiers owned / next / locked", () => {
    const p = roadProgress(1410);
    expect(tierState(8, p)).toBe("owned");
    expect(tierState(9, p)).toBe("locked");
    expect(tierState(10, p)).toBe("next");
    const end = roadProgress(xpForLevel(50));
    expect(tierState(50, end)).toBe("owned");
  });

  it("estimates games, never below one", () => {
    expect(gamesFor(340, 85)).toBe(4);
    expect(gamesFor(10, 85)).toBe(1);
    expect(gamesFor(0, 85)).toBe(1);
  });
});

describe("chapters", () => {
  it("groups five levels and opens on the next item's chapter", () => {
    expect(chapterLevels(2)).toEqual([6, 7, 8, 9, 10]);
    expect(chapterOf(10)).toBe(2);
    expect(chapterOf(11)).toBe(3);
    expect(openingChapter(roadProgress(1410))).toBe(2);
    expect(openingChapter(roadProgress(xpForLevel(31)))).toBe(7);
    expect(openingChapter(roadProgress(xpForLevel(50)))).toBe(10);
  });
});

describe("L40 ball (lead 12-01: the Road's own ball, not the Season Set's)", () => {
  it("is the Road's earned Legendary ball, never the sold Season 3 Ball", () => {
    const balls = rewardsAt(40).flatMap((r) => (r.kind === "item" && r.item.slot === "ball" ? [r.item] : []));
    expect(balls).toEqual([{ id: "season3-road", slot: "ball", rarity: "legendary" }]);
    expect((ROAD_ITEM_IDS as readonly string[]).includes("season3-ball")).toBe(false);
  });
});
