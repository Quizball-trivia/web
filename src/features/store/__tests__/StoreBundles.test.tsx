import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import type { StoreProductDTO } from "@/lib/queries/store.queries";
import samples from "../coins/fanKitSamples.json";

// The bundles on top of the Store (owner 12-21, where the Season Pass ticket was) from the same shop as the Coins
// section, one sheet, sold once: the Fan Kit (owner 12-25), and bundles of the older kind (the Starter Kit and Season
// Set, off sale now) with invented rows.
const mocks = vi.hoisted(() => ({ fan: null as null | "full" | "uk" | "nation", claimed: false, search: "", params: "", purchase: null as unknown, broken: false, loading: false, old: false, refetchProducts: vi.fn(), checkout: vi.fn(), refetch: vi.fn(), replace: vi.fn(), toastSuccess: vi.fn() }));

const product = (slug: string, type: string, priceCents: number, metadata: unknown): StoreProductDTO => ({
  id: `${slug}-id`, slug, type: type as StoreProductDTO["type"], name: { en: slug }, description: {}, priceCents,
  currency: type === "chest" || type === "coin_pack" ? "usd" : "coins", metadata, displayAmount: 0,
});
const CATALOGUE = [
  product("s3_coins_8500", "coin_pack", 499, { season: 3, coins: 8500 }),
  product("zm_ball_moonrock", "cosmetic", 3000, { game: "zone_match", slot: "ball", itemId: "moonrock", rarity: "rare" }),
  product("zm_ball_comet", "cosmetic", 3000, { game: "zone_match", slot: "ball", itemId: "comet", rarity: "rare" }),
  product("zm_cel_orbit", "cosmetic", 5000, { game: "zone_match", slot: "celebration", itemId: "orbit", rarity: "epic" }),
  product("s3_starter_kit", "chest", 199, { season: 3, chestId: "starter_kit", coins: 5000, limit: "account", contents: [], choice: { options: ["zm_ball_moonrock", "zm_ball_comet"] } }),
  product("s3_season_set", "chest", 799, { season: 3, chestId: "season_set", coins: 3000, limit: "season", contents: [{ slug: "zm_cel_orbit", quantity: 1 }] }),
];
const KIT = product("s3_fan_kit", "chest", 499, { season: 3, chestId: "fan_kit", fanKit: true, limit: "club", coins: 10000, contents: [{ slug: "zm_cel_orbit", quantity: 1 }] });
/** The kit alone on sale, with its items priced as the store sells them. */
const fanCatalogue = () => [KIT, ...samples[mocks.fan!].contents.map((c) => ({ ...product(c.slug, c.type, c.type === "avatar" ? 10000 : 3000, { slot: c.slot, itemId: c.itemId, rarity: c.rarity }), name: c.name }))];
const quote = (productSlug: string, priceCents: number, coins: number) => ({ productSlug, priceCents, coins, totalCoins: coins, converted: [], kind: "chest", choice: null });
const offers = () => ({
  tier: "standard",
  offers: mocks.fan ? [{ ...samples[mocks.fan], claimed: mocks.claimed }] : [
    { slug: "s3_coins_8500", quote: quote("s3_coins_8500", 499, 8500), quoteHash: "p", choices: null },
    {
      slug: "s3_starter_kit", quote: quote("s3_starter_kit", 199, 5000), quoteHash: "k", limit: "account", claimed: mocks.claimed, storeValue: 8000,
      choices: ["zm_ball_moonrock", "zm_ball_comet"].map((slug) => ({ slug, quote: quote("s3_starter_kit", 199, 5000), quoteHash: `k-${slug}` })),
    },
    { slug: "s3_season_set", quote: quote("s3_season_set", 799, 3000), quoteHash: "s", limit: "season", claimed: false, storeValue: 11000, choices: null },
  ],
});

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: string, values?: Record<string, unknown>) => (values ? `${key} ${JSON.stringify(values)}` : key) }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }), usePathname: () => "/store", useSearchParams: () => new URLSearchParams(mocks.params) }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: mocks.toastSuccess, error: vi.fn(), message: vi.fn() }) }));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ src, alt }: { src: unknown; alt?: string }) => <img src={typeof src === "string" ? src : ""} alt={alt ?? ""} />,
}));
vi.mock("motion/react", () => ({
  useReducedMotion: () => true,
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: new Proxy({}, {
    get: () => (props: Record<string, unknown> & { children?: React.ReactNode }) => {
      const { children, initial, animate, exit, transition, ...rest } = props;
      void initial; void animate; void exit; void transition;
      return <div {...rest}>{children}</div>;
    },
  }),
}));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({}), useStoreProducts: () => (mocks.broken ? { data: undefined, isLoading: false, isError: true } : { data: { items: mocks.fan ? fanCatalogue() : mocks.old ? CATALOGUE.filter((p) => p.type !== "coin_pack") : CATALOGUE }, isLoading: false, refetch: mocks.refetchProducts }) }));
vi.mock("@/stores/auth.store", () => {
  const state = { status: "authenticated", user: { id: "u1" } };
  return { useAuthStore: Object.assign((selector?: (s: typeof state) => unknown) => (selector ? selector(state) : state), { getState: () => state }) };
});
vi.mock("@/features/store/search/StoreSearchProvider", () => ({ useStoreSearchQuery: () => ({ applied: mocks.search }) }));
vi.mock("../coins/ChestOpening", () => ({
  ChestOpening: ({ tier, entries, onClose }: { tier: string; entries: { line: { slug?: string } }[]; onClose: () => void }) => <div data-opened={tier} onClick={onClose}>{entries.map(({ line }) => line.slug ?? "coins").join(" ")}</div>,
}));
vi.mock("@/features/season-road/SeasonRoadBanners", () => ({ PassStrip: () => <div data-pass-strip /> }));
vi.mock("../coins/realMoney", async (orig) => ({
  ...(await orig<typeof import("../coins/realMoney")>()),
  useRealMoneyOffers: () => (mocks.loading ? { data: undefined, isSuccess: false, isError: false, refetch: vi.fn() } : mocks.broken ? { data: undefined, isSuccess: false, isError: true, refetch: vi.fn() } : { data: offers(), isSuccess: true, isError: false, refetch: mocks.refetch }),
  startRealMoneyCheckout: mocks.checkout,
  fetchRealMoneyPurchase: async () => mocks.purchase,
}));

