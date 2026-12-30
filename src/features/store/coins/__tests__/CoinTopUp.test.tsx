import { act, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const offers = vi.hoisted(() => ({ list: [] as unknown[] }));
const query = vi.hoisted(() => ({ isStale: false, isFetchedAfterMount: true, isRefetchError: false }));
const wallet = vi.hoisted(() => ({ coinDebt: 0 as number | undefined, coins: undefined as number | undefined }));
const products = vi.hoisted(() => ({ list: [] as unknown[] }));
const track = vi.hoisted(() => vi.fn());
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({ data: wallet }), useStoreProducts: () => ({ data: { items: products.list } }) }));
vi.mock("@/lib/config", async (original) => ({ ...(await original<object>()), SEASON_3_ENABLED: true }));
vi.mock("@/lib/analytics/game-events", () => ({ trackCoinOffer: track }));
vi.mock("@/features/store/nativeBilling", () => ({ nativeStore: false }));
vi.mock("../realMoney", () => ({
  useRealMoneyOffers: () => ({ data: { offers: offers.list }, ...query }),
  formatUsd: (cents: number) => `$${(cents / 100).toFixed(2)}`,
}));
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: string, vars?: Record<string, string>) => [key, ...Object.values(vars ?? {})].join(" ") }),
}));

import { forgetMaybeOwned, noted } from "../../maybeOwned";
import { PurchaseConfirmModal } from "../../components/PurchaseConfirmModal";

const kit = { slug: "s3_starter_kit", claimed: false, choices: null, quote: { kind: "chest", priceCents: 299, totalCoins: 10_000, choice: null, items: [{}, {}, {}, {}] } };
const modal = (coins: number, onClose = vi.fn()) => (
  <PurchaseConfirmModal open onClose={onClose} onConfirm={vi.fn()} name="Jersey" price="10,000" priceInCoins affordable={coins >= 10_000}
    shortfall={{ coins, price: 10_000, slug: "jersey" }} />
);
const show = (coins: number, onClose = vi.fn()) => {
  render(modal(coins, onClose));
  return onClose;
};

beforeEach(() => {
  forgetMaybeOwned();
  offers.list = [kit];
  Object.assign(query, { isStale: false, isFetchedAfterMount: true, isRefetchError: false });
  wallet.coinDebt = 0;
  wallet.coins = undefined;
  products.list = ["jersey", "avatar_jersey"].map((slug) => ({ slug, type: "cosmetic", priceCents: 10_000 }));
  track.mockClear();
});

