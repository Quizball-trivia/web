import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StoreScreen } from "../StoreScreen";

// Season 3 off (production today): the store must render as before Season 3, minus the removed ranked tickets.
const mocks = vi.hoisted(() => ({
  wallet: { coins: 2_890 },
  updateMe: vi.fn(async (body: Record<string, unknown>) => ({ ...body })),
  purchaseStoreWithCoins: vi.fn(),
  createStoreCheckout: vi.fn(),
  setAuthenticated: vi.fn(),
  updateStats: vi.fn(),
}));

const product = (slug: string, priceCents: number) => ({
  id: slug, slug, type: "avatar" as const, name: {}, description: {}, priceCents, currency: "coins", metadata: {}, displayAmount: priceCents,
});

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", setLocale: vi.fn(), t: (key: string) => key }) }));
vi.mock("motion/react", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: new Proxy({}, {
    get: () => (props: Record<string, unknown> & { children?: React.ReactNode }) => {
      const { children, initial, animate, exit, transition, whileHover, whileTap, ...rest } = props;
      void initial; void animate; void exit; void transition; void whileHover; void whileTap;
      return <div {...rest}>{children}</div>;
    },
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/store",
}));
// eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
vi.mock("next/image", () => ({ default: ({ src, alt }: { src: unknown; alt?: string }) => <img src={typeof src === "string" ? src : ""} alt={alt ?? ""} /> }));
vi.mock("@/lib/api/endpoints", () => ({ updateMe: (...args: unknown[]) => mocks.updateMe(...(args as [Record<string, unknown>])) }));
vi.mock("@/lib/repositories/store.repo", () => ({
  purchaseStoreWithCoins: (...args: unknown[]) => mocks.purchaseStoreWithCoins(...args),
  createStoreCheckout: (...args: unknown[]) => mocks.createStoreCheckout(...args),
}));
vi.mock("@/lib/auth/devUnlimited", () => ({ isUnlimitedDevEmail: () => false }));
vi.mock("@/contexts/PlayerContext", () => ({
  usePlayer: () => ({ player: { avatarCustomization: null }, updateStats: mocks.updateStats }),
}));
vi.mock("@/lib/analytics/game-events", () => ({ trackAvatarPartEquipped: vi.fn(), trackItemPurchased: vi.fn(), trackPurchaseCancelled: vi.fn(), trackPurchaseModalOpened: vi.fn(), trackStoreViewed: vi.fn(),  }));
vi.mock("@/lib/queries/store.queries", () => ({
  useStoreProducts: () => ({ data: { items: [
    product("avatar_jersey_real", 5_000),
    { ...product("ticket_pack_1", 300), type: "ticket_pack", metadata: { tickets: 1 } },
  ] } }),
  useStoreWallet: () => ({ data: mocks.wallet }),
  useStoreInventory: () => ({ data: { items: [{ inventoryId: "i1", productId: "avatar_jersey_real", slug: "avatar_jersey_real", type: "avatar", name: {}, description: {}, metadata: {}, quantity: 1, acquiredAt: "2026-06-09" }] } }),
}));
vi.mock("@/stores/auth.store", () => {
  const state = {
    user: { id: "u1", email: "player@example.com", avatar_customization: { skin: "skin_male_white", jersey: "jersey_green" } },
    setAuthenticated: mocks.setAuthenticated,
  };
  return { useAuthStore: (selector?: (s: typeof state) => unknown) => (selector ? selector(state) : state) };
});

const SEASON_3 = process.env.NEXT_PUBLIC_SEASON_3 === "1";

function renderStore() {
  return render(<QueryClientProvider client={new QueryClient()}><StoreScreen /></QueryClientProvider>);
}

describe.runIf(!SEASON_3)("StoreScreen with Season 3 off (the legacy store)", () => {
  it("opens with the jerseys and never renders a ticket pack, even if an old backend still lists one", () => {
    renderStore();
    const titles = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(titles[0]).toBe("store.jerseysTitle");
    expect(screen.queryByText(/ticket/i)).toBeNull();
  });

  it("has none of Season 3: no search, Road strip, real-money section, kit, rarity dots or afford greying", () => {
    const { container } = renderStore();
    expect(container.querySelector("[data-store-search-slot]")).toBeNull();
    expect(container.querySelector("[data-season-road-entry]")).toBeNull();
    expect(container.querySelector("#coins, #kit, #balls, #frames")).toBeNull();
    expect(container.querySelector("[data-rarity-dot]")).toBeNull();
    expect(container.querySelector("[data-coins-short]")).toBeNull();
    expect(container.querySelector("[style*='--coins'], [style*='--price']")).toBeNull();
    expect(within(container).queryByText("store.kitTitle")).toBeNull();
  });
});