const { CoinsSection, RealMoneyShop } = await import("../coins/CoinsSection");
const { StoreOffers } = await import("../coins/StoreBundles");

const renderStore = () => render(
  <QueryClientProvider client={new QueryClient()}>
    <RealMoneyShop><StoreOffers /></RealMoneyShop>
  </QueryClientProvider>,
);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.broken = false;
  mocks.loading = false;
  mocks.claimed = false;
  mocks.fan = null;
  mocks.search = "";
  mocks.params = "";
  mocks.old = false;
  mocks.purchase = null;
});

it("shows every real-money offer on top: both bundles with their price, then the coin packs", () => {
  const { container } = renderStore();
  const strip = container.querySelector("[data-store-bundles]")!;
  const rows = [...strip.querySelectorAll("[data-store-bundle]")];
  expect(rows.map((row) => row.getAttribute("data-store-bundle"))).toEqual(["s3_starter_kit", "s3_season_set"]);
  expect(rows[0]).toHaveTextContent("store.rm.starterKit");
  expect(rows[0]).toHaveTextContent("store.rm.onceTag");
  expect(rows[0]).toHaveTextContent("5,000");
  expect(rows[0]).toHaveTextContent("$1.99");
  expect(rows[1]).toHaveTextContent("store.rm.seasonSet");
  expect(rows[1]).toHaveTextContent("$7.99");
  const offers = container.querySelector("[data-store-offers]")!;
  expect(offers.id).toBe("coins"); // the header's coin pill (/store#coins) lands on it
  const pack = offers.querySelector('[data-store-pack="s3_coins_8500"]')!;
  expect(pack).toHaveTextContent("8,500");
  expect(pack).toHaveTextContent("$4.99");
  expect(container.querySelector("[data-store-coins]")).toBeNull();
  // The Season Pass strip stays out while the Road's switch is off (the default).
  expect(container.querySelector("[data-pass-strip]")).toBeNull();
});

