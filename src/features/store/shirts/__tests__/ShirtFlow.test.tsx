import { act, cleanup, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const world = vi.hoisted(() => ({ coins: 7000 as number | undefined, fresh: true, owned: [] as string[], user: { id: "u1", favorite_club: "Liverpool", country: "GE" } as { id: string; favorite_club: string; country: string } | null, buy: vi.fn(), save: vi.fn(), events: [] as [string, unknown][], topUp: [] as Record<string, unknown>[] }));
const prices = ["liverpool", "barcelona", "real"].map((id) => ({ slug: `avatar_jersey_${id}`, priceCents: 10_000, currency: "coins" })).concat({ slug: "avatar_glasses_wayfarer", priceCents: 3_000, currency: "coins" });

vi.mock("@/lib/config", async (load) => ({ ...(await load<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("@/stores/auth.store", () => {
  const state = () => ({ user: world.user, status: "authenticated" });
  return { useAuthStore: Object.assign((select: (s: unknown) => unknown) => select(state()), { getState: state }) };
});
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: { avatarCustomization: { hair: "hair_boy_basic", jersey: "jersey_green" } } }) }));
vi.mock("@/features/profile/useSaveAvatar", () => ({ useSaveAvatar: () => world.save }));
vi.mock("@/lib/repositories/store.repo", async () => {
  const { noted } = await import("@/features/store/maybeOwned");
  return { purchaseStoreWithCoins: (body: { productSlug: string }, owner?: string) => noted(body.productSlug, world.buy(body, owner)) };
});
vi.mock("@/features/store/coins/CoinTopUp", () => ({ CoinTopUp: (props: Record<string, unknown>) => { world.topUp.push(props); return <div data-testid="top-up" />; } }));
vi.mock("@/lib/queries/store.queries", () => ({
  useStoreProducts: (on: boolean) => ({ data: on ? { items: prices } : undefined }),
  useStoreInventory: (on: boolean) => ({ data: on ? { items: world.owned.map((slug) => ({ slug })) } : undefined }),
  useStoreWallet: () => ({ data: world.coins === undefined ? undefined : { coins: world.coins }, isFetchedAfterMount: world.fresh, isFetching: false, isRefetchError: false }),
}));
vi.mock("@/lib/analytics/game-events", () => {
  const log = (name: string) => (...args: unknown[]) => void world.events.push([name, args[0]]);
  return { trackShirtTried: log("tried"), trackShirtGoalSet: log("goalSet"), trackShirtGoalShown: log("goalShown"), trackCoinItemOpened: log("opened"), trackItemPurchased: log("bought"), trackPurchaseCancelled: log("cancelled"), trackStoreTestSeen: log("seen") };
});

import { ApiError } from "@/lib/api/api";
import { StoreTestContext, type StoreTestGroup } from "@/lib/experiments/storeTests";
import { DressArrows, DressPanel, useDressUp } from "../DressUp";
import { forgetMaybeOwned } from "../../maybeOwned";
import { readGoal, writeGoal } from "../goal";
import { SaveForShirt, WithoutShirt } from "../SaveForShirt";

// The buy window and the card load on their own; a busy machine takes its time.
configure({ asyncUtilTimeout: 10_000 });

function Wrap({ group = "test", children }: { group?: StoreTestGroup; children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}><StoreTestContext.Provider value={{ dress_up: group, save_shirt: group }}>{children}</StoreTestContext.Provider></QueryClientProvider>;
}
function Hero() {
  const dress = useDressUp("u1");
  if (!dress) return <p>today</p>;
  return <><div {...dress.swipe} data-testid="figure">{dress.on?.slug ?? "own"}</div><DressArrows dress={dress} /><DressPanel dress={dress} /></>;
}
const names = () => world.events.map(([name]) => name);
const query = (selector: string) => document.querySelector<HTMLElement>(selector);
const openStrip = async () => {
  await waitFor(() => expect(query("[data-shirt-strip]")).toBeInTheDocument());
  fireEvent.click(query("[data-shirt-strip]")!);
};
const swipe = (dx: number, dy = 0) => {
  const figure = screen.getByTestId("figure");
  fireEvent.pointerDown(figure, { clientX: 100, clientY: 100 });
  fireEvent.pointerUp(figure, { clientX: 100 + dx, clientY: 100 + dy });
  return fireEvent.click(figure);
};

