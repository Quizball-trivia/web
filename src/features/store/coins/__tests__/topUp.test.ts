import { describe, expect, it } from "vitest";
import { topUpFor } from "../topUp";
import type { RealMoneyOffer } from "../realMoney";

const offer = (slug: string, priceCents: number, totalCoins: number, more: { claimed?: boolean; kind?: string } = {}) =>
  ({ slug, claimed: more.claimed ?? false, quote: { priceCents, totalCoins, kind: more.kind ?? "coin_pack", items: [] } }) as unknown as RealMoneyOffer;

const KIT = offer("kit", 299, 10_000, { kind: "chest" });
const S = offer("s", 499, 10_000);
const M = offer("m", 999, 22_000);

describe("topUpFor", () => {
  it("offers the cheapest one that covers the gap", () => {
    expect(topUpFor(5_500, [M, S, KIT])?.slug).toBe("kit");
    expect(topUpFor(10_000, [M, S, KIT])?.slug).toBe("kit");
    expect(topUpFor(10_001, [M, S, KIT])?.slug).toBe("m");
  });
  it("skips a bundle already bought", () => {
    expect(topUpFor(5_500, [offer("kit", 299, 10_000, { claimed: true }), S, M])?.slug).toBe("s");
  });
  it("offers nothing when no offer covers the gap", () => {
    expect(topUpFor(22_001, [KIT, M, S])).toBeNull();
  });
  it("never offers something without coins or that the Store page can't open", () => {
    expect(topUpFor(100, [offer("cards", 99, 0, { kind: "chest" }), offer("pass", 99, 500, { kind: "season_pass" })])).toBeNull();
  });
});
