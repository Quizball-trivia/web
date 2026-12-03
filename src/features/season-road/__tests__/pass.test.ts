import { describe, expect, it } from "vitest";

import { PASS_ITEMS, PASS_VALUE_COINS, inPass, passHighlights, passLevel, unlockedBy } from "../pass";
import { PASS_COPY } from "../passCopy";
import { ROAD_ITEMS, rewardsAt, roadProgress } from "../road";
import { PASS_ITEM_IDS } from "../pass";

describe("Season Pass", () => {
  it("unlocks every Road skin, never honours or filler levels", () => {
    expect(PASS_ITEMS.map((r) => r.item.slot).every((s) => ["ball", "tifo", "card_animation", "celebration", "frame", "stadium"].includes(s))).toBe(true);
    expect(PASS_ITEMS).toHaveLength(ROAD_ITEMS.filter((r) => r.item.slot !== "title" && r.item.slot !== "badge").length);
    expect(inPass(rewardsAt(3)[0])).toBe(false);
    expect(inPass(rewardsAt(12)[0])).toBe(false);
    expect(passLevel(6)).toBe(false);
    expect(passLevel(25)).toBe(false);
    expect(passLevel(10)).toBe(true);
    expect(PASS_VALUE_COINS).toBe(109_000);
  });

  it("a tile is the player's by level, or by the pass for a skin above it", () => {
    expect(unlockedBy(5, 9, false)).toBe("level");
    expect(unlockedBy(10, 9, false)).toBeNull();
    expect(unlockedBy(10, 9, true)).toBe("pass");
    expect(unlockedBy(11, 9, true)).toBeNull();
    expect(unlockedBy(25, 9, true)).toBeNull();
  });

  it("with the pass the next-item line skips the skins (the free track goes on)", () => {
    expect(roadProgress(1500).nextItem?.level).toBe(10);
    expect(roadProgress(1500, PASS_ITEM_IDS).nextItem?.item.id).toBe("halfway-hero");
  });

  it("shows three different showpieces, rarest first", () => {
    const top = passHighlights(3);
    expect(top).toHaveLength(3);
    expect(new Set(top.map((r) => r.item.slot)).size).toBe(3);
    expect(top[0]!.item.rarity).toBe("iconic");
  });

  it("has every string in every language", () => {
    const keys = Object.keys(PASS_COPY.en).sort();
    for (const copy of Object.values(PASS_COPY)) {
      expect(Object.keys(copy).sort()).toEqual(keys);
      for (const v of Object.values(copy)) expect(v.length).toBeGreaterThan(0);
    }
  });
});
