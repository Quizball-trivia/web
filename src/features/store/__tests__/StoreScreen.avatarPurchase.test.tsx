import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Season 3 avatar-part coin purchases: the price shown goes up as maxPrice; already_owned / price_changed get their own
// messages; a refund's coin debt is one flat line. Invented catalogue rows only.
const mocks = vi.hoisted(() => ({
  wallet: { coins: 9_000, coinDebt: 0 } as { coins: number; coinDebt?: number },
  avatar: {} as Record<string, string>,
  owned: undefined as undefined | { items: { slug: string }[] },
  updateMe: vi.fn(async (body: Record<string, unknown>) => ({ ...body })),
  purchaseStoreWithCoins: vi.fn(),
  createStoreCheckout: vi.fn(),
  toastError: vi.fn(),
  invalidate: vi.fn(),
}));

const product = (slug: string, priceCents: number) => ({
  id: slug, slug, type: "avatar" as const, name: {}, description: {}, priceCents, currency: "coins", metadata: {}, displayAmount: priceCents,
});

vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { error: mocks.toastError, success: vi.fn(), message: vi.fn() }) }));
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn(), t: (key: string, values?: Record<string, unknown>) => (values ? `${key} ${JSON.stringify(values)}` : key) }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/store",
}));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ src, alt }: { src: unknown; alt?: string }) => <img src={typeof src === "string" ? src : ""} alt={alt ?? ""} />,
  getImageProps: ({ src, alt }: { src: string; alt: string }) => ({ props: { src, alt } }),
}));
vi.mock("@/lib/api/endpoints", () => ({ updateMe: (...args: unknown[]) => mocks.updateMe(...(args as [Record<string, unknown>])) }));
vi.mock("@/lib/repositories/store.repo", () => ({
  purchaseStoreWithCoins: (...args: unknown[]) => mocks.purchaseStoreWithCoins(...args),
  createStoreCheckout: (...args: unknown[]) => mocks.createStoreCheckout(...args),
}));
vi.mock("@/lib/auth/devUnlimited", () => ({ isUnlimitedDevEmail: () => false }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: { avatarCustomization: null }, updateStats: vi.fn() }) }));
vi.mock("@/lib/analytics/game-events", () => ({ trackAvatarPartEquipped: vi.fn(), trackItemPurchased: vi.fn(), trackPurchaseCancelled: vi.fn(), trackPurchaseModalOpened: vi.fn(), trackStoreViewed: vi.fn() }));
vi.mock("@/lib/queries/store.queries", () => ({
  useStoreProducts: () => ({ data: { items: [product("avatar_jersey_barcelona", 5_000), { ...product("ticket_pack_1", 2000), type: "ticket_pack", metadata: { tickets: 1 } }] } }),
  useStoreWallet: () => ({ data: mocks.wallet }),
  useStoreInventory: () => ({ data: mocks.owned }),
}));
vi.mock("@/stores/auth.store", () => {
  const state = { status: "anonymous", user: { id: "u1", email: "player@example.com", get avatar_customization() { return mocks.avatar; } }, setAuthenticated: vi.fn() };
  return { useAuthStore: Object.assign((selector?: (s: typeof state) => unknown) => (selector ? selector(state) : state), { getState: () => state }) };
});

const { ApiError } = await import("@/lib/api/api");
const { StoreScreen } = await import("../StoreScreen");

function renderStore(section = "jerseys") {
  window.history.replaceState(null, "", section ? `/store#${section}` : "/store");
  const client = new QueryClient();
  client.invalidateQueries = mocks.invalidate as never;
  return render(<QueryClientProvider client={client}><StoreScreen /></QueryClientProvider>);
}

