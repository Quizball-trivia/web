import { describe, expect, it } from "vitest";

import type { StoreProductDTO } from "@/lib/queries/store.queries";
import { bundleReceipt, checkoutSessionFromParams, chestsFrom, coinPacksFrom, linesWithPick, ownedConversions, quoteFor, type RealMoneyOffer } from "../realMoney";

const product = (slug: string, type: string, priceCents: number, metadata: unknown, name = slug): StoreProductDTO => ({
  id: `${slug}-id`,
  slug,
  type: type as StoreProductDTO["type"],
  name: { en: name },
  description: {},
  priceCents,
  currency: type === "chest" || type === "coin_pack" ? "usd" : "coins",
  metadata,
  displayAmount: 0,
});

// Invented-universe items: the views only read slugs, slots and rarities.
const CATALOGUE = [
  product("coin_pack_100", "coin_pack", 99, { coins: 100 }),
  product("s3_coins_38000", "coin_pack", 1999, { season: 3, coins: 38000, reducedPriceCents: 1199 }),
  product("s3_coins_8500", "coin_pack", 499, { season: 3, coins: 8500, reducedPriceCents: 299 }),
  product("s3_coins_18000", "coin_pack", 999, { season: 3, coins: 18000, reducedPriceCents: 599 }),
  product("zm_ball_moonrock", "cosmetic", 3000, { game: "zone_match", slot: "ball", itemId: "moonrock", rarity: "rare" }),
  product("zm_ball_comet", "cosmetic", 3000, { game: "zone_match", slot: "ball", itemId: "comet", rarity: "rare" }),
  product("zm_cel_orbit", "cosmetic", 5000, { game: "zone_match", slot: "celebration", itemId: "orbit", rarity: "epic" }),
  product("profile_frame_kickabout", "cosmetic", 600, { game: "profile", slot: "frame", itemId: "frame_kickabout", rarity: "starter" }),
  product("s3_starter_kit", "chest", 199, {
    season: 3, chestId: "starter_kit", coins: 5000, reducedPriceCents: 99, limit: "account",
    contents: [{ slug: "profile_frame_kickabout", quantity: 1 }], choice: { options: ["zm_ball_moonrock", "zm_ball_comet"] },
  }),
  product("s3_season_set", "chest", 799, {
    season: 3, chestId: "season_set", coins: 3000, reducedPriceCents: 449, limit: "season",
    contents: [{ slug: "zm_ball_comet", quantity: 1 }, { slug: "zm_cel_orbit", quantity: 1 }],
  }),
  product("s3_broken", "chest", 999, { season: 3, chestId: "season_set", coins: 1, contents: [{ slug: "zm_missing", quantity: 1 }] }),
  product("s3_unknown_kind", "chest", 999, { season: 3, chestId: "legend", coins: 1, contents: [] }),
];