it("a bundle opens the shop's one sheet, with the pick and the price", () => {
  const { container } = renderStore();
  fireEvent.click(container.querySelector('[data-store-bundle="s3_starter_kit"]')!);
  const sheet = () => document.querySelectorAll<HTMLElement>("[data-rm-confirm]");
  expect(sheet()).toHaveLength(1);
  expect(sheet()[0]!.querySelectorAll("[data-rm-pick-option]")).toHaveLength(2);
  expect(within(sheet()[0]!).getByRole("button", { name: /store\.rm\.continue · \$1\.99/ })).toBeDisabled();
  fireEvent.click(sheet()[0]!.querySelector('[data-rm-pick-option="zm_ball_comet"]')!);
  expect(sheet()).toHaveLength(1);
  expect(within(sheet()[0]!).getByRole("button", { name: /store\.rm\.continue · \$1\.99/ })).toBeEnabled();
});

it("a bundle already claimed is shown as claimed and opens nothing", () => {
  mocks.claimed = true;
  const { container } = renderStore();
  const kit = container.querySelector('[data-store-bundle="s3_starter_kit"]')!;
  expect(kit).toBeDisabled();
  expect(kit).toHaveTextContent("store.rm.claimed");
  fireEvent.click(kit);
  expect(document.querySelector("[data-rm-confirm]")).toBeNull();
  expect(container.querySelector('[data-store-bundle="s3_season_set"]')).toBeEnabled();
});

it("a coin pack opens the same sheet with its price", () => {
  const { container } = renderStore();
  fireEvent.click(container.querySelector('[data-store-pack="s3_coins_8500"]')!);
  const sheets = document.querySelectorAll<HTMLElement>('[data-rm-confirm="s3_coins_8500"]');
  expect(sheets).toHaveLength(1);
  expect(within(sheets[0]!).getByRole("button", { name: /store\.rm\.continue · \$4\.99/ })).toBeEnabled();
});

it("a link to one bundle opens its buy window once, and drops its word from the address", async () => {
  mocks.params = "offer=s3_season_set&x=1";
  renderStore();
  await waitFor(() => expect(document.querySelectorAll('[data-rm-confirm="s3_season_set"]')).toHaveLength(1));
  expect(mocks.replace).toHaveBeenCalledTimes(1);
  expect(mocks.replace).toHaveBeenCalledWith("/store?x=1", { scroll: false });
});

it("a link to a pack put on sale after this page's catalogue was loaded still opens it", async () => {
  mocks.params = "offer=s3_coins_8500";
  mocks.old = true;
  mocks.refetchProducts.mockResolvedValue({ data: { items: CATALOGUE } });
  renderStore();
  await waitFor(() => expect(document.querySelectorAll('[data-rm-confirm="s3_coins_8500"]')).toHaveLength(1));
  expect(mocks.refetchProducts).toHaveBeenCalledTimes(1);
});

it("a link to a bundle already bought, or no longer sold, opens nothing", async () => {
  mocks.params = "offer=s3_starter_kit";
  mocks.claimed = true;
  renderStore();
  await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/store", { scroll: false }));
  expect(document.querySelector("[data-rm-confirm]")).toBeNull();
});

it("steps aside while searching", () => {
  mocks.search = "ball";
  const { container } = renderStore();
  expect(container.querySelector("[data-store-offers]")).toBeNull();
});

it("outside a shop it shows nothing, and the Coins section alone still sells the bundles", () => {
  const { container } = render(<QueryClientProvider client={new QueryClient()}><StoreOffers /><CoinsSection /></QueryClientProvider>);
  expect(container.querySelector("[data-store-offers]")).toBeNull();
  expect(screen.getAllByText("store.rm.starterKit").length).toBeGreaterThan(0);
  expect(container.querySelectorAll("[data-store-bundle]")).toHaveLength(2);
});

// A Season Pass checkout opened before the Road was switched off can still come back paid: with no Road page to open
// it on, the Store says it is done and drops the return instead of confirming forever.
it("a paid Season Pass return with the Road off is acknowledged and cleared", async () => {
  mocks.params = "purchase=success&session=cs_test_pass";
  mocks.purchase = { status: "completed", productType: "chest", productSlug: "s3_season_pass", quote: { kind: "season_pass" }, result: { totalCoins: 0, coins: 0, converted: [], items: [] } };
  renderStore();
  await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalledWith("store.purchaseCompleted"));
  expect(mocks.replace).toHaveBeenCalledWith("/store", { scroll: false });
  expect(mocks.replace).not.toHaveBeenCalledWith(expect.stringContaining("/store/road"));
  expect(document.querySelector("[data-real-money-reveal]")).toBeNull();
});