/** Every place is on screen, unless a test says otherwise. */
const sight = { on: true, all: [] as (() => void)[] };
class Observer {
  constructor(private tell: (entries: { isIntersecting: boolean }[]) => void) {}
  observe() { if (sight.on) this.tell([{ isIntersecting: true }]); else sight.all.push(() => this.tell([{ isIntersecting: true }])); }
  disconnect() {}
}
const scrollTo = () => act(() => { sight.on = true; sight.all.splice(0).forEach((tell) => tell()); });

beforeEach(() => {
  Object.assign(sight, { on: true, all: [] });
  vi.stubGlobal("IntersectionObserver", Observer);
  forgetMaybeOwned();
  localStorage.clear();
  Object.assign(world, { coins: 7000, fresh: true, owned: [], events: [], topUp: [], user: { id: "u1", favorite_club: "Liverpool", country: "GE" } });
  world.buy.mockReset().mockResolvedValue({ receipt: { coinsSpent: 10_000 } });
  world.save.mockReset().mockResolvedValue(true);
});
afterEach(cleanup);

it("leaves Play as it is for the other half", () => {
  render(<Wrap group="control"><Hero /></Wrap>);
  expect(screen.getByText("today")).toBeInTheDocument();
});

it("tries shirts by swipe, arrow and tile, with the own shirt as a stop", () => {
  render(<Wrap><Hero /></Wrap>);
  const figure = screen.getByTestId("figure");
  expect(figure).toHaveTextContent("own");
  expect(swipe(-60)).toBe(false);
  expect(figure).toHaveTextContent("avatar_jersey_liverpool");
  expect(world.events.at(-1)).toEqual(["tried", { itemSlug: "avatar_jersey_liverpool", price: 10_000, of: "club", position: 1 }]);
  swipe(60);
  expect(figure).toHaveTextContent("own");
  fireEvent.click(query('[data-dress-step="prev"]')!);
  expect(figure).toHaveTextContent("avatar_jersey_real");
  fireEvent.click(query('[data-dress-shirt="avatar_jersey_real"]')!);
  expect(figure).toHaveTextContent("own");
});

it("still opens the profile on a tap or a scroll", () => {
  render(<Wrap><Hero /></Wrap>);
  expect(swipe(4)).toBe(true);
  expect(swipe(-40, 90)).toBe(true);
  expect(screen.getByTestId("figure")).toHaveTextContent("own");
});

it("short of coins: offers coins, and to save for it", async () => {
  render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  await waitFor(() => expect(screen.getByTestId("top-up")).toBeInTheDocument());
  expect(world.topUp.at(-1)).toMatchObject({ short: 3000, coins: 7000, place: "play" });
  fireEvent.click(query("[data-shirt-save]")!);
  expect(readGoal("u1")).toEqual({ partId: "jersey_liverpool", seenCoins: 7000 });
  expect(names()).toContain("goalSet");
});

it("buys the shirt and puts it on, once", async () => {
  world.coins = 12_000;
  writeGoal("u1", { partId: "jersey_liverpool", seenCoins: 0 });
  render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.save).toHaveBeenCalledTimes(1));
  expect(world.buy).toHaveBeenCalledWith({ productSlug: "avatar_jersey_liverpool", maxPrice: 10_000 }, "u1");
  expect(world.save.mock.calls[0]![0]).toContain("jersey_liverpool");
  expect(names().filter((name) => name === "bought")).toHaveLength(1);
  expect(readGoal("u1")).toBeNull();
});

it("puts nothing on an account that signed in while the purchase was on its way", async () => {
  world.coins = 12_000;
  let done: (value: unknown) => void = () => {};
  world.buy.mockReturnValue(new Promise((resolve) => { done = resolve; }));
  render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.buy).toHaveBeenCalled());
  world.user = { id: "u2", favorite_club: "", country: "" };
  done({});
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(world.save).not.toHaveBeenCalled();
  expect(names()).not.toContain("bought");
});