async function buyBarcelona() {
  renderStore();
  fireEvent.click(screen.getByRole("button", { name: /^Barcelona — 5,000/ }));
  fireEvent.click(await screen.findByRole("button", { name: "profile.purchase.confirm" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.avatar = { skin: "skin_male_white", jersey: "jersey_green" };
  mocks.wallet = { coins: 9_000, coinDebt: 0 };
  mocks.owned = { items: [] };
});

it("ignores retired ticket packs even if the catalogue is stale, and offers no Premium", () => {
  const { container } = renderStore();
  expect(container.querySelector('[data-dressing-nav="tickets"]')).toBeNull();
  expect(screen.queryByText(/ticket|premium/i)).toBeNull();
  expect(mocks.purchaseStoreWithCoins).not.toHaveBeenCalled();
});

// Owner 12-21: Cup Draw, Shmanini packs and the Season Pass stay out of the Store until finished (their own switches).
it("lists no Cup Draw, no Shmanini packs and no Season Pass while their switches are off", () => {
  const { container } = renderStore();
  expect(container.querySelector('[data-dressing-nav="crates"]')).toBeNull();
  expect(container.querySelector('[data-dressing-nav="stickers"]')).toBeNull();
  expect(container.querySelector("[data-store-stickers]")).toBeNull();
  expect(container.querySelector("[data-season-road-entry]")).toBeNull();
  expect(screen.queryByText(/crates\.|stickers\./)).toBeNull();
  // What is sold for real money is on top of the page, never a row of the list.
  expect(container.querySelector('[data-dressing-nav="coins"]')).toBeNull();
  expect(container.querySelector('[data-store-group="kitBag"]')).not.toBeNull();
});

it("shows the groups as tabs with the first one open", () => {
  const { container } = renderStore("");
  const first = container.querySelector('[data-store-group="kitBag"]')!;
  expect(container.querySelector('[data-dressing-nav="premium"]')).toBeNull();
  expect(first).toHaveAttribute("aria-pressed", "true");
  expect(container.querySelector('[data-dressing-section="jerseys"]')).toBeVisible();
  // No star outfits for this player: their tab is not there.
  expect(container.querySelector('[data-store-group="stars"]')).toBeNull();
  // Nothing of the Toxic Cards while none are on sale.
  expect(container.querySelector('[data-store-group="toxic"]')).toBeNull();
});

it("narrows the jerseys to clubs, countries or the rest", () => {
  renderStore();
  const barcelona = () => screen.queryByRole("button", { name: /^Barcelona — 5,000/ });
  expect(barcelona()).not.toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "store.filter.countries" }));
  expect(barcelona()).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "store.filter.clubs" }));
  expect(barcelona()).not.toBeNull();
});

describe("Season 3 avatar-part purchase", () => {
  it("sends the price shown as maxPrice", async () => {
    mocks.purchaseStoreWithCoins.mockResolvedValue({ wallet: { coins: 4_000 } });
    await buyBarcelona();
    await waitFor(() => expect(mocks.purchaseStoreWithCoins).toHaveBeenCalledWith({ productSlug: "avatar_jersey_barcelona", maxPrice: 5_000 }));
  });

  it("preserves default hair when the first saved item is a frame", async () => {
    mocks.avatar = { frame: "frame_kit_colombia" };
    mocks.purchaseStoreWithCoins.mockResolvedValue({ wallet: { coins: 4_000 } });
    await buyBarcelona();
    await waitFor(() => expect(mocks.updateMe).toHaveBeenCalledWith({
      avatar_customization: expect.objectContaining({
        hair: "hair_boy_basic", frame: "frame_kit_colombia", jersey: "jersey_barcelona",
      }),
    }));
  });

  it("keeps an intentionally empty hair slot on a structured avatar", async () => {
    mocks.purchaseStoreWithCoins.mockResolvedValue({ wallet: { coins: 4_000 } });
    await buyBarcelona();
    await waitFor(() => expect(mocks.updateMe).toHaveBeenCalledWith({
      avatar_customization: { skin: "skin_male_white", jersey: "jersey_barcelona" },
    }));
  });

  it("price_changed: its own message and the products are refetched", async () => {
    mocks.purchaseStoreWithCoins.mockRejectedValue(new ApiError("The price changed", 409, { code: "price_changed", details: { price: 6_000 } }));
    await buyBarcelona();
    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith("store.priceChanged"));
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["store", "products"] });
  });

  it("already_owned: its own message", async () => {
    mocks.purchaseStoreWithCoins.mockRejectedValue(new ApiError("You already own this", 409, { code: "already_owned" }));
    await buyBarcelona();
    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith("store.alreadyOwned"));
  });
});

describe("Season 3 store coin debt", () => {
  it("shows one line when coins are owed", () => {
    mocks.wallet = { coins: 0, coinDebt: 125.5 };
    const { container } = renderStore();
    expect(container.querySelector("[data-store-coin-debt]")?.textContent).toBe('store.coinDebt {"coins":"125.5"}');
  });

  it("shows nothing with no debt or an older wallet without the field", () => {
    expect(renderStore().container.querySelector("[data-store-coin-debt]")).toBeNull();
    mocks.wallet = { coins: 10 };
    expect(renderStore().container.querySelector("[data-store-coin-debt]")).toBeNull();
  });
});

it("a shirt opened before the owned list had loaded, and theirs after all: its buy window goes", async () => {
  mocks.owned = undefined;
  mocks.wallet = { coins: 100, coinDebt: 0 };
  const client = new QueryClient();
  const page = () => <QueryClientProvider client={client}><StoreScreen /></QueryClientProvider>;
  const view = render(page());
  fireEvent.click(screen.getByRole("button", { name: /^Barcelona — 5,000/ }));
  expect(await screen.findByText(/^store.topUp.need/)).toBeInTheDocument();
  mocks.owned = { items: [{ slug: "avatar_jersey_barcelona" }] };
  view.rerender(page());
  await waitFor(() => expect(screen.queryByText(/^store.topUp.need/)).toBeNull());
});