describe("real-money store views", () => {
  it("lists only Season 3 coin packs, cheapest first, with the tags and no bonus", () => {
    expect(coinPacksFrom(CATALOGUE).map((p) => [p.slug, p.coins, p.tag])).toEqual([
      ["s3_coins_8500", 8500, null],
      ["s3_coins_18000", 18000, "popular"],
      ["s3_coins_38000", 38000, "bestValue"],
    ]);
  });

  it("draws every bundle line and option from the catalogue and drops a bundle with a missing item or unknown kind", () => {
    const chests = chestsFrom(CATALOGUE);
    expect(chests.map((c) => [c.slug, c.tier])).toEqual([["s3_starter_kit", "starter_kit"], ["s3_season_set", "season_set"]]);
    expect(chests[0].lines).toEqual([
      { kind: "coins", coins: 5000 },
      { kind: "frame", slug: "profile_frame_kickabout", itemId: "frame_kickabout", rarity: "starter" },
    ]);
    expect(chests[0].options.map((o) => o.slug)).toEqual(["zm_ball_moonrock", "zm_ball_comet"]);
    expect(chests[1].options).toEqual([]);
    expect(chests[1].lines).toContainEqual({ kind: "cosmetic", slug: "zm_cel_orbit", slot: "celebration", itemId: "orbit", rarity: "epic" });
  });

  it("leaves out an option that is off sale, and the bundle only when none is left", () => {
    const without = CATALOGUE.filter((p) => p.slug !== "zm_ball_moonrock");
    expect(chestsFrom(without)[0].options.map((o) => o.slug)).toEqual(["zm_ball_comet"]);
    expect(chestsFrom(without.filter((p) => p.slug !== "zm_ball_comet")).map((c) => c.slug)).toEqual([]);
  });

  describe("a bundle drawn from its offer's own lines (an item sold only inside it is never listed alone)", () => {
    // The Season Set's lead ball is sold only inside the Set: the catalogue doesn't list it.
    const SET_ONLY = CATALOGUE.map((p) =>
      p.slug === "s3_season_set" ? { ...p, metadata: { ...(p.metadata as object), contents: [{ slug: "zm_ball_setonly", quantity: 1 }, { slug: "zm_cel_orbit", quantity: 1 }] } } : p);
    const line = (slug: string, line: "fixed" | "option", slot: string, itemId: string, rarity: string, name = itemId) =>
      ({ slug, line, type: "cosmetic", name: { en: name, es: `${name} (es)` }, game: "zone_match", slot, itemId, rarity });
    const offer = (slug: string, contents: unknown, choices: string[] | null = null) =>
      ({ slug, quote: {}, quoteHash: "h", choices: choices && choices.map((c) => ({ slug: c, quote: {}, quoteHash: `h-${c}` })), contents }) as unknown as RealMoneyOffer;

    it("keeps the Season Set when its ball isn't in the catalogue", () => {
      expect(chestsFrom(SET_ONLY).map((c) => c.slug)).toEqual(["s3_starter_kit"]);
      const offers = new Map([["s3_season_set", offer("s3_season_set", [
        line("zm_ball_setonly", "fixed", "ball", "setonly", "legendary", "Set Ball"),
        line("zm_cel_orbit", "fixed", "celebration", "orbit", "epic"),
      ])]]);
      const set = chestsFrom(SET_ONLY, offers).find((c) => c.slug === "s3_season_set")!;
      expect(set.lines).toEqual([
        { kind: "coins", coins: 3000 },
        { kind: "cosmetic", slug: "zm_ball_setonly", slot: "ball", itemId: "setonly", rarity: "legendary", name: { en: "Set Ball", es: "Set Ball (es)" } },
        { kind: "cosmetic", slug: "zm_cel_orbit", slot: "celebration", itemId: "orbit", rarity: "epic", name: { en: "orbit", es: "orbit (es)" } },
      ]);
    });

    it("draws an unrated unlisted line (as Common), and ignores an offer that lists no lines", () => {
      const offers = new Map([["s3_season_set", offer("s3_season_set", [
        { ...line("zm_ball_setonly", "fixed", "ball", "setonly", "legendary"), rarity: null },
        line("zm_cel_orbit", "fixed", "celebration", "orbit", "epic"),
      ])]]);
      expect(chestsFrom(SET_ONLY, offers).find((c) => c.slug === "s3_season_set")!.lines[1]).toMatchObject({ itemId: "setonly", rarity: "common" });
      const empty = new Map([["s3_season_set", offer("s3_season_set", [])]]);
      expect(chestsFrom(CATALOGUE, empty)[1].lines).toHaveLength(3);
    });

    it("an older offer without lines still offers only the quoted options", () => {
      const old = new Map([["s3_starter_kit", offer("s3_starter_kit", undefined, ["zm_ball_comet"])]]);
      expect(chestsFrom(CATALOGUE, old)[0].options.map((o) => o.slug)).toEqual(["zm_ball_comet"]);
    });

    it("offers only the options the offer quotes", () => {
      const offers = new Map([["s3_starter_kit", offer("s3_starter_kit", [
        line("profile_frame_kickabout", "fixed", "frame", "frame_kickabout", "starter"),
        line("zm_ball_moonrock", "option", "ball", "moonrock", "rare"),
        line("zm_ball_comet", "option", "ball", "comet", "rare"),
      ], ["zm_ball_comet"])]]);
      const kit = chestsFrom(CATALOGUE, offers)[0];
      expect(kit.options.map((o) => o.slug)).toEqual(["zm_ball_comet"]);
    });

    it("falls back to the catalogue when the offer has no lines (an older server), or for a line it can't describe", () => {
      const old = new Map([["s3_season_set", offer("s3_season_set", undefined)]]);
      expect(chestsFrom(CATALOGUE, old).map((c) => c.slug)).toEqual(["s3_starter_kit", "s3_season_set"]);
      expect(chestsFrom(SET_ONLY, old).map((c) => c.slug)).toEqual(["s3_starter_kit"]);
      const partial = new Map([["s3_season_set", offer("s3_season_set", [
        { slug: "zm_ball_comet", line: "fixed", type: "cosmetic", name: {}, game: null, slot: null, itemId: null, rarity: null },
        line("zm_cel_orbit", "fixed", "celebration", "orbit", "epic"),
      ])]]);
      expect(chestsFrom(CATALOGUE, partial)[1].lines[1]).toMatchObject({ slug: "zm_ball_comet", itemId: "comet" });
    });
  });

  it("puts the picked option right after the coins", () => {
    const [kit] = chestsFrom(CATALOGUE);
    expect(linesWithPick(kit, "zm_ball_comet").map((l) => ("slug" in l ? l.slug : l.kind))).toEqual(["coins", "zm_ball_comet", "profile_frame_kickabout"]);
    expect(linesWithPick(kit, "zm_other")).toBe(kit.lines);
  });

  it("finds the quote of a pick, and the offer's own quote when there is no pick", () => {
    const quote = (choice: string | null) => ({ choice }) as RealMoneyOffer["quote"];
    const withPick = { quote: quote("a"), quoteHash: "h-a", choices: [{ slug: "a", quote: quote("a"), quoteHash: "h-a" }, { slug: "b", quote: quote("b"), quoteHash: "h-b" }] } as RealMoneyOffer;
    expect(quoteFor(withPick, "b")?.quoteHash).toBe("h-b");
    expect(quoteFor(withPick, null)).toBeNull();
    expect(quoteFor({ quote: quote(null), quoteHash: "h", choices: null } as RealMoneyOffer, null)?.quoteHash).toBe("h");
  });

  it("reads the Checkout session only from a success return", () => {
    expect(checkoutSessionFromParams(new URLSearchParams("purchase=success&session=cs_test_a1B2"))).toBe("cs_test_a1B2");
    expect(checkoutSessionFromParams(new URLSearchParams("purchase=cancelled&session=cs_test_a1B2"))).toBeNull();
    expect(checkoutSessionFromParams(new URLSearchParams("purchase=success&session={CHECKOUT_SESSION_ID}"))).toBeNull();
    expect(checkoutSessionFromParams(new URLSearchParams("purchase=success&session=cs_../x"))).toBeNull();
  });

  describe("a jersey in a bundle (an avatar part, not a game cosmetic)", () => {
    const JERSEY = product("avatar_jersey_gold_champion", "avatar", 10000, { avatarPartId: "jersey_gold_champion", slot: "jersey", assetUrl: "/assets/store/collection/jersey_gold_champion.webp", rarity: "legendary" }, "Gold Champion");
    const WITH_JERSEY = [...CATALOGUE, JERSEY].map((p) =>
      p.slug === "s3_season_set" ? { ...p, metadata: { ...(p.metadata as object), contents: [...(p.metadata as { contents: unknown[] }).contents, { slug: JERSEY.slug, quantity: 1 }] } } : p);

    it("draws from the catalogue: its part id, its own picture, its catalogue name", () => {
      const set = chestsFrom(WITH_JERSEY).find((c) => c.slug === "s3_season_set")!;
      expect(set.lines.at(-1)).toEqual({
        kind: "jersey", slug: "avatar_jersey_gold_champion", itemId: "jersey_gold_champion", rarity: "legendary",
        asset: "/assets/store/collection/jersey_gold_champion.webp", name: expect.objectContaining({ en: "Gold Champion" }),
      });
    });

    it("draws from the offer: the part id comes as itemId, the picture from the catalogue, else by the part id", () => {
      const offered = (assetInCatalogue: boolean) => {
        const list = assetInCatalogue ? WITH_JERSEY : WITH_JERSEY.filter((p) => p.slug !== JERSEY.slug);
        const contents = [
          ...(list.find((p) => p.slug === "s3_season_set")!.metadata as { contents: Array<{ slug: string }> }).contents
            .filter((c) => c.slug !== JERSEY.slug)
            .map((c) => { const child = list.find((p) => p.slug === c.slug)!; const meta = child.metadata as Record<string, string>; return { slug: c.slug, line: "fixed", type: child.type, name: { en: c.slug }, game: meta.game, slot: meta.slot, itemId: meta.itemId, rarity: meta.rarity }; }),
          { slug: JERSEY.slug, line: "fixed", type: "avatar", name: { en: "Gold Champion", ka: "ოქროს ჩემპიონი" }, game: null, slot: "jersey", itemId: "jersey_gold_champion", rarity: "legendary" },
        ];
        const offers = new Map([["s3_season_set", { slug: "s3_season_set", quote: {}, quoteHash: "h", choices: null, contents } as unknown as RealMoneyOffer]]);
        return chestsFrom(list, offers).find((c) => c.slug === "s3_season_set")!.lines.at(-1);
      };
      expect(offered(true)).toMatchObject({ kind: "jersey", itemId: "jersey_gold_champion", asset: "/assets/store/collection/jersey_gold_champion.webp", name: { en: "Gold Champion", ka: "ოქროს ჩემპიონი" } });
      expect(offered(false)).toMatchObject({ kind: "jersey", asset: "/assets/store/collection/jersey_gold_champion.webp" });
    });

    it("any other avatar part is not a bundle line: the bundle is not drawn rather than drawn wrong", () => {
      const boots = WITH_JERSEY.map((p) => (p.slug === JERSEY.slug ? { ...p, metadata: { ...(p.metadata as object), slot: "boots" } } : p));
      expect(chestsFrom(boots).map((c) => c.slug)).toEqual(["s3_starter_kit"]);
    });
  });

  it("maps the quote's owned items to their coins", () => {
    expect(ownedConversions(undefined).size).toBe(0);
    const quote = { converted: [{ slug: "zm_ball_moonrock", productId: "x", coins: 2250 }] } as Parameters<typeof ownedConversions>[0];
    expect([...ownedConversions(quote)]).toEqual([["zm_ball_moonrock", 2250]]);
  });
});