it("after a match: starts on the club's shirt, opens to the bar, coin offer, and change picker", async () => {
  render(<Wrap><SaveForShirt ranked paying={false} otherwise={<p>offer</p>} /></Wrap>);
  await openStrip();
  await waitFor(() => expect(query('[data-shirt-goal="avatar_jersey_liverpool"]')).toBeInTheDocument());
  expect(screen.getAllByRole("progressbar").at(-1)).toHaveAttribute("aria-valuenow", "7000");
  expect(world.topUp.at(-1)).toMatchObject({ short: 3000, offerOnly: true, place: "result" });
  expect(names().filter((name) => name === "goalShown")).toHaveLength(1);
  expect(readGoal("u1")).toEqual({ partId: "jersey_liverpool", seenCoins: 7000 });
  fireEvent.click(query("[data-shirt-change]")!);
  expect(query('[data-shirt-goal="pick"]')).toBeInTheDocument();
  fireEvent.click(query('[data-shirt-pick="avatar_jersey_barcelona"]')!);
  expect(names().filter((name) => name === "goalSet")).toHaveLength(1);
  expect(readGoal("u1")).toEqual({ partId: "jersey_barcelona", seenCoins: 7000 });
});

it("enough coins: the shirt itself is offered; bought elsewhere: falls back to the next shirt", async () => {
  world.coins = 10_000;
  writeGoal("u1", { partId: "jersey_liverpool", seenCoins: 9_900 });
  const first = render(<Wrap><SaveForShirt ranked paying={false} /></Wrap>);
  await openStrip();
  await waitFor(() => expect(query("[data-shirt-get]")).toBeInTheDocument());
  first.unmount();
  world.owned = ["avatar_jersey_liverpool"];
  render(<Wrap><SaveForShirt ranked paying={false} /></Wrap>);
  await waitFor(() => expect(query('[data-shirt-strip="avatar_jersey_barcelona"]')).toBeInTheDocument());
  fireEvent.click(query("[data-shirt-strip]")!);
  fireEvent.click(query("[data-shirt-change]")!);
  expect(query('[data-shirt-pick="avatar_jersey_liverpool"]')).toBeNull();
});

it("keeps today's offer for the other half", () => {
  render(<Wrap group="control"><SaveForShirt ranked paying={false} otherwise={<p>offer</p>} /></Wrap>);
  expect(screen.getByText("offer")).toBeInTheDocument();
});

it("a friendly match is outside the test", () => {
  render(<Wrap><SaveForShirt ranked={false} paying={false} otherwise={<p>offer</p>} /></Wrap>);
  expect(screen.getByText("offer")).toBeInTheDocument();
  expect(names()).not.toContain("seen");
});

it("shows the bar but no offer, and records nothing, until the match has paid", async () => {
  writeGoal("u1", { partId: "jersey_liverpool", seenCoins: 6_900 });
  const view = render(<Wrap><SaveForShirt ranked paying /></Wrap>);
  await openStrip();
  await waitFor(() => expect(screen.getAllByRole("progressbar").length).toBeGreaterThan(0));
  expect(screen.queryByTestId("top-up")).toBeNull();
  expect(names()).not.toContain("goalShown");
  expect(readGoal("u1")?.seenCoins).toBe(6_900);
  view.rerender(<Wrap><SaveForShirt ranked paying={false} /></Wrap>);
  await waitFor(() => expect(screen.getByTestId("top-up")).toBeInTheDocument());
  await waitFor(() => expect(names().filter((name) => name === "goalShown")).toHaveLength(1));
});

it("already bought, its answer lost: the shirt is put on without a second purchase", async () => {
  world.coins = 12_000;
  world.buy.mockRejectedValue(new ApiError("owned", 409, { code: "already_owned" }));
  render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.save).toHaveBeenCalledTimes(1));
  expect(names()).not.toContain("bought");
});

it("a price that went up is refused, and the window stays", async () => {
  world.coins = 12_000;
  world.buy.mockRejectedValue(new ApiError("price", 409, { code: "price_changed" }));
  render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.buy).toHaveBeenCalled());
  await waitFor(() => expect(screen.getByText("profile.purchase.confirm")).toBeInTheDocument());
  expect(world.save).not.toHaveBeenCalled();
});

