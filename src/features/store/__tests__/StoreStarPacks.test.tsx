import { beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// The star outfits through the shop: the grid, the window, buying with coins, saving for one, the way back from a Stripe
// checkout opened before they cost coins, and putting the look on.
const mocks = vi.hoisted(() => ({
  params: "", price: 25_000, coins: 30_000 as number | undefined, claimed: [] as string[], purchase: null as unknown,
  stuck: false, buy: vi.fn(), refetch: vi.fn(), replace: vi.fn(), error: vi.fn(), user: { id: "u1", avatar_customization: { skin: "skin_male_dark", hair: "hair_boy_basic", glasses: "glasses_round" } }, put: vi.fn(), updateMe: vi.fn(),
}));

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string, values?: Record<string, unknown>) => (values ? `${key} ${Object.values(values).join(" ")}` : key) }) }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ updateStats: vi.fn() }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }), usePathname: () => "/store", useSearchParams: () => new URLSearchParams(mocks.params) }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: mocks.error, message: vi.fn() }) }));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({ data: mocks.coins === undefined ? undefined : { coins: mocks.coins, coinDebt: 0 }, isFetchedAfterMount: true }), useStoreInventory: () => ({}), useStoreProducts: () => ({ data: { items: [] }, isLoading: false, refetch: vi.fn() }) }));
vi.mock("@/stores/auth.store", () => {
  const state = { status: "authenticated", get user() { return mocks.user; }, setAuthenticated: vi.fn() };
  return { useAuthStore: Object.assign((selector?: (s: typeof state) => unknown) => (selector ? selector(state) : state), { getState: () => state }) };
});
vi.mock("@/lib/repositories/store.repo", () => ({ purchaseStoreWithCoins: mocks.buy }));
vi.mock("@/lib/api/client", async (orig) => ({ ...(await orig<typeof import("@/lib/api/client")>()), apiFetch: mocks.put }));
vi.mock("@/lib/auth/expectedUser", async (orig) => ({ ...(await orig<typeof import("@/lib/auth/expectedUser")>()), expectedUserHeaders: (id: string) => ({ for: id }) }));
vi.mock("@/lib/api/endpoints", () => ({ updateMe: mocks.updateMe }));
vi.mock("@/features/star-packs/offers", async (orig) => {
  const real = await orig<typeof import("@/features/star-packs/offers")>();
  const { STAR_PACKS, starSlug } = await import("@/features/star-packs/catalog");
  const deals = () => real.dealsOf({
    tier: "standard", club: "liverpool", country: "GE",
    offers: STAR_PACKS.map((pack) => ({ slug: starSlug(pack), quoteHash: "h1", standardPriceCents: 499, claimed: mocks.claimed.includes(pack.id), claimRefunded: false, priceCents: 499, coinPrice: mocks.price })),
  } as never);
  return { ...real, useStarDeals: () => ({ data: deals(), isError: false, isLoading: false, refetch: async () => { mocks.refetch(); if (mocks.stuck) await new Promise(() => {}); return { data: deals() }; } }) };
});
vi.mock("../coins/realMoney", async (orig) => ({
  ...(await orig<typeof import("../coins/realMoney")>()),
  useRealMoneyOffers: () => ({ data: { tier: "standard", offers: [] }, isSuccess: true, isError: false, refetch: vi.fn() }),
  startRealMoneyCheckout: () => { throw new Error("never for a star outfit"); },
  fetchRealMoneyPurchase: async () => mocks.purchase,
}));

const { RealMoneyShop } = await import("../coins/CoinsSection");
const { StarOutfits } = await import("@/features/star-packs/StarOutfits");
const { ApiError } = await import("@/lib/api/api");

const renderStore = () => render(<QueryClientProvider client={new QueryClient()}><RealMoneyShop><StarOutfits /></RealMoneyShop></QueryClientProvider>);
const dialog = () => document.querySelector("[data-star-window]");
const inDialog = (attribute: string) => dialog()!.querySelector<HTMLElement>(`[${attribute}]`)!;

beforeEach(() => {
  cleanup();
  vi.clearAllMocks();
  Object.assign(mocks, { params: "", stuck: false, price: 25_000, coins: 30_000, claimed: [], purchase: null });
  mocks.user = { ...mocks.user, id: "u1" };
  mocks.put.mockResolvedValue({});
  mocks.updateMe.mockImplementation(async (body: object) => body);
  mocks.buy.mockImplementation(async ({ productSlug }: { productSlug: string }) => { mocks.claimed = [productSlug.replace("s3_star_", "")]; return { receipt: { coinsSpent: mocks.price } }; });
  window.localStorage.clear();
});

