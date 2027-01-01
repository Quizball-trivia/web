import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ fanClaimed: false, toxicClaimed: false, stars: undefined as string[] | undefined, club: null as string | null, starsClaimed: [] as string[], noBundles: false }));
vi.mock("@/features/star-packs/offers", async (orig) => {
  const real = await orig<typeof import("@/features/star-packs/offers")>();
  return { ...real, useStarDeals: () => ({ isPending: false, data: mocks.stars && real.dealsOf({ tier: "standard", club: mocks.club, country: null, offers: mocks.stars.map((id) => ({ slug: `s3_star_${id}`, claimed: mocks.starsClaimed.includes(id), claimRefunded: false, priceCents: 499, coinPrice: 25_000 })) } as never) }) };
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
  useRealMoneyOffers: () => mocks.noBundles ? { data: undefined, isError: true } : ({ data: { tier: "standard", offers: [
    { slug: "s3_fan_kit", claimed: mocks.fanClaimed, quote: { priceCents: 299 } }, { slug: "s3_toxic_cards", claimed: mocks.toxicClaimed, quote: { priceCents: 599 } },
  ] } }),
}));
vi.mock("../OfferCards", () => ({ PlayerArt: () => null, useLaunchNote: () => null, fullPrice: () => null, StruckPrice: () => null }));
vi.mock("@/features/store/toxic/ToxicReel", () => ({ ToxicReel: () => null }));

const { default: Offer, nextTurn } = await import("../ResultOfferCard");
const { mayOffer, noteLooked, noteOffered } = await import("@/features/star-packs/pace");
const { noteToxicInterest } = await import("@/features/store/toxic/interest");

const card = () => document.querySelector("[data-result-offer]");
beforeEach(() => { window.sessionStorage.clear(); window.localStorage.clear(); Object.assign(mocks, { fanClaimed: false, toxicClaimed: false, stars: undefined, club: null, starsClaimed: [], noBundles: false }); });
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

/** The offers of this many matches in a row, on one day. */
const matches = (count: number) => Array.from({ length: count }, () => {
  const { unmount } = render(<Offer />);
  const href = (star() ?? card())?.getAttribute("href")?.replace("/store?offer=s3_", "") ?? null;
  unmount();
  return href;
});

it("a star of the player's club takes its turn after the Toxic Cards and the Fan Kit, once a day", () => {
  Object.assign(mocks, { stars: ["curly_king"], club: "liverpool" });
  expect(matches(6)).toEqual(["toxic_cards", "fan_kit", "star_curly_king", "toxic_cards", "fan_kit", "toxic_cards"]);
  Object.assign(mocks, { fanClaimed: true, toxicClaimed: true });
  expect(matches(1)).toEqual([null]);
});

it("no star for who has no reason to want one; the one they looked at, once they did", () => {
  mocks.stars = ["samba_magic", "curly_king"];
  expect(matches(4)).toEqual(["toxic_cards", "fan_kit", "toxic_cards", "fan_kit"]);
  noteLooked("u1", "curly_king");
  expect(matches(3)).toEqual(["star_curly_king", "toxic_cards", "fan_kit"]);
});

it("five days without a look inside: two weeks of rest, but not for the one they save for", () => {
  const DAY = 24 * 60 * 60 * 1000;
  const start = new Date(2027, 0, 1, 12).getTime();
  for (let day = 0; day < 5; day++) {
    expect(mayOffer("u1", false, start + day * DAY)).toBe(true);
    noteOffered("u1", start + day * DAY);
    noteOffered("u1", start + day * DAY + 1000);
    expect(mayOffer("u1", true, start + day * DAY + 2000)).toBe(false);
  }
  expect(mayOffer("u1", false, start + 6 * DAY)).toBe(false);
  expect(mayOffer("u1", true, start + 6 * DAY)).toBe(true);
  expect(mayOffer("u1", false, start + 19 * DAY)).toBe(true);
  noteLooked("u1", "curly_king");
  expect(mayOffer("u1", false, start + 6 * DAY)).toBe(true);
  expect(mayOffer(null, true)).toBe(false);
});

it("the look the rival wore comes first, whoever's turn it is", () => {
  mocks.stars = ["samba_magic", "curly_king"];
  for (let match = 0; match < 2; match++) {
    render(<Offer rivalLook={{ jersey: "jersey_star_curly_king_2" }} />);
    expect(star()).toHaveAttribute("data-star-strip", "curly_king");
    expect(star()).toHaveTextContent("starPacks.rivalLook");
    cleanup();
    // Out of turn: the Toxic Cards and the Fan Kit still follow each other.
    expect(matches(1)).toEqual([match === 0 ? "toxic_cards" : "fan_kit"]);
  }
});