it("Change keeps the current shirt in the choice, even one from further down the list", async () => {
  writeGoal("u1", { partId: "jersey_real", seenCoins: 0 });
  render(<Wrap><SaveForShirt ranked paying={false} /></Wrap>);
  await openStrip();
  await waitFor(() => expect(query("[data-shirt-change]")).toBeInTheDocument());
  fireEvent.click(query("[data-shirt-change]")!);
  const now = query('[data-shirt-pick="avatar_jersey_real"]')!;
  expect(now).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(now);
  expect(screen.getAllByRole("progressbar").length).toBeGreaterThan(0);
  expect(names()).not.toContain("goalSet");
});

it("a shirt that could not be put on stays bought: only putting it on is tried again", async () => {
  world.coins = 12_000;
  world.save.mockResolvedValueOnce(false);
  render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  const again = await screen.findByText("store.equip");
  world.coins = 2_000;
  fireEvent.click(again);
  await waitFor(() => expect(world.save).toHaveBeenCalledTimes(2));
  expect(world.buy).toHaveBeenCalledTimes(1);
  expect(world.topUp).toEqual([]);
});

it("after paying, the lower balance brings no offer and no goal back", async () => {
  world.coins = 12_000;
  writeGoal("u1", { partId: "jersey_liverpool", seenCoins: 11_900 });
  world.buy.mockImplementation(async () => { world.coins = 2_000; return {}; });
  let on: (value: boolean) => void = () => {};
  world.save.mockReturnValue(new Promise((resolve) => { on = resolve; }));
  render(<Wrap><SaveForShirt ranked paying={false} /></Wrap>);
  await openStrip();
  await waitFor(() => expect(query("[data-shirt-get]")).toBeInTheDocument());
  await waitFor(() => expect(names()).toContain("goalShown"));
  fireEvent.click(query("[data-shirt-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.save).toHaveBeenCalled());
  expect(screen.queryByTestId("top-up")).toBeNull();
  expect(readGoal("u1")).toBeNull();
  on(true);
  await waitFor(() => expect(query("[data-shirt-goal]")).toBeNull());
  expect(readGoal("u1")).toBeNull();
});

it("shows neither card until the server says whether the match counts", () => {
  const view = render(<Wrap><SaveForShirt ranked={undefined} paying otherwise={<p>offer</p>} /></Wrap>);
  expect(screen.queryByText("offer")).toBeNull();
  expect(names()).not.toContain("seen");
  view.rerender(<Wrap><SaveForShirt ranked={false} paying={false} otherwise={<p>offer</p>} /></Wrap>);
  expect(screen.getByText("offer")).toBeInTheDocument();
});

it("falls back to the usual offer when the server never says whether the match counts", () => {
  vi.useFakeTimers();
  try {
    render(<Wrap><SaveForShirt ranked={undefined} paying otherwise={<p>offer</p>} /></Wrap>);
    expect(screen.queryByText("offer")).toBeNull();
    act(() => void vi.advanceTimersByTime(8_000));
    expect(screen.getByText("offer")).toBeInTheDocument();
  } finally {
    vi.useRealTimers();
  }
});

it("a shirt paid for but not put on keeps its window once it counts as owned", async () => {
  world.coins = 12_000;
  writeGoal("u1", { partId: "jersey_liverpool", seenCoins: 11_900 });
  world.buy.mockImplementation(async () => { world.coins = 2_000; return {}; });
  world.save.mockResolvedValue(false);
  const card = () => <Wrap><SaveForShirt ranked paying={false} /></Wrap>;
  const view = render(card());
  await openStrip();
  await waitFor(() => expect(query("[data-shirt-get]")).toBeInTheDocument());
  fireEvent.click(query("[data-shirt-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await screen.findByText("store.equip");
  world.owned = ["avatar_jersey_liverpool"];
  view.rerender(card());
  world.save.mockResolvedValue(true);
  fireEvent.click(screen.getByText("store.equip"));
  await waitFor(() => expect(query("[data-shirt-goal]")).toBeNull());
  expect(world.buy).toHaveBeenCalledTimes(1);
  expect(world.topUp).toEqual([]);
});

it("on Play, too, a bought shirt keeps its window until it is on", async () => {
  world.coins = 12_000;
  world.save.mockResolvedValue(false);
  const view = render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await screen.findByText("store.equip");
  world.owned = ["avatar_jersey_liverpool"];
  view.rerender(<Wrap><Hero /></Wrap>);
  world.save.mockResolvedValue(true);
  fireEvent.click(screen.getByText("store.equip"));
  await waitFor(() => expect(screen.queryByText("store.equip")).toBeNull());
  expect(world.buy).toHaveBeenCalledTimes(1);
});

it("shows other looks under the bar: bought and put on there, the goal stays", async () => {
  world.coins = 7_000;
  writeGoal("u1", { partId: "jersey_liverpool", seenCoins: 6_900 });
  render(<Wrap><SaveForShirt ranked paying={false} /></Wrap>);
  await openStrip();
  await waitFor(() => expect(query("[data-shirt-other]")).toBeInTheDocument());
  expect(query("[data-shirt-store]")).toHaveAttribute("href", "/store");
  fireEvent.click(query('[data-shirt-other="avatar_glasses_wayfarer"]')!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.save).toHaveBeenCalledTimes(1));
  expect(world.buy).toHaveBeenCalledWith({ productSlug: "avatar_glasses_wayfarer", maxPrice: 3_000 }, "u1");
  expect(world.save.mock.calls[0]![0]).toContain("glasses");
  expect(world.save.mock.calls[0]![0]).toContain("jersey_green");
  expect(readGoal("u1")?.partId).toBe("jersey_liverpool");
  expect(screen.getAllByRole("progressbar").length).toBeGreaterThan(0);
});

it("another look before the match has paid: no coin offer, the server decides", async () => {
  world.coins = 2_950;
  render(<Wrap><SaveForShirt ranked paying /></Wrap>);
  await openStrip();
  await waitFor(() => expect(query("[data-shirt-other]")).toBeInTheDocument());
  fireEvent.click(query('[data-shirt-other="avatar_glasses_wayfarer"]')!);
  expect(await screen.findByText("profile.purchase.confirm")).toBeInTheDocument();
  expect(screen.queryByTestId("top-up")).toBeNull();
});

it("saves the look for the account that bought it", async () => {
  world.coins = 12_000;
  render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.save).toHaveBeenCalledWith(expect.any(String), "u1"));
});

it("a balance that drops while the purchase is on its way brings no coin offer", async () => {
  world.coins = 12_000;
  let done: (value: unknown) => void = () => {};
  world.buy.mockReturnValue(new Promise((resolve) => { done = resolve; }));
  const view = render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.buy).toHaveBeenCalled());
  world.coins = 2_000;
  view.rerender(<Wrap><Hero /></Wrap>);
  expect(screen.getByText("profile.purchase.processing")).toBeInTheDocument();
  expect(screen.queryByTestId("top-up")).toBeNull();
  done({});
  await waitFor(() => expect(world.save).toHaveBeenCalledTimes(1));
});