const openCard = async (container: HTMLElement, id = "samba_magic") => {
  fireEvent.click(container.querySelector(`[data-star-card=${id}]`)!);
  await waitFor(() => expect(dialog()).toHaveAttribute("data-star-window", id));
};

it("sells the outfit that was opened for coins, and it can be put on in the same window", async () => {
  const { container } = renderStore();
  // One of the buyer's country, then one of their club; every one at its price in coins, never in dollars.
  expect([...container.querySelectorAll("[data-star-card]")].slice(0, 2).map((card) => card.getAttribute("data-star-card"))).toEqual(["georgian_dribbler", "curly_king"]);
  expect(container).toHaveTextContent("25,000");
  expect(container).not.toHaveTextContent("$");
  await openCard(container);
  expect(inDialog("data-star-buy")).toHaveTextContent("25,000");
  await act(async () => { fireEvent.click(inDialog("data-star-buy")); });
  expect(mocks.buy).toHaveBeenCalledTimes(1);
  expect(mocks.buy).toHaveBeenCalledWith({ productSlug: "s3_star_samba_magic", requestId: expect.any(String), maxPrice: 25_000 }, "u1");
  await waitFor(() => expect(dialog()).toHaveAttribute("data-star-state", "yours"));
  expect(inDialog("data-star-wear")).toBeEnabled();
});

it("a price that changed is shown again before anything is paid; a lost answer is asked again as the same purchase", async () => {
  mocks.buy.mockImplementationOnce(async () => { mocks.price = 20_000; throw new ApiError("changed", 409, { code: "price_changed" }); }).mockRejectedValueOnce(new ApiError("offline", 0, null));
  const { container } = renderStore();
  await openCard(container);
  const tap = () => act(async () => { fireEvent.click(inDialog("data-star-buy")); });
  await tap();
  expect(mocks.error).toHaveBeenLastCalledWith("store.priceChanged");
  await waitFor(() => expect(inDialog("data-star-buy")).toHaveTextContent("20,000"));
  await tap();
  expect(mocks.error).toHaveBeenLastCalledWith("store.purchaseFailed");
  await tap();
  const [first, second, third] = mocks.buy.mock.calls.map(([body]) => body as { requestId: string; maxPrice: number });
  expect(second).toMatchObject({ maxPrice: 20_000 });
  expect(second!.requestId).not.toBe(first!.requestId);
  expect(third).toEqual(second);
  await waitFor(() => expect(dialog()).toHaveAttribute("data-star-state", "yours"));
});

it("too dear: how far the coins go, and saving for it puts it on top until it is bought", async () => {
  mocks.coins = 18_000;
  const { container } = renderStore();
  await openCard(container);
  expect(dialog()!.querySelector("[data-star-buy]")).toBeNull();
  expect(inDialog("data-star-progress")).toHaveTextContent("18,000 / 25,000");
  expect(container.querySelector("[data-star-saving]")).toBeNull();
  fireEvent.click(inDialog("data-star-save"));
  expect(inDialog("data-star-save")).toHaveAttribute("aria-pressed", "true");
  expect(container.querySelector("[data-star-saving]")).toHaveAttribute("data-star-strip", "samba_magic");
  cleanup();
  // Next time, with the coins for it.
  mocks.coins = 25_000;
  const again = renderStore();
  fireEvent.click(again.container.querySelector("[data-star-saving]")!);
  await waitFor(() => expect(dialog()).not.toBeNull());
  await act(async () => { fireEvent.click(inDialog("data-star-buy")); });
  await waitFor(() => expect(dialog()).toHaveAttribute("data-star-state", "yours"));
  expect(again.container.querySelector("[data-star-saving]")).toBeNull();
  expect(window.localStorage.getItem("qb.starGoal.u1")).toBeNull();
});

it("the connection lost while buying: the window can still be closed", async () => {
  mocks.buy.mockRejectedValueOnce(new ApiError("offline", 0, null));
  const { container } = renderStore();
  await openCard(container);
  mocks.stuck = true;
  await act(async () => { fireEvent.click(inDialog("data-star-buy")); });
  expect(mocks.error).toHaveBeenCalledWith("store.purchaseFailed");
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
  await waitFor(() => expect(dialog()).toBeNull());
});

it("bought on another device meanwhile: it is theirs, nothing is paid twice", async () => {
  mocks.buy.mockImplementationOnce(async () => { mocks.claimed = ["samba_magic"]; throw new ApiError("owned", 409, { code: "already_owned" }); });
  const { container } = renderStore();
  await openCard(container);
  await act(async () => { fireEvent.click(inDialog("data-star-buy")); });
  await waitFor(() => expect(dialog()).toHaveAttribute("data-star-state", "yours"));
});