it("the ball cannot change once the payment is starting, and the one sent is the one shown", () => {
  mocks.checkout.mockReturnValue(new Promise(() => {}));
  const { container } = renderStore();
  fireEvent.click(container.querySelector('[data-store-bundle="s3_starter_kit"]')!);
  const option = (slug: string) => document.querySelector<HTMLButtonElement>(`[data-rm-pick-option="${slug}"]`)!;
  fireEvent.click(option("zm_ball_comet"));
  fireEvent.click(document.querySelector("[data-rm-continue]")!);
  expect(mocks.checkout).toHaveBeenCalledWith(expect.objectContaining({ choice: "zm_ball_comet", quoteHash: "k-zm_ball_comet" }));
  expect(option("zm_ball_moonrock")).toBeDisabled();
  fireEvent.click(option("zm_ball_moonrock"));
  expect(option("zm_ball_comet")).toHaveAttribute("aria-checked", "true");
});

it("a bundle opened again shows its first picture, not the ball looked at before", () => {
  const { container } = renderStore();
  const open = () => fireEvent.click(container.querySelector('[data-store-bundle="s3_starter_kit"]')!);
  const shown = () => document.querySelector("[data-rm-look]")!.getAttribute("data-rm-look");
  open();
  const first = shown();
  fireEvent.click(document.querySelector('[data-rm-pick-option="zm_ball_comet"]')!);
  expect(shown()).toBe("zm_ball_comet");
  fireEvent.keyDown(document.querySelector("[data-rm-confirm]")!, { key: "Escape" });
  expect(document.querySelector("[data-rm-confirm]")).toBeNull();
  open();
  expect(shown()).toBe(first);
});

it("a paid bundle still opens with all its items when the catalogue and the offers fail to load", async () => {
  mocks.broken = true;
  mocks.params = "purchase=success&session=cs_test_kit";
  mocks.purchase = { status: "completed", productType: "chest", productSlug: "s3_starter_kit", quote: { kind: "chest", choice: "zm_ball_comet" }, result: { totalCoins: 5000, coins: 5000, converted: [], items: [{ slug: "zm_ball_comet" }] } };
  renderStore();
  await waitFor(() => expect(document.querySelector('[data-opened="starter_kit"]')).toHaveTextContent("coins zm_ball_comet"));
  expect(document.querySelector('[data-real-money-reveal="coins"]')).toBeNull();
});

it("after a price change the sheet shows the bundle the new quote is for", async () => {
  const { ApiError } = await import("@/lib/api/api");
  mocks.checkout.mockRejectedValueOnce(Object.assign(Object.create(ApiError.prototype), { status: 409, data: { code: "price_changed" } }));
  const fresh = offers();
  const kit = fresh.offers[1]!;
  mocks.refetch.mockResolvedValue({ data: { ...fresh, offers: [{ ...kit, quote: { ...kit.quote, priceCents: 299, coins: 3000, totalCoins: 3000 }, choices: [{ slug: "zm_ball_moonrock", quote: { ...kit.quote, priceCents: 299, coins: 3000, totalCoins: 3000 }, quoteHash: "new" }] }] } });
  const { container } = renderStore();
  fireEvent.click(container.querySelector('[data-store-bundle="s3_starter_kit"]')!);
  fireEvent.click(document.querySelector('[data-rm-pick-option="zm_ball_comet"]')!);
  fireEvent.click(document.querySelector("[data-rm-continue]")!);
  await waitFor(() => expect(document.querySelector("[data-rm-continue]")).toHaveTextContent("$2.99"));
  expect(document.querySelector('[data-rm-pick-option="zm_ball_comet"]')).toBeNull();
  expect(document.querySelector('[data-chest-line="coins"]')).toHaveTextContent('"3,000"');
  expect(document.querySelector("[data-rm-continue]")).toBeDisabled();
  fireEvent.click(document.querySelector('[data-rm-pick-option="zm_ball_moonrock"]')!);
  expect(document.querySelector("[data-rm-total]")).toHaveTextContent("3,000");
});