it("counts as owned before the purchase answers: the window waits, then only putting it on is tried again", async () => {
  world.coins = 12_000;
  writeGoal("u1", { partId: "jersey_liverpool", seenCoins: 11_900 });
  for (const [screenOf, open] of [
    [() => <Wrap><Hero /></Wrap>, "[data-dress-get]"],
    [() => <Wrap><SaveForShirt ranked paying={false} /></Wrap>, "[data-shirt-get]"],
  ] as const) {
    Object.assign(world, { coins: 12_000, owned: [] });
    world.buy.mockClear();
    let done: (value: unknown) => void = () => {};
    world.buy.mockReturnValue(new Promise((resolve) => { done = resolve; }));
    world.save.mockResolvedValue(false);
    const view = render(screenOf());
    if (open === "[data-dress-get]") swipe(-60);
    else await openStrip();
    await waitFor(() => expect(query(open)).toBeInTheDocument());
    fireEvent.click(query(open)!);
    fireEvent.click(await screen.findByText("profile.purchase.confirm"));
    await waitFor(() => expect(world.buy).toHaveBeenCalled());
    Object.assign(world, { coins: 2_000, owned: ["avatar_jersey_liverpool"] });
    view.rerender(screenOf());
    expect(screen.getByText("profile.purchase.processing")).toBeInTheDocument();
    done({});
    fireEvent.click(await screen.findByText("store.equip"));
    await waitFor(() => expect(screen.getByText("store.equip")).toBeInTheDocument());
    expect(world.topUp).toEqual([]);
    fireEvent.click(screen.getAllByRole("button", { name: /close/i })[0]!);
    await waitFor(() => expect(screen.queryByText("store.equip")).toBeNull());
    expect(world.buy).toHaveBeenCalledTimes(1);
    view.unmount();
    writeGoal("u1", { partId: "jersey_liverpool", seenCoins: 11_900 });
  }
});

