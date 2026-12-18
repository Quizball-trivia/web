import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CoinsSection } from "../coins/CoinsSection";
import { DevicePremium, DevicePurchases } from "../nativeBilling";

vi.hoisted(() => vi.stubEnv("NEXT_PUBLIC_NATIVE_APP", "1"));
afterAll(() => vi.unstubAllEnvs());
const bridge = vi.hoisted(() => ({ send: vi.fn(), refreshProducts: vi.fn(), refreshOffers: vi.fn() }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}), usePathname: () => "/store", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/features/season-road/flag", () => ({ SEASON_ROAD_ENABLED: false }));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) => selector({ status: "authenticated", user: { id: "buyer" } }),
}));
vi.mock("@/lib/queries/store.queries", () => ({
  useStoreWallet: () => ({ data: { coins: 8500 } }),
  useStoreProducts: () => ({
    data: { items: ["mapped", "web-only", "missing-quote"].map((slug) => ({
      slug, type: "coin_pack", priceCents: 499, metadata: { season: 3, coins: 1000 },
    })) },
    refetch: bridge.refreshProducts,
  }),
}));
vi.mock("../coins/realMoney", async (orig) => ({
  ...(await orig<typeof import("../coins/realMoney")>()),
  useRealMoneyOffers: () => ({
    data: { offers: [{ slug: "mapped" }, { slug: "web-only" }] }, refetch: bridge.refreshOffers,
  }),
}));

function show(provider?: "ios" | "android") {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DevicePurchases>
        <DevicePremium membership={provider ? { provider, active: true, state: "active", plan: null, paidUntil: "2027-01-03", cancelAtEnd: false } : undefined} />
        <CoinsSection />
      </DevicePurchases>
    </QueryClientProvider>,
  );
}

describe("phone purchases", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("quizball", { platform: "ios", send: bridge.send });
    bridge.send.mockImplementation(({ id }) => {
      window.dispatchEvent(new CustomEvent("quizball-billing", { detail: { id, data: { products: [], canRestore: false } } }));
    });
    return () => { vi.unstubAllGlobals(); };
  });

  it("shows the wallet with a retry, then only native prices with matching server offers", async () => {
    show();
    await screen.findByText("deviceStore.topUpsUnavailable");
    expect(screen.getByText("8,500")).toBeTruthy();
    expect(screen.queryByText("store.rm.subtitle")).toBeNull();
    expect(document.querySelector("[data-rm-buy]")).toBeNull();
    bridge.send.mockImplementationOnce(({ id }) => {
      const products = [{ slug: "mapped", price: "€3.99" }, { slug: "missing-quote", price: "€1.99" }];
      window.dispatchEvent(new CustomEvent("quizball-billing", { detail: { id, data: { products, canRestore: true } } }));
    });
    fireEvent.click(screen.getByRole("button", { name: "common.tryAgain" }));
    await screen.findByRole("button", { name: "€3.99" });
    expect(document.querySelectorAll("[data-rm-buy]")).toHaveLength(1);
    expect(screen.queryByText("store.rm.subtitle")).toBeNull();
    expect(bridge.refreshOffers).toHaveBeenCalledOnce();
    expect(bridge.refreshProducts).toHaveBeenCalledOnce();
  });

  it("keeps management accessible to a subscriber when new sales are disabled", async () => {
    show("ios");
    await screen.findByText("deviceStore.topUpsUnavailable");
    fireEvent.click(screen.getByRole("button", { name: "deviceStore.manage" }));
    expect(bridge.send).toHaveBeenCalledWith(expect.objectContaining({ action: "manage" }));
  });

  it("sends subscribers on another platform to the original provider", async () => {
    show("android");
    await screen.findByText("deviceStore.topUpsUnavailable");
    expect(screen.getByText("deviceStore.original")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "deviceStore.manage" })).toBeNull();
  });
});
