import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ fanClaimed: false, toxicClaimed: false, stars: undefined as string[] | undefined }));
vi.mock("@/features/star-packs/offers", async (orig) => {
  const real = await orig<typeof import("@/features/star-packs/offers")>();
  return { ...real, useStarDeals: () => ({ isPending: false, data: mocks.stars && real.dealsOf({ tier: "standard", club: null, country: null, offers: mocks.stars.map((id) => ({ slug: `s3_star_${id}`, claimed: false, claimRefunded: false, priceCents: 499, coinPrice: 25_000 })) } as never) }) };
});
vi.mock("@/stores/auth.store", () => { const state = { status: "authenticated", user: { id: "u1" } }; return { useAuthStore: Object.assign((pick: (s: typeof state) => unknown) => pick(state), { getState: () => state }) }; });
vi.mock("../LinePreview", () => ({ useBuyer: () => ({ skin: "skin_male_white" }) }));
const product = (slug: string, metadata: object, type = "chest") => ({ id: slug, slug, type, name: { en: slug }, description: {}, priceCents: 599, currency: "usd", metadata, displayAmount: 0 });
vi.mock('../useCurrentCatalogue', () => ({ useCurrentCatalogue: () => {} }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({ data: { coins: 10_000 } }), useStoreInventory: () => ({}), useStoreProducts: () => ({ data: { items: [
  product("s3_toxic_cards", { season: 3, chestId: "toxic_cards", coins: 0, contents: [{ slug: "zm_cel_clown", quantity: 1 }] }),
  { ...product("zm_cel_clown", { game: "zone_match", slot: "celebration", itemId: "clown", rarity: "legendary" }, "cosmetic"), currency: "coins" },
  product("s3_fan_kit", { season: 3, chestId: "fan_kit", coins: 10000, contents: [{ slug: "zm_cel_clown", quantity: 1 }] }),
] } }) }));
vi.mock("../CoinsSection", () => ({ readStandard: () => false }));
vi.mock("../realMoney", async (orig) => ({
  ...(await orig<typeof import("../realMoney")>()),
  useRealMoneyOffers: () => ({ data: { tier: "standard", offers: [
    { slug: "s3_fan_kit", claimed: mocks.fanClaimed, quote: { priceCents: 299 } }, { slug: "s3_toxic_cards", claimed: mocks.toxicClaimed, quote: { priceCents: 599 } },
  ] } }),
}));
vi.mock("../OfferCards", () => ({ PlayerArt: () => null, useLaunchNote: () => null, fullPrice: () => null, StruckPrice: () => null }));
vi.mock("@/features/store/toxic/ToxicReel", () => ({ ToxicReel: () => null }));

const { default: Offer, nextTurn } = await import("../ResultOfferCard");
const { noteToxicInterest } = await import("@/features/store/toxic/interest");

const card = () => document.querySelector("[data-result-offer]");
beforeEach(() => { window.sessionStorage.clear(); window.localStorage.clear(); Object.assign(mocks, { fanClaimed: false, toxicClaimed: false, stars: undefined }); });
afterEach(cleanup);

it("offers the Toxic Cards and the Fan Kit by turns after ordinary matches, each opening its buy window", () => {
  const { rerender } = render(<Offer />);
  expect(card()).toHaveAttribute("href", "/store?offer=s3_toxic_cards");
  expect(card()).toHaveTextContent("store.offer.toxic");
  // The same screen keeps the one it started with.
  rerender(<Offer className="mt-4" />);
  expect(card()).toHaveAttribute("href", "/store?offer=s3_toxic_cards");
  cleanup();
  render(<Offer />);
  expect(card()).toHaveAttribute("href", "/store?offer=s3_fan_kit");
  expect(card()).toHaveTextContent("store.offer.fan");
  expect(card()).toHaveTextContent("$2.99");
  cleanup();
  render(<Offer />);
  expect(card()).toHaveAttribute("href", "/store?offer=s3_toxic_cards");
});