it("bought, its answer lost, balance and shirts read again: never asked to pay or top up for it", async () => {
  world.coins = 12_000;
  world.buy.mockRejectedValue(new Error("network"));
  const view = render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.buy).toHaveBeenCalled());
  Object.assign(world, { coins: 2_000, owned: ["avatar_jersey_liverpool"] });
  view.rerender(<Wrap><Hero /></Wrap>);
  fireEvent.click(await screen.findByText("store.equip"));
  await waitFor(() => expect(screen.queryByText("store.equip")).toBeNull());
  expect(world.save).toHaveBeenCalledTimes(1);
  expect(world.buy).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId("top-up")).toBeNull();
});

it("the last shirt there was: its window, too, stays until it is on", async () => {
  Object.assign(world, { coins: 12_000, owned: ["avatar_jersey_barcelona", "avatar_jersey_real"] });
  world.save.mockResolvedValueOnce(false);
  const view = render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await screen.findByText("store.equip");
  world.owned = [...world.owned, "avatar_jersey_liverpool"];
  view.rerender(<Wrap><Hero /></Wrap>);
  fireEvent.click(await screen.findByText("store.equip"));
  await waitFor(() => expect(world.save).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(screen.queryByText("store.equip")).toBeNull());
  expect(query("[data-dress-step]")).toBeNull();
});

it("bought, its answer lost, only the balance read again: the server is asked, no coins are offered", async () => {
  world.coins = 12_000;
  world.buy.mockRejectedValueOnce(new Error("network")).mockRejectedValueOnce(new ApiError("owned", 409, { code: "already_owned" }));
  const view = render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.buy).toHaveBeenCalledTimes(1));
  world.coins = 2_000;
  view.rerender(<Wrap><Hero /></Wrap>);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.save).toHaveBeenCalledTimes(1));
  expect(screen.queryByTestId("top-up")).toBeNull();
});