it("a link opens the pack's window; one already bought opens as the player's own", async () => {
  mocks.params = "offer=s3_star_curly_king";
  renderStore();
  await waitFor(() => expect(dialog()).toHaveAttribute("data-star-state", "buy"));
  expect(mocks.replace).toHaveBeenCalledWith("/store", { scroll: false });
  cleanup();
  mocks.claimed = ["curly_king"];
  renderStore();
  await waitFor(() => expect(dialog()).toHaveAttribute("data-star-state", "yours"));
});

const paid = () => {
  mocks.params = "purchase=success&session=cs_test_1";
  mocks.claimed = ["curly_king"];
  mocks.purchase = { status: "completed", productSlug: "s3_star_curly_king", productType: "chest", voided: null, quote: { kind: "chest", choice: null, items: [] }, result: { coins: 0, items: [], converted: [], totalCoins: 0 } };
};

it("back from Stripe: it is theirs, and one tap puts everything on over their own skin", async () => {
  paid();
  renderStore();
  await waitFor(() => expect(dialog()).toHaveAttribute("data-star-state", "yours"));
  await act(async () => { fireEvent.click(inDialog("data-star-shirt=\"1\"")); });
  await act(async () => { fireEvent.click(inDialog("data-star-wear")); });
  await waitFor(() => expect(dialog()).toHaveAttribute("data-star-state", "worn"));
  expect(mocks.updateMe.mock.calls[0]![0]).toEqual({ avatar_customization: { skin: "skin_male_dark", hair: "hair_star_curly_king", facialHair: "facial_star_curly_king", jersey: "jersey_star_curly_king_2", boots: "boots_star_curly_king", shorts: "shorts_team", socks: "socks_team" } });
  expect(mocks.put.mock.calls).toEqual([
    ["put", "/api/v1/zone-match/loadout", { body: { celebration: "star_curly_king", ball: "star_curly_king" }, headers: { for: "u1" } }],
    ["put", "/api/v1/profile-items/loadout", { body: { stadium: "star_curly_king" }, headers: { for: "u1" } }],
  ]);
  expect(screen.getAllByText("starPacks.playNow")[0]).toHaveAttribute("href", "/play");
});

it("when part of it does not go on, it says where to do it and can be tried again", async () => {
  paid();
  mocks.put.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error("offline"));
  renderStore();
  await waitFor(() => expect(dialog()).not.toBeNull());
  await act(async () => { fireEvent.click(inDialog("data-star-wear")); });
  await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("starPacks.notPutOn"));
  expect(dialog()).toHaveAttribute("data-star-state", "yours");
  await act(async () => { fireEvent.click(inDialog("data-star-wear")); });
  await waitFor(() => expect(dialog()).toHaveAttribute("data-star-state", "worn"));
});

it("someone else signing in meanwhile gets none of it", async () => {
  paid();
  mocks.updateMe.mockImplementation(async (body: object) => { mocks.user = { ...mocks.user, id: "u2" }; return body; });
  renderStore();
  await waitFor(() => expect(dialog()).not.toBeNull());
  await act(async () => { fireEvent.click(inDialog("data-star-wear")); });
  expect(mocks.updateMe).toHaveBeenCalledWith(expect.anything(), undefined, "u1");
  expect(mocks.put).not.toHaveBeenCalled();
});

it("two packs put on one after another: the last one is worn whole", async () => {
  const { useWearStarPack } = await import("@/features/star-packs/useWearStarPack");
  const { starPackOfSlug } = await import("@/features/star-packs/catalog");
  const { renderHook } = await import("@testing-library/react");
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
  let release = () => {};
  mocks.updateMe.mockImplementationOnce((body: object) => new Promise((resolve) => { release = () => resolve(body); }));
  const [first, second] = [renderHook(() => useWearStarPack(), { wrapper }), renderHook(() => useWearStarPack(), { wrapper })];
  const results: Promise<boolean>[] = [];
  await act(async () => { results.push(first.result.current.wear(starPackOfSlug("s3_star_samba_magic")!, 0)); await Promise.resolve(); await Promise.resolve(); });
  await act(async () => { results.push(second.result.current.wear(starPackOfSlug("s3_star_little_genius")!, 0)); release(); await Promise.all(results); });
  expect(await Promise.all(results)).toEqual([false, true]);
  expect(mocks.updateMe.mock.calls.map(([body]) => body.avatar_customization.jersey)).toEqual(["jersey_star_samba_magic_1", "jersey_star_little_genius_1"]);
  expect(mocks.put.mock.calls.map(([, , { body }]) => body)).toEqual([{ celebration: "star_little_genius", ball: "star_little_genius" }, { stadium: "star_little_genius" }]);
});