it("offers the Toxic Cards to who tapped a locked one, was hit by one or saw the rival celebrate with one", () => {
  render(<Offer rivalToxic />);
  expect(card()).toHaveTextContent("store.offer.toxicRival");
  cleanup();
  noteToxicInterest("locked");
  render(<Offer />);
  expect(card()).toHaveAttribute("href", "/store?offer=s3_toxic_cards");
  expect(card()).toHaveTextContent("store.offer.toxicLocked");
  // The next match starts without it.
  cleanup();
  render(<Offer />);
  expect(card()).toHaveTextContent("store.offer.fan");
});

it("never offers what is bought, and nothing when both are", () => {
  mocks.fanClaimed = true;
  for (let match = 0; match < 2; match++) {
    render(<Offer />);
    expect(card()).toHaveAttribute("href", "/store?offer=s3_toxic_cards");
    cleanup();
  }
  mocks.toxicClaimed = true;
  render(<Offer />);
  expect(card()).toBeNull();
});

const star = () => document.querySelector("[data-star-strip]");

it("a star takes its turn: star, Toxic Cards, Fan Kit, and again", () => {
  mocks.stars = ["samba_magic"];
  const seen = Array.from({ length: 4 }, () => {
    render(<Offer />);
    const shown = star() ?? card();
    const href = shown?.getAttribute("href");
    cleanup();
    return href;
  });
  expect(seen).toEqual(["/store?offer=s3_star_samba_magic", "/store?offer=s3_toxic_cards", "/store?offer=s3_fan_kit", "/store?offer=s3_star_samba_magic"]);
});

it("the look the rival wore comes first, whoever's turn it is; both bundles bought, a star is always left", () => {
  mocks.stars = ["samba_magic", "curly_king"];
  for (let match = 0; match < 2; match++) {
    render(<Offer rivalLook={{ jersey: "jersey_star_curly_king_2" }} />);
    expect(star()).toHaveAttribute("data-star-strip", "curly_king");
    expect(star()).toHaveTextContent("starPacks.rivalLook");
    cleanup();
  }
  Object.assign(mocks, { fanClaimed: true, toxicClaimed: true });
  for (let match = 0; match < 2; match++) {
    render(<Offer />);
    expect(star()).not.toBeNull();
    cleanup();
  }
});

it("skips what is bought and never gets stuck on one", () => {
  const run = (left: string[]) => {
    let last: string | null = null;
    return Array.from({ length: 5 }, () => (last = nextTurn((turn) => left.includes(turn), null, last)));
  };
  expect(run(["star", "toxic_cards", "fan_kit"])).toEqual(["star", "toxic_cards", "fan_kit", "star", "toxic_cards"]);
  expect(run(["star", "toxic_cards"])).toEqual(["star", "toxic_cards", "star", "toxic_cards", "star"]);
  expect(run(["star", "fan_kit"])).toEqual(["star", "fan_kit", "star", "fan_kit", "star"]);
  expect(run(["star"])).toEqual(["star", "star", "star", "star", "star"]);
  expect(run([])).toEqual([null, null, null, null, null]);
  expect(nextTurn(() => true, "locked", "toxic_cards")).toBe("toxic_cards");
});

it("a toxic goal from a rival in a star's look: the Toxic Cards, or the look when those are already bought", () => {
  mocks.stars = ["samba_magic", "curly_king"];
  render(<Offer rivalToxic rivalLook={{ jersey: "jersey_star_curly_king_1" }} />);
  expect(card()).toHaveTextContent("store.offer.toxicRival");
  cleanup();
  mocks.toxicClaimed = true;
  render(<Offer rivalToxic rivalLook={{ jersey: "jersey_star_curly_king_1" }} />);
  expect(star()).toHaveAttribute("data-star-strip", "curly_king");
});

it("the outfit the player saves for is shown with how far their coins go", () => {
  mocks.stars = ["samba_magic", "curly_king"];
  window.localStorage.setItem("qb.starGoal.u1", "curly_king");
  render(<Offer />);
  expect(star()).toHaveAttribute("data-star-strip", "curly_king");
  expect(star()).toHaveTextContent("10,000 / 25,000");
  cleanup();
  window.localStorage.clear();
  window.localStorage.removeItem("quizball_result_offer");
  render(<Offer />);
  expect(star()).toHaveAttribute("data-star-strip", "samba_magic");
  expect(star()).not.toHaveTextContent("10,000 /");
  expect(star()).toHaveTextContent("25,000");
});