it("bought, its answer lost, the owned list too: closed and opened again, no coins are offered, on Play or after a match", async () => {
  world.coins = 12_000;
  writeGoal("u1", { partId: "jersey_liverpool", seenCoins: 11_900 });
  world.buy.mockRejectedValueOnce(new Error("network"));
  const card = () => <Wrap><SaveForShirt ranked paying={false} /></Wrap>;
  const view = render(card());
  await openStrip();
  await waitFor(() => expect(query("[data-shirt-get]")).toBeInTheDocument());
  fireEvent.click(query("[data-shirt-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.buy).toHaveBeenCalledTimes(1));
  await screen.findByText("profile.purchase.confirm");
  world.coins = 2_000;
  view.rerender(card());
  fireEvent.click(screen.getAllByRole("button", { name: /close/i })[0]!);
  await waitFor(() => expect(screen.queryByText("profile.purchase.confirm")).toBeNull());
  expect(query("[data-shirt-get]")).toBeInTheDocument();
  expect(screen.queryByTestId("top-up")).toBeNull();
  view.unmount();
  world.buy.mockRejectedValueOnce(new ApiError("owned", 409, { code: "already_owned" }));
  render(<Wrap><Hero /></Wrap>);
  swipe(-60);
  fireEvent.click(query("[data-dress-get]")!);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(world.save).toHaveBeenCalledTimes(1));
  expect(screen.queryByTestId("top-up")).toBeNull();
});

it.each(["test", "control"] as const)("counts a member only once the strip's place is on screen: %s", async (group) => {
  sight.on = false;
  const id = `seen-${group}`;
  world.user = { id, favorite_club: "Liverpool", country: "GE" };
  render(<Wrap group={group}><SaveForShirt ranked paying={false} otherwise={<p>offer</p>} /></Wrap>);
  expect(query("[data-shirt-place]")).toBeNull();
  await waitFor(() => expect(query("[data-shirt-place]")).toBeInTheDocument());
  if (group === "test") expect(query("[data-shirt-strip]")).toBeInTheDocument();
  expect(names()).toEqual([]);
  expect(readGoal(id)).toBeNull();
  scrollTo();
  expect(names().filter((name) => name === "seen")).toHaveLength(1);
  expect(names().filter((name) => name === "goalShown")).toHaveLength(group === "test" ? 1 : 0);
});

it.each(["test", "control"] as const)("a member without a balance yet, or with nothing to save for, is in neither half: %s", (group) => {
  world.user = { id: `none-${group}`, favorite_club: "Liverpool", country: "GE" };
  world.coins = undefined;
  const view = render(<Wrap group={group}><SaveForShirt ranked paying={false} /></Wrap>);
  expect(query("[data-shirt-place]")).toBeNull();
  view.unmount();
  Object.assign(world, { coins: 7000, owned: prices.map((product) => product.slug) });
  render(<Wrap group={group}><SaveForShirt ranked paying={false} /></Wrap>);
  expect(query("[data-shirt-place]")).toBeNull();
  expect(names()).toEqual([]);
});

it("the next account on the same screen is counted by what it has seen itself", async () => {
  world.user = { id: "first", favorite_club: "", country: "" };
  const card = () => <Wrap group="control"><SaveForShirt ranked paying={false} /></Wrap>;
  const view = render(card());
  await waitFor(() => expect(names()).toEqual(["seen"]));
  sight.on = false;
  world.user = { id: "u3", favorite_club: "", country: "" };
  view.rerender(card());
  await waitFor(() => expect(query("[data-shirt-place]")).toBeInTheDocument());
  expect(names()).toEqual(["seen"]);
  scrollTo();
  expect(names()).toEqual(["seen", "seen"]);
});

it("after a refused price, the starting shirt is tried again at the new one", async () => {
  world.coins = 12_000;
  world.buy.mockImplementationOnce(async () => { prices[0]!.priceCents = 11_000; throw new ApiError("price", 409, { code: "price_changed" }); });
  try {
    const card = () => <Wrap><SaveForShirt ranked paying={false} /></Wrap>;
    const view = render(card());
    await openStrip();
    fireEvent.click(query("[data-shirt-get]")!);
    fireEvent.click(await screen.findByText("profile.purchase.confirm"));
    await waitFor(() => expect(world.buy).toHaveBeenCalledTimes(1));
    // The list has been read again.
    view.rerender(card());
    fireEvent.click(await screen.findByText("profile.purchase.confirm"));
    await waitFor(() => expect(world.buy).toHaveBeenCalledTimes(2));
    expect(world.buy.mock.calls[1]![0]).toEqual({ productSlug: "avatar_jersey_liverpool", maxPrice: 11_000 });
  } finally {
    prices[0]!.priceCents = 10_000;
  }
});

it("the usual offer goes only where a shirt takes its place, and waits alike in both halves", async () => {
  const offer = (group: StoreTestGroup) => <Wrap group={group}><WithoutShirt ranked><p>offer</p></WithoutShirt></Wrap>;
  /** What stands there at once, and when everything has come. */
  const shown = async (group: StoreTestGroup) => {
    const view = render(offer(group));
    const first = screen.queryByText("offer") !== null;
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    const then = screen.queryByText("offer") !== null;
    view.unmount();
    return [first, then];
  };
  expect(await shown("test")).toEqual([false, false]);
  expect(await shown("control")).toEqual([false, true]);
  world.owned = prices.map((product) => product.slug);
  expect(await shown("test")).toEqual([false, true]);
  expect(await shown("control")).toEqual([false, true]);
  Object.assign(world, { owned: [], coins: undefined });
  expect(await shown("test")).toEqual([false, false]);
  expect(await shown("control")).toEqual([false, false]);
  vi.useFakeTimers();
  try {
    render(offer("test"));
    act(() => void vi.advanceTimersByTime(8_000));
    expect(screen.getByText("offer")).toBeInTheDocument();
  } finally {
    vi.useRealTimers();
  }
});
