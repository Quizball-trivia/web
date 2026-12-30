import { beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// The Star Packs through the shop: the shelf, the window, the checkout with the quote that was shown, the way back from
// Stripe, and putting the look on.
const mocks = vi.hoisted(() => ({
  params: "", cents: 499, hash: "h1", claimed: [] as string[], purchase: null as unknown,
  checkout: vi.fn(), refetch: vi.fn(), replace: vi.fn(), error: vi.fn(), user: { id: "u1", avatar_customization: { skin: "skin_male_dark", hair: "hair_boy_basic", glasses: "glasses_round" } }, put: vi.fn(), updateMe: vi.fn(), assign: vi.fn(),
}));

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string, values?: Record<string, unknown>) => (values ? `${key} ${Object.values(values).join(" ")}` : key) }) }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ updateStats: vi.fn() }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }), usePathname: () => "/store", useSearchParams: () => new URLSearchParams(mocks.params) }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: mocks.error, message: vi.fn() }) }));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({}), useStoreInventory: () => ({}), useStoreProducts: () => ({ data: { items: [] }, isLoading: false, refetch: vi.fn() }) }));
vi.mock("@/stores/auth.store", () => {
  const state = { status: "authenticated", get user() { return mocks.user; }, setAuthenticated: vi.fn() };
  return { useAuthStore: Object.assign((selector?: (s: typeof state) => unknown) => (selector ? selector(state) : state), { getState: () => state }) };
});
vi.mock("@/features/store/search/StoreSearchProvider", () => ({ useStoreSearchQuery: () => ({ applied: "" }) }));
vi.mock("@/lib/api/client", async (orig) => ({ ...(await orig<typeof import("@/lib/api/client")>()), apiFetch: mocks.put }));
vi.mock("@/lib/auth/expectedUser", async (orig) => ({ ...(await orig<typeof import("@/lib/auth/expectedUser")>()), expectedUserHeaders: (id: string) => ({ for: id }) }));
vi.mock("@/lib/api/endpoints", () => ({ updateMe: mocks.updateMe }));
vi.mock("@/features/star-packs/offers", async (orig) => {
  const real = await orig<typeof import("@/features/star-packs/offers")>();
  const { STAR_PACKS, starSlug } = await import("@/features/star-packs/catalog");
  const deals = () => real.dealsOf({
    tier: "standard", club: "liverpool", country: "GE",
    offers: STAR_PACKS.map((pack) => ({ slug: starSlug(pack), quoteHash: mocks.hash, standardPriceCents: 499, claimed: mocks.claimed.includes(pack.id), claimRefunded: false, priceCents: mocks.cents })),
  } as never);
  return { ...real, useStarDeals: () => ({ data: deals(), isError: false, isPending: false, refetch: async () => { mocks.refetch(); return { data: deals() }; } }) };
});
vi.mock("../coins/realMoney", async (orig) => ({
  ...(await orig<typeof import("../coins/realMoney")>()),
  useRealMoneyOffers: () => ({ data: { tier: "standard", offers: [] }, isSuccess: true, isError: false, refetch: vi.fn() }),
  startRealMoneyCheckout: mocks.checkout,
  fetchRealMoneyPurchase: async () => mocks.purchase,
}));

const { RealMoneyShop } = await import("../coins/CoinsSection");
const { StoreOffers } = await import("../coins/StoreBundles");
const { ApiError } = await import("@/lib/api/api");

const renderStore = () => render(<QueryClientProvider client={new QueryClient()}><RealMoneyShop><StoreOffers /></RealMoneyShop></QueryClientProvider>);
const dialog = () => document.querySelector("[data-star-window]");
const inDialog = (attribute: string) => dialog()!.querySelector<HTMLElement>(`[${attribute}]`)!;

beforeEach(() => {
  cleanup();
  vi.clearAllMocks();
  Object.assign(mocks, { params: "", cents: 499, hash: "h1", claimed: [], purchase: null });
  mocks.user = { ...mocks.user, id: "u1" };
  mocks.put.mockResolvedValue({});
  mocks.updateMe.mockImplementation(async (body: object) => body);
  vi.stubGlobal("location", { ...window.location, assign: mocks.assign });
});

it("sells the pack that was opened, at the price and quote shown", async () => {
  mocks.checkout.mockResolvedValue({ url: "https://stripe.test/pay" });
  const { container } = renderStore();
  // The buyer's club first.
  expect(container.querySelector("[data-star-week]")).toHaveAttribute("data-star-week", "curly_king");
  fireEvent.click(container.querySelector("[data-star-card=samba_magic]")!);
  await waitFor(() => expect(dialog()).toHaveAttribute("data-star-window", "samba_magic"));
  expect(dialog()).toHaveTextContent("$4.99");
  await act(async () => { fireEvent.click(inDialog("data-star-buy")); });
  expect(mocks.checkout).toHaveBeenCalledTimes(1);
  expect(mocks.checkout).toHaveBeenCalledWith(expect.objectContaining({ productSlug: "s3_star_samba_magic", quoteHash: "h1", standard: false, expectedUser: "u1" }));
  expect(mocks.assign).toHaveBeenCalledWith("https://stripe.test/pay");
});

it("a price that changed is shown again before anything is paid", async () => {
  mocks.checkout.mockImplementationOnce(async () => { Object.assign(mocks, { cents: 299, hash: "h2" }); throw new ApiError("changed", 409, { code: "price_changed" }); }).mockResolvedValue({ url: "https://stripe.test/pay" });
  const { container } = renderStore();
  fireEvent.click(container.querySelector("[data-star-card=samba_magic]")!);
  await waitFor(() => expect(dialog()).not.toBeNull());
  await act(async () => { fireEvent.click(inDialog("data-star-buy")); });
  await waitFor(() => expect(dialog()).toHaveTextContent("$2.99"));
  expect(mocks.assign).not.toHaveBeenCalled();
  await act(async () => { fireEvent.click(inDialog("data-star-buy")); });
  expect(mocks.checkout).toHaveBeenLastCalledWith(expect.objectContaining({ quoteHash: "h2" }));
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

it("back with the browser's own button: the sheet is gone and can be opened again", async () => {
  mocks.checkout.mockResolvedValue({ url: "https://stripe.test/pay" });
  const { container } = renderStore();
  fireEvent.click(container.querySelector("[data-star-card=samba_magic]")!);
  await waitFor(() => expect(dialog()).not.toBeNull());
  await act(async () => { fireEvent.click(inDialog("data-star-buy")); });
  expect(inDialog("data-star-buy")).toBeDisabled();
  await act(async () => { window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true })); });
  expect(dialog()).toBeNull();
  fireEvent.click(container.querySelector("[data-star-card=samba_magic]")!);
  await waitFor(() => expect(inDialog("data-star-buy")).toBeEnabled());
});