describe("an item the player can't afford", () => {
  it("says how many coins are missing and leads to the offer that covers them", () => {
    const onClose = show(4_500);
    expect(screen.getByText("store.topUp.need 5,500")).toBeInTheDocument();
    expect(screen.getByText("store.topUp.have 4,500")).toBeInTheDocument();
    expect(track).toHaveBeenCalledWith("shown", { offerSlug: "s3_starter_kit", priceCents: 299, shortBy: 5_500, itemSlug: "jersey", place: "store" });
    const offer = screen.getByRole("link");
    expect(offer).toHaveAttribute("href", "/store?offer=s3_starter_kit");
    fireEvent.click(offer);
    expect(track).toHaveBeenLastCalledWith("clicked", expect.objectContaining({ offerSlug: "s3_starter_kit" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("records the offer once while the balance refreshes under it", () => {
    const { rerender } = render(modal(4_500));
    rerender(modal(4_600));
    expect(screen.getByText("store.topUp.need 5,400")).toBeInTheDocument();
    expect(track).toHaveBeenCalledTimes(1);
  });

  it("counts coins owed after a refund, which come off a purchase first", () => {
    offers.list = [kit, { ...kit, slug: "big", quote: { ...kit.quote, kind: "coin_pack", priceCents: 999, totalCoins: 22_000 } }];
    wallet.coinDebt = 5_000;
    show(4_500);
    expect(screen.getByText("store.topUp.need 10,500")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/store?offer=big");
  });

  it.each([
    ["the offers are an old copy", () => Object.assign(query, { isStale: true, isFetchedAfterMount: false })],
    ["the offers could not be refreshed", () => Object.assign(query, { isStale: true, isRefetchError: true })],
    ["the debt is not known yet", () => { wallet.coinDebt = undefined; }],
    ["the balance around it is a step behind", () => { wallet.coins = 1_000; }],
    ["the item costs something else by now", () => { products.list = [{ slug: "jersey", type: "cosmetic", priceCents: 20_000 }]; }],
    ["the store does not sell the item", () => { products.list = []; }],
  ])("shows no offer while %s", (_name, set) => {
    set();
    show(4_500);
    expect(screen.queryByRole("link")).toBeNull();
    expect(track).not.toHaveBeenCalled();
  });

  it("still says what is missing when nothing is on sale", () => {
    offers.list = [];
    show(4_500);
    expect(screen.getByText("store.topUp.need 5,500")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("keeps the normal buy button for an item within reach", () => {
    show(12_000);
    expect(screen.queryByText(/store.topUp/)).toBeNull();
    expect(screen.getByText("profile.purchase.confirm")).toBeInTheDocument();
  });
});

it("no offer while a list of what they own waits to load again; a list nobody touched does not hold it back", async () => {
  for (const queryKey of [["store", "inventory"], ["zone-match", "locker", "u1"], ["profile-items", "card-animations", "u1"]]) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    let fails = false;
    const List = ({ of }: { of: string[] }) => (useQuery({ queryKey: of, queryFn: async () => { if (fails) throw new Error("down"); return []; } }), null);
    const view = render(<QueryClientProvider client={client}><List of={queryKey} /><List of={["profile-items", "loadout", "u1"]} />{modal(4_500)}</QueryClientProvider>);
    expect(await screen.findByRole("link")).toBeInTheDocument();
    fails = true;
    await act(async () => { await client.invalidateQueries({ queryKey }); });
    expect(screen.queryByRole("link")).toBeNull();
    fails = false;
    await act(async () => { await client.invalidateQueries({ queryKey }); });
    expect(await screen.findByRole("link")).toBeInTheDocument();
    view.unmount();
  }
});

it("no offer for an item that may already be bought", async () => {
  await noted("avatar_jersey", Promise.reject(new Error("no answer"))).catch(() => undefined);
  render(<PurchaseConfirmModal open onClose={vi.fn()} onConfirm={vi.fn()} name="Jersey" price="10,000" priceInCoins affordable={false}
    shortfall={{ coins: 4_500, price: 10_000, slug: "avatar_jersey" }} />);
  expect(screen.queryByRole("link")).toBeNull();
});

it("no offer on an old balance, owned list or bundle price: each is read again first, and a read that fails offers nothing", async () => {
  for (const queryKey of [["store", "wallet"], ["store", "inventory"], ["store", "products"], ["zone-match", "quote", "jersey"], ["profile-items", "quote", "u1", "jersey"]]) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    client.setQueryData(queryKey, [], { updatedAt: Date.now() - 1_000 });
    let answer: { resolve: (value: unknown) => void; reject: (error: Error) => void } | undefined;
    const read = vi.fn(() => new Promise((resolve, reject) => { answer = { resolve, reject }; }));
    const Fact = () => (useQuery({ queryKey, queryFn: read }), null);
    const view = render(<QueryClientProvider client={client}><Fact />{modal(4_500)}</QueryClientProvider>);
    expect(read).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("link")).toBeNull();
    await act(async () => { answer!.reject(new Error("down")); });
    expect(screen.queryByRole("link")).toBeNull();
    expect(read).toHaveBeenCalledTimes(1);

    await act(async () => { void client.refetchQueries({ queryKey }); });
    await act(async () => { answer!.resolve([]); });
    expect(await screen.findByRole("link")).toBeInTheDocument();
    view.unmount();
  }
});

it("back in the tab later, everything is read again before the offer returns", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  let answer: ((value: unknown) => void) | undefined;
  let waits = false;
  const Wallet = () => (useQuery({ queryKey: ["store", "wallet"], queryFn: () => (waits ? new Promise((resolve) => { answer = resolve; }) : Promise.resolve([])) }), null);
  render(<QueryClientProvider client={client}><Wallet />{modal(4_500)}</QueryClientProvider>);
  expect(await screen.findByRole("link")).toBeInTheDocument();
  const now = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 60_000);
  waits = true;
  await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
  expect(screen.queryByRole("link")).toBeNull();
  await act(async () => { answer!([]); });
  expect(await screen.findByRole("link")).toBeInTheDocument();
  now.mockRestore();
});

it("another bundle's price that could not be read holds nothing back", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Other = () => (useQuery({ queryKey: ["zone-match", "quote", "other"], queryFn: () => Promise.reject(new Error("down")) }), null);
  render(<QueryClientProvider client={client}><Other />{modal(4_500)}</QueryClientProvider>);
  expect(await screen.findByRole("link")).toBeInTheDocument();
});

it("a bundle is offered at its own quote", () => {
  products.list = [{ slug: "jersey", type: "cosmetic_bundle", priceCents: 15_000 }];
  show(4_500);
  expect(screen.getByRole("link")).toBeInTheDocument();
});

it.each([
  ["with an old copy on screen", true],
  ["still loading for the first time", false],
])("a request sent before the player came back proves nothing, %s", async (_name, loaded) => {
  for (const queryKey of [["store", "wallet"], ["store", "inventory"], ["store", "products"], ["zone-match", "quote", "jersey"], ["store", "real-money", "offers", "u1", "local"]]) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    if (loaded) client.setQueryData(queryKey, ["old"], { updatedAt: Date.now() - 1_000 });
    const answers: ((value: unknown) => void)[] = [];
    const read = () => new Promise((resolve) => { answers.push(resolve); });
    const Fact = () => (useQuery({ queryKey, queryFn: read }), null);
    const screenOf = (open: boolean) => <QueryClientProvider client={client}><Fact />{open && modal(4_500)}</QueryClientProvider>;
    const view = render(screenOf(false));
    if (loaded) await act(async () => { void client.refetchQueries({ queryKey }); });
    expect(answers).toHaveLength(1);

    view.rerender(screenOf(true));
    await act(async () => { answers[0](["old"]); });
    expect(screen.queryByRole("link")).toBeNull();
    expect(answers).toHaveLength(2);
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(answers).toHaveLength(3);
    await act(async () => { answers[1](["old"]); });
    expect(screen.queryByRole("link")).toBeNull();
    await act(async () => { answers.at(-1)!(["new"]); });
    expect(await screen.findByRole("link")).toBeInTheDocument();
    expect(client.getQueryData(queryKey)).toEqual(["new"]);
    expect(answers).toHaveLength(3);
    view.unmount();
  }
});
