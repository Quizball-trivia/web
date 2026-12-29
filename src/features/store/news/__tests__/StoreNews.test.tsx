import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

type Offer = { slug: string; claimed: boolean };
const world = vi.hoisted(() => ({ user: { id: "u1", country: "ES" } as { id: string; country: string | null }, offers: [] as Offer[], query: "", events: [] as string[][], asked: [] as boolean[], stale: false }));
vi.mock("@/lib/config", () => ({ SEASON_3_ENABLED: true }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(world.query) }));
vi.mock("@/features/store/nativeBilling", () => ({ nativeStore: null }));
vi.mock("@/stores/auth.store", () => ({ useAuthStore: (select: (s: unknown) => unknown) => select({ status: "authenticated", user: world.user }) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key }) }));
vi.mock("@/lib/analytics/game-events", () => ({ trackStoreTestSeen: (...args: string[]) => void world.events.push(args) }));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreProducts: (on: boolean) => { world.asked.push(on); return { data: on ? { items: [] } : undefined }; } }));
vi.mock("@/features/store/coins/realMoney", () => ({
  useRealMoneyOffers: (on: boolean) => ({ data: on ? { offers: world.offers } : undefined, isStale: world.stale, isFetchedAfterMount: !world.stale, isRefetchError: false }),
  chestsFrom: () => world.offers.map(({ slug }) => ({ slug, tier: slug.replace("s3_", "") })),
}));
vi.mock("@/features/store/coins/useCurrentCatalogue", () => ({ useCurrentCatalogue: () => {} }));
vi.mock("../StoreNewsCard", () => ({ StoreNewsCard: ({ bundles, onClose }: { bundles: unknown[]; onClose: () => void }) => <button onClick={onClose}>card {bundles.length}</button> }));

import { StoreTestContext, type StoreTestGroup } from "@/lib/experiments/storeTests";
import { writeNews } from "../newsState";
import { StoreNewTag } from "../StoreNewTag";
import { StoreNews, inGeorgia } from "../StoreNews";

const show = (group: StoreTestGroup) => render(<StoreTestContext.Provider value={{ store_news: group }}><StoreNews /><StoreNewTag /></StoreTestContext.Provider>);
const wait = async (ms = 1_500) => { await act(async () => { await vi.dynamicImportSettled(); }); await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
const tag = () => document.querySelector("[data-new-tag]");
const card = () => screen.queryByRole("button");
let n = 0;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  localStorage.clear();
  Object.assign(world, { user: { id: `u${++n}`, country: "ES" }, offers: [{ slug: "s3_fan_kit", claimed: false }, { slug: "s3_toxic_cards", claimed: false }], query: "", events: [], asked: [], stale: false });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

it("half gets the card and the tag, once", async () => {
  const view = show("test");
  expect(tag()).toBeNull();
  await wait();
  await waitFor(() => expect(card()).toHaveTextContent("card 2"));
  expect(world.events).toEqual([["store_news", "test", "play"]]);
  expect(tag()).toBeInTheDocument();
  fireEvent.click(card()!);
  expect(card()).toBeNull();
  view.unmount();
  world.asked = [];
  show("test");
  await wait(5_000);
  expect(card()).toBeNull();
  expect(tag()).toBeInTheDocument();
  expect(world.events).toHaveLength(1);
  expect(world.asked).not.toContain(true);
});

it("the other half gets the tag alone, counted at the same moment", async () => {
  show("control");
  await wait();
  expect(world.events).toEqual([["store_news", "control", "play"]]);
  expect(tag()).toBeInTheDocument();
  expect(card()).toBeNull();
});

it("Georgia gets the tag and is in no half", async () => {
  world.user.country = "GE";
  show("test");
  await wait();
  expect(tag()).toBeInTheDocument();
  expect(card()).toBeNull();
  expect(world.events).toEqual([]);
});

it("says nothing while the bundles are not on sale, or are already bought", async () => {
  world.offers = [{ slug: "s3_fan_kit", claimed: true }];
  show("test");
  await wait();
  expect(tag()).toBeNull();
  expect(card()).toBeNull();
  expect(world.events).toEqual([]);
});

it("an old answer counts nobody", async () => {
  world.stale = true;
  show("test");
  await wait(5_000);
  expect(world.events).toEqual([]);
  expect(tag()).toBeNull();
});

it("an open card stays while the offers grow old", async () => {
  const ui = () => <StoreTestContext.Provider value={{ store_news: "test" }}><StoreNews /></StoreTestContext.Provider>;
  const view = render(ui());
  await wait();
  await waitFor(() => expect(card()).toBeInTheDocument());
  world.stale = true;
  view.rerender(ui());
  expect(card()).toHaveTextContent("card 2");
});

it("waits for another window to close, for both halves", async () => {
  const other = document.body.appendChild(document.createElement("div"));
  other.setAttribute("role", "dialog");
  show("test");
  await wait(5_000);
  expect(world.events).toEqual([]);
  expect(tag()).toBeNull();
  other.remove();
  await wait(3_000);
  await waitFor(() => expect(card()).toBeInTheDocument());
});

it("the tag goes once the Store has been opened, and a later telling does not bring it back", async () => {
  show("control");
  await wait();
  act(() => writeNews(world.user.id, "opened"));
  expect(tag()).toBeNull();
  act(() => writeNews(world.user.id, "fresh"));
  expect(tag()).toBeNull();
});

it("?store_news=card shows the card anywhere and records nothing", async () => {
  Object.assign(world, { query: "store_news=card" });
  world.user.country = "GE";
  show("control");
  await wait();
  await waitFor(() => expect(card()).toBeInTheDocument());
  expect(world.events).toEqual([]);
  expect(localStorage.length).toBe(0);
});

it("leaving the preview counts nobody without a real telling", async () => {
  world.query = "store_news=card";
  const ui = () => <StoreTestContext.Provider value={{ store_news: "test" }}><StoreNews /></StoreTestContext.Provider>;
  const view = render(ui());
  await wait();
  await waitFor(() => expect(card()).toBeInTheDocument());
  expect(world.events).toEqual([]);
  world.query = "";
  view.rerender(ui());
  expect(world.events).toEqual([]);
  expect(card()).toBeNull();
});

it("opened elsewhere before the telling: not counted, no card", async () => {
  show("test");
  await act(async () => { await Promise.resolve(); });
  act(() => writeNews(world.user.id, "opened"));
  await wait(5_000);
  expect(world.events).toEqual([]);
  expect(card()).toBeNull();
});

it("knows Georgia by the profile, else by the clock", () => {
  expect(inGeorgia("GE")).toBe(true);
  expect(inGeorgia("ES")).toBe(false);
  // The fake clock brings its own Intl.
  vi.useRealTimers();
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({ timeZone: "Asia/Tbilisi" } as Intl.ResolvedDateTimeFormatOptions);
  expect(inGeorgia(null)).toBe(true);
  vi.restoreAllMocks();
});