it("a receipt already open stays the same when the offers load again behind it", async () => {
  mocks.params = "purchase=success&session=cs_test_set";
  mocks.purchase = { status: "completed", productType: "chest", productSlug: "s3_season_set", quote: { kind: "chest", choice: null }, result: { totalCoins: 3000, coins: 3000, converted: [], items: [{ slug: "zm_cel_orbit" }] } };
  const client = new QueryClient();
  const page = () => <QueryClientProvider client={client}><RealMoneyShop><StoreOffers /></RealMoneyShop></QueryClientProvider>;
  const { rerender } = render(page());
  await waitFor(() => expect(document.querySelector("[data-opened]")).not.toBeNull());
  const opening = document.querySelector("[data-opened]");
  mocks.loading = true;
  rerender(page());
  expect(document.querySelector("[data-opened]")).toBe(opening);
});

it("while a changed price loads nothing can be paid, and a sheet left meanwhile stays closed", async () => {
  const { ApiError } = await import("@/lib/api/api");
  mocks.checkout.mockRejectedValueOnce(Object.assign(Object.create(ApiError.prototype), { status: 409, data: { code: "price_changed" } }));
  let answer = (value: unknown) => { void value; };
  mocks.refetch.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  const { container } = renderStore();
  fireEvent.click(container.querySelector('[data-store-bundle="s3_season_set"]')!);
  fireEvent.click(document.querySelector("[data-rm-continue]")!);
  await waitFor(() => expect(mocks.refetch).toHaveBeenCalled());
  expect(document.querySelector("[data-rm-continue]")).toBeDisabled();
  fireEvent.keyDown(document.querySelector("[data-rm-confirm]")!, { key: "Escape" });
  expect(document.querySelector("[data-rm-confirm]")).toBeNull();
  await act(async () => answer({ data: offers() }));
  expect(document.querySelector("[data-rm-confirm]")).toBeNull();
  fireEvent.click(container.querySelector('[data-store-pack="s3_coins_8500"]')!);
  expect(document.querySelector("[data-rm-continue]")).toBeEnabled();
});

it("a second purchase on the same page opens too", async () => {
  const set = { status: "completed", productType: "chest", productSlug: "s3_season_set", quote: { kind: "chest", choice: null }, result: { totalCoins: 3000, coins: 3000, converted: [], items: [{ slug: "zm_cel_orbit" }] } };
  mocks.params = "purchase=success&session=cs_test_one";
  mocks.purchase = set;
  const client = new QueryClient();
  const page = () => <QueryClientProvider client={client}><RealMoneyShop><StoreOffers /></RealMoneyShop></QueryClientProvider>;
  const { rerender } = render(page());
  await waitFor(() => expect(document.querySelector('[data-opened="season_set"]')).not.toBeNull());
  fireEvent.click(document.querySelector("[data-opened]")!);
  expect(document.querySelector("[data-opened]")).toBeNull();
  mocks.params = "purchase=success&session=cs_test_two";
  mocks.purchase = { ...set, productSlug: "s3_starter_kit", quote: { kind: "chest", choice: "zm_ball_comet" }, result: { ...set.result, items: [{ slug: "zm_ball_comet" }] } };
  rerender(page());
  await waitFor(() => expect(document.querySelector('[data-opened="starter_kit"]')).not.toBeNull());
});

it("a pack whose last item became the player's while he paid is said to be refunded, not opened empty", async () => {
  const { toast } = await import("sonner");
  mocks.params = "purchase=success&session=cs_test_nothing";
  mocks.purchase = { status: "completed", productType: "chest", productSlug: "s3_toxic_cards", quote: { kind: "chest", choice: null }, result: { totalCoins: 0, coins: 0, converted: [], items: [], nothingLeft: true } };
  renderStore();
  await waitFor(() => expect(toast.message).toHaveBeenCalledWith("store.rm.refunded"));
  expect(document.querySelector("[data-opened]")).toBeNull();
});

it("a paid bundle opens after a while even when the offers never answer", async () => {
  mocks.loading = true;
  mocks.params = "purchase=success&session=cs_test_slow";
  mocks.purchase = { status: "completed", productType: "chest", productSlug: "s3_starter_kit", quote: { kind: "chest", choice: "zm_ball_comet" }, result: { totalCoins: 5000, coins: 5000, converted: [], items: [{ slug: "zm_ball_comet" }] } };
  renderStore();
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
  expect(document.querySelector("[data-opened]")).toBeNull();
  const later = Date.now() + 9000;
  const clock = vi.spyOn(Date, "now").mockReturnValue(later);
  await waitFor(() => expect(document.querySelector('[data-opened="starter_kit"]')).toHaveTextContent("coins zm_ball_comet"), { timeout: 3000 });
  clock.mockRestore();
});