describe("the receipt of a paid bundle", () => {
  const paid = { productType: "chest", productSlug: "s3_starter_kit", quote: { choice: "zm_ball_comet" } } as unknown as Parameters<typeof bundleReceipt>[0];
  const gave = (items: string[], converted: { slug: string; coins: number }[] = []) => ({ coins: 5000, items: items.map((slug) => ({ slug })), converted }) as unknown as Parameters<typeof bundleReceipt>[1];
  const slugs = (receipt: ReturnType<typeof bundleReceipt>) => receipt?.entries.map(({ line, convertedTo }) => ["slug" in line ? line.slug : line.coins, convertedTo]);

  it("lists what was granted, owned items with their coins", () => {
    expect(slugs(bundleReceipt(paid, gave(["zm_ball_comet"], [{ slug: "profile_frame_kickabout", coins: 150 }]), chestsFrom(CATALOGUE), CATALOGUE)))
      .toEqual([[5000, undefined], ["zm_ball_comet", undefined], ["profile_frame_kickabout", 150]]);
  });

  it("still lists every item when neither the catalogue nor the offers came, or the bundle changed since", () => {
    const all = ["zm_ball_comet", "zm_cel_orbit", "card_anim_moon_walk", "profile_frame_lunar", "avatar_jersey_lunar_rovers"];
    const receipt = bundleReceipt(paid, gave(all), [], []);
    expect(receipt?.tier).toBe("starter_kit");
    expect(slugs(receipt)?.map(([slug]) => slug)).toEqual([5000, ...all]);
    expect(receipt?.entries.at(-1)?.line).toMatchObject({ kind: "jersey", itemId: "jersey_lunar_rovers", name: { en: "Lunar Rovers" }, unrated: true });
    expect(receipt?.entries[3]?.line).toMatchObject({ kind: "cardAnimation", itemId: "moon-walk" });
    expect(slugs(bundleReceipt(paid, gave(["zm_ball_comet", "zm_cel_orbit"]), chestsFrom(CATALOGUE), CATALOGUE))?.map(([slug]) => slug)).toEqual([5000, "zm_ball_comet", "zm_cel_orbit"]);
  });

  it("a coin pack has none", () => {
    expect(bundleReceipt({ ...paid, productType: "coin_pack" }, gave([]), [], [])).toBeNull();
  });
});