it("a saved outfit that is already theirs doesn't cut the rest short; without storage it is still once a day", () => {
  Object.assign(mocks, { stars: ["samba_magic", "curly_king"], club: "fc-barcelona", fanClaimed: true, toxicClaimed: true, starsClaimed: ["curly_king"] });
  window.localStorage.setItem("qb.starGoal.u1", "curly_king");
  window.localStorage.setItem("qb.starPace.u1", JSON.stringify({ restUntil: Date.now() + 1e9 }));
  expect(matches(1)).toEqual([null]);
  window.localStorage.clear();
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => { throw new Error("blocked"); }, removeItem: () => {}, clear: () => {} });
  expect(matches(3)).toEqual(["star_samba_magic", null, null]);
  vi.unstubAllGlobals();
  // Written again: what was only remembered for the visit is gone.
  noteLooked("u1", "samba_magic");
});

it("skips what is bought and never gets stuck on one", () => {
  const run = (left: string[]) => {
    let last: string | null = null;
    return Array.from({ length: 5 }, () => (last = nextTurn((turn) => left.includes(turn), null, last)));
  };
  expect(run(["star", "toxic_cards", "fan_kit"])).toEqual(["toxic_cards", "fan_kit", "star", "toxic_cards", "fan_kit"]);
  expect(run(["star", "toxic_cards"])).toEqual(["toxic_cards", "star", "toxic_cards", "star", "toxic_cards"]);
  expect(run(["star", "fan_kit"])).toEqual(["fan_kit", "star", "fan_kit", "star", "fan_kit"]);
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

it("the outfit the player saves for is shown with how far their coins go; another only with its price", () => {
  Object.assign(mocks, { stars: ["samba_magic", "curly_king"], club: "fc-barcelona", fanClaimed: true, toxicClaimed: true });
  window.localStorage.setItem("qb.starGoal.u1", "curly_king");
  render(<Offer />);
  expect(star()).toHaveAttribute("data-star-strip", "curly_king");
  expect(star()).toHaveTextContent("10,000 / 25,000");
  cleanup();
  window.localStorage.clear();
  render(<Offer />);
  expect(star()).toHaveAttribute("data-star-strip", "samba_magic");
  expect(star()).not.toHaveTextContent("10,000 /");
  expect(star()).toHaveTextContent("25,000");
});

it("takes turns where storage is blocked too", () => {
  const blocked = () => { throw new Error("blocked"); };
  const spies = [vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked), vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked)];
  const seen = Array.from({ length: 4 }, () => { render(<Offer />); const slug = card()?.getAttribute("data-result-offer"); cleanup(); return slug; });
  spies.forEach((spy) => spy.mockRestore());
  expect(seen).toEqual(["s3_toxic_cards", "s3_fan_kit", "s3_toxic_cards", "s3_fan_kit"]);
  render(<Offer />);
});

it("a star below the fold was not turned down: the day counts once it has been on screen", () => {
  let show: (share: number) => void = () => undefined;
  vi.stubGlobal("IntersectionObserver", class { constructor(tell: (entries: { isIntersecting: boolean; intersectionRatio: number }[]) => void) { show = (share) => tell([{ isIntersecting: share > 0, intersectionRatio: share }]); } observe() {} disconnect() {} });
  Object.assign(mocks, { stars: ["curly_king"], club: "liverpool", fanClaimed: true, toxicClaimed: true });
  render(<Offer />);
  expect(document.querySelector("[data-star-strip=curly_king]")).not.toBeNull();
  expect(mayOffer("u1", false)).toBe(true);
  show(0.1);
  expect(mayOffer("u1", false)).toBe(true);
  show(0.5);
  expect(mayOffer("u1", false)).toBe(false);
  vi.unstubAllGlobals();
});

it("a star, for coins, is offered also where nothing is sold for money", () => {
  Object.assign(mocks, { stars: ["curly_king"], club: "liverpool", noBundles: true });
  const { rerender } = render(<Offer />);
  expect(document.querySelector("[data-star-strip=curly_king]")).not.toBeNull();
  expect(card()).toBeNull();
  // The bundles answer after all: the same screen keeps its card.
  mocks.noBundles = false;
  rerender(<Offer className="mt-4" />);
  expect(document.querySelector("[data-star-strip=curly_king]")).not.toBeNull();
  expect(card()).toBeNull();
});

it("the rival's star is offered after a toxic goal too where no Toxic Cards are sold", () => {
  Object.assign(mocks, { stars: ["curly_king"], noBundles: true });
  const { rerender } = render(<Offer rivalToxic rivalLook={{ hair: "hair_star_curly_king" }} />);
  expect(document.querySelector("[data-star-strip=curly_king]")).not.toBeNull();
  mocks.noBundles = false;
  rerender(<Offer rivalToxic rivalLook={{ hair: "hair_star_curly_king" }} className="mt-4" />);
  expect(document.querySelector("[data-star-strip=curly_king]")).not.toBeNull();
  expect(card()).toBeNull();
});

it("goes on taking turns when the storage is full: what it still holds is old", () => {
  const next = () => { render(<Offer />); const slug = card()?.getAttribute("data-result-offer"); cleanup(); return slug; };
  expect(next()).toBe("s3_toxic_cards");
  const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
  expect([next(), next(), next()]).toEqual(["s3_fan_kit", "s3_toxic_cards", "s3_fan_kit"]);
  full.mockRestore();
  next();
});