describe("the Fan Kit", () => {
  const card = (container: HTMLElement) => container.querySelector<HTMLButtonElement>('[data-store-bundle="s3_fan_kit"]')!;
  const shirt = (slug: string) => document.querySelector<HTMLButtonElement>(`[data-fan-shirt="${slug}"]`)!;

  it("wears the player's club and country, and says it is sold once per club", () => {
    mocks.fan = "full";
    const { container } = renderStore();
    expect(card(container)).toHaveTextContent("store.rm.fanKit");
    expect(card(container)).toHaveTextContent("Boca Juniors × Argentina");
    expect(card(container)).toHaveTextContent("store.rm.onceClubTag");
    expect(card(container).querySelector('img[src="/assets/store/crests/boca.webp"]')).not.toBeNull();
  });

  it("opens on the server's pick, and pays the quote of the versions picked", async () => {
    mocks.fan = "full";
    mocks.checkout.mockResolvedValue({ url: "#paid" });
    const { container } = renderStore();
    fireEvent.click(card(container));
    expect(shirt("avatar_jersey_boca_juniors")).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelector("[data-rm-worth]")).toHaveTextContent('{"count":"36,000"}');
    fireEvent.click(shirt("avatar_jersey_boca_juniors_retro"));
    expect(shirt("avatar_jersey_boca_juniors_retro")).toHaveAttribute("aria-pressed", "true");
    expect(shirt("avatar_jersey_argentina")).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelector("[data-rm-look]")).toHaveAttribute("data-rm-look", "avatar_jersey_boca_juniors_retro");
    expect(document.querySelector('[data-chest-line="avatar_jersey_boca_juniors"]')).toBeNull();
    fireEvent.click(document.querySelector("[data-rm-continue]")!);
    const picked = samples.full.choices!.find((c) => c.slug === "avatar_jersey_boca_juniors_retro+avatar_jersey_argentina")!;
    await waitFor(() => expect(mocks.checkout).toHaveBeenCalledWith(expect.objectContaining({ productSlug: "s3_fan_kit", choice: picked.slug, quoteHash: picked.quoteHash })));
  });

  it("a shirt the player owns is marked, and when picked said not to be given again nor counted", () => {
    mocks.fan = "uk";
    const { container } = renderStore();
    fireEvent.click(card(container));
    expect(document.querySelectorAll('[data-fan-row="all"] [data-fan-shirt]')).toHaveLength(4);
    expect(shirt("avatar_jersey_arsenal").querySelector("[data-fan-owned]")).not.toBeNull();
    expect(document.querySelector("[data-owned-note]")).toBeNull();
    expect(document.querySelector("[data-rm-worth]")).toHaveTextContent("66,000");
    fireEvent.click(shirt("avatar_jersey_arsenal"));
    expect(document.querySelector('[data-chest-line="avatar_jersey_arsenal"]')).toHaveTextContent("store.rm.fan.ownedNote");
    expect(document.querySelector("[data-rm-worth]")).toHaveTextContent("56,000");
  });

  it("without a club says nothing about once: a club set later opens another kit", () => {
    mocks.fan = "nation";
    const { container } = renderStore();
    expect(card(container)).toHaveTextContent("store.rm.fanKit");
    expect(card(container)).not.toHaveTextContent("store.rm.once");
  });

  it("can't be bought twice for one club", () => {
    mocks.fan = "full";
    mocks.claimed = true;
    const { container } = renderStore();
    expect(card(container)).toBeDisabled();
    expect(card(container)).toHaveTextContent("store.rm.claimed");
  });

  it("back from paying, opens what was bought though the player's club has changed since", async () => {
    mocks.fan = "full";
    mocks.params = "purchase=success&session=cs_test_fan";
    const bought = samples.uk.quote;
    mocks.purchase = { status: "completed", productType: "chest", productSlug: "s3_fan_kit", quote: bought, result: { coins: 10000, totalCoins: 10000, converted: [], items: bought.items } };
    renderStore();
    await waitFor(() => expect(document.querySelector('[data-opened="fan_kit"]')).toHaveTextContent(`coins ${bought.items.map((i) => i.slug).join(" ")}`));
  });
});
