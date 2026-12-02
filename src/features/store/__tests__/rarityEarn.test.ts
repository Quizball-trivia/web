import { describe, expect, it } from "vitest";

import en from "@/messages/en.json";
import { earnLine } from "../earn/EarnRow";
import { earnSlotOf, type EarnItem } from "../earn/api";
import { asItemRarity, rarityOfPrice } from "../rarity";

const t = (key: string, params: Record<string, string | number> = {}) => {
  const value = key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], en) as string;
  return value.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? ""));
};
const item = (over: Partial<EarnItem>): EarnItem => ({
  slug: "x", type: "cosmetic", slot: "ball", itemId: "x", name: { en: "X" }, rarity: "rare", acquire: "earn", buyVia: null, season: null,
  path: { source: "badge", badge: "all_rounder", grade: 1, target: 5 }, owned: false, progress: null, ownedShare: null, ...over,
});

describe("item rarity", () => {
  it("a sold item's tier is its price band", () => {
    expect(rarityOfPrice(600)).toBe("starter");
    expect(rarityOfPrice(1500)).toBe("common");
    expect(rarityOfPrice(3000)).toBe("rare");
    expect(rarityOfPrice(5000)).toBe("epic");
    expect(rarityOfPrice(10_000)).toBe("legendary");
    expect(rarityOfPrice(0)).toBeNull();
  });
  it("only known tiers pass (Free and unknown values get no dot)", () => {
    expect(asItemRarity("iconic")).toBe("iconic");
    expect(asItemRarity("free")).toBeNull();
    expect(asItemRarity(undefined)).toBeNull();
  });
});

describe("Earn row", () => {
  it("one short line per path", () => {
    expect(earnLine(item({}), t as never)).toBe("Finish 5 different games");
    expect(earnLine(item({ path: { source: "badge", badge: "on_fire", grade: 1, target: 7 } }), t as never)).toBe("A 7-day Matchday streak");
    expect(earnLine(item({ acquire: "both", buyVia: "season_set", path: { source: "road", level: 40, season: 3, target: 40 } }), t as never)).toBe("Season Set, or Road level 40");
    expect(earnLine(item({ path: { source: "badge", badge: "unknown_badge", grade: 1, target: 1 } }), t as never)).toBe("Earned by playing");
  });
  it("kit pieces share the Kit row; other slots keep theirs", () => {
    expect(earnSlotOf({ slot: "socks" })).toBe("kit");
    expect(earnSlotOf({ slot: "boots" })).toBe("kit");
    expect(earnSlotOf({ slot: "card_animation" })).toBe("card_animation");
    expect(earnSlotOf({ slot: "stadium" })).toBe("stadium");
  });
});
