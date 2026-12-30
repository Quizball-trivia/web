import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ChestView, CoinPackView, RealMoneyOffer } from "../realMoney";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("../LinePreview", () => ({ useBuyer: () => ({}), lineEntry: () => ({}) }));
vi.mock("@/components/AvatarPreview", () => ({ AvatarPreview: () => null }));
vi.mock("@/features/profile/season3/collection/ItemThumb", () => ({ ItemThumb: () => null }));

const { OfferRows, extraCoins } = await import("../OfferCards");

const chest: ChestView = { slug: "kit", tier: "starter_kit", priceCents: 199, coins: 5000, options: [], lines: [{ kind: "coins", coins: 5000 }] };
const packs: CoinPackView[] = [
  { slug: "small", coins: 1000, priceCents: 100, art: "/a.webp", tag: null },
  { slug: "big", coins: 3000, priceCents: 200, art: "/b.webp", tag: "bestValue" },
];
const watchers = new Set<(entries: { isIntersecting: boolean }[]) => void>();
const see = (on: boolean) => act(() => watchers.forEach((tell) => tell([{ isIntersecting: on }])));
const media = { hover: false, reduce: false };
beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(media, { hover: false, reduce: false });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduced") ? media.reduce : media.hover, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private callback: (entries: { isIntersecting: boolean }[]) => void) {}
    observe() { watchers.add(this.callback); }
    disconnect() { watchers.delete(this.callback); }
  });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

const show = (over: Partial<Parameters<typeof OfferRows>[0]> = {}) => {
  const props = { chests: [chest], packs, offerBySlug: new Map<string, RealMoneyOffer>(), price: () => "$1", disabled: () => false, onChest: vi.fn(), onPack: vi.fn(), ...over };
  render(<OfferRows {...props} />);
  return props;
};
const teased = () => [...document.querySelectorAll("button[data-tease]")].map((el) => el.getAttribute("data-store-bundle") ?? el.getAttribute("data-store-pack"));
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const turns = (ms: number) => { const seen: string[] = []; for (let t = 0; t < ms; t += 100) { wait(100); const [now] = teased(); if (now && seen.at(-1) !== now) seen.push(now); } return seen; };

it("says how many more coins a dollar buys than in the smallest pack, never rounded up", () => {
  expect(extraCoins({ coins: 22000, cents: 999 }, { coins: 10000, cents: 499 })).toBe(9);
  expect(extraCoins({ coins: 100, cents: 0 }, { coins: 100, cents: 100 })).toBe(0);
  show();
  expect([...document.querySelectorAll("[data-store-extra]")].map((el) => el.textContent)).toEqual(["+50% common.altCoins"]);
});

it("counts the extra from the buyer's own prices", () => {
  show({ offerBySlug: new Map([["big", { slug: "big", quote: { priceCents: 300 } } as unknown as RealMoneyOffer]]) });
  expect(document.querySelector("[data-store-extra]")).toBeNull();
});

it("on a phone the cards take turns while on screen, again and again", () => {
  show();
  expect(turns(3000)).toEqual([]);
  see(true);
  expect(turns(16_000)).toEqual(["kit", "small", "big", "kit"]);
  see(false);
  expect(teased()).toEqual([]);
  expect(turns(12_000)).toEqual([]);
});

it("with a mouse they do it once, and stop when the pointer arrives", () => {
  media.hover = true;
  show();
  see(true);
  expect(turns(20_000)).toEqual(["kit", "small", "big"]);
  cleanup();
  show();
  see(true);
  wait(1300);
  expect(teased()).toEqual(["kit"]);
  fireEvent.pointerEnter(document.querySelector("[data-store-bundles]")!.parentElement!);
  expect(teased()).toEqual([]);
  expect(turns(12_000)).toEqual([]);
});

it("never moves by itself with reduced motion", () => {
  media.reduce = true;
  show();
  see(true);
  expect(turns(6000)).toEqual([]);
});

it("a card that cannot be bought does not show off or open", () => {
  const { onChest, onPack } = show({ disabled: () => true });
  see(true);
  expect(turns(6000)).toEqual([]);
  document.querySelectorAll("button").forEach((button) => fireEvent.click(button));
  expect(onChest).not.toHaveBeenCalled();
  expect(onPack).not.toHaveBeenCalled();
});

const withBall = { ...chest, lines: [...chest.lines, { kind: "cosmetic", slot: "ball", itemId: "classic", slug: "ball", rarity: "common" }] } as unknown as ChestView;
const juggling = () => document.querySelector("[data-juggling]") !== null;
const point = (pointerType: string) => fireEvent.pointerEnter(document.querySelector("[data-store-bundle]")!, { pointerType });

it("the player takes the ball under a mouse, never under a finger, off screen, with reduced motion, or without a ball to take", () => {
  const juggles = (chests: ChestView[], pointerType: string, visible = true) => {
    show({ chests });
    see(visible);
    point(pointerType);
    const on = juggling();
    cleanup();
    return on;
  };
  expect(juggles([withBall], "mouse")).toBe(true);
  expect(juggles([withBall], "touch")).toBe(false);
  expect(juggles([withBall], "mouse", false)).toBe(false);
  expect(juggles([chest], "mouse")).toBe(false);
  media.reduce = true;
  expect(juggles([withBall], "mouse")).toBe(false);
});

it("a bundle that stops being for sale drops the juggling at once", () => {
  const props = { chests: [withBall], packs, offerBySlug: new Map<string, RealMoneyOffer>(), price: () => "$1", onChest: vi.fn(), onPack: vi.fn() };
  const { rerender } = render(<OfferRows {...props} disabled={() => false} />);
  see(true);
  point("mouse");
  expect(juggling()).toBe(true);
  rerender(<OfferRows {...props} disabled={() => true} />);
  expect(juggling()).toBe(false);
  expect(document.querySelector("[data-ball-out]")).toBeNull();
});

it("a launch price shows the full price struck through beside it, and nothing else does", () => {
  const offer = (launch?: { until: string; thenPriceCents: number }) => ({ offerBySlug: new Map([["kit", { slug: "kit", quote: { priceCents: 299 }, launch } as unknown as RealMoneyOffer]]) });
  const struck = () => [...document.querySelectorAll("s[data-full-price]")].map((el) => el.textContent);
  show(offer({ until: "2027-01-07T00:00:00.000Z", thenPriceCents: 499 }));
  expect(struck()).toEqual(["$4.99"]);
  cleanup();
  show(offer());
  expect(struck()).toEqual([]);
});
