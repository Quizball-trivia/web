import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, expect, it, vi } from "vitest";
import type { Membership } from "../premiumBilling";
import { StoreScreen } from "../StoreScreen";

const wallet = vi.hoisted(() => ({ coins: 500, premium: undefined as Membership | undefined }));
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("@/lib/queries/store.queries", () => ({
  useStoreWallet: () => ({ data: wallet }),
  useStoreProducts: () => ({ data: { items: [] } }),
  useStoreInventory: () => ({ data: { items: [] } }),
}));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: { avatarCustomization: null } }) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/store",
}));
vi.mock("../season-road/SeasonPassRow", () => ({ SeasonPassRow: () => <div>Season Pass</div> }));

// Load the real lazy module before the first query so CI transform time doesn't
// consume the UI assertion timeout. StoreScreen still decides whether to show it.
beforeAll(async () => {
  await import("../PremiumStoreOffer");
});

const offer: Membership = {
  mode: "test", checkoutEnabled: true, active: false, state: "none", plan: null, paidUntil: null, cancelAtEnd: false,
};

function renderStore(premium?: Membership) {
  wallet.premium = premium;
  return render(<QueryClientProvider client={new QueryClient()}><StoreScreen /></QueryClientProvider>);
}

it("opens Stripe test plans from the Season 3 store when the wallet enables them", async () => {
  renderStore(offer);
  fireEvent.click(await screen.findByText("View plans"));
  expect(screen.getByText(/Stripe test mode/)).toBeVisible();
  expect(screen.getByText("Get Premium for $39.99")).toBeVisible();
  fireEvent.click(screen.getByText("Monthly"));
  expect(screen.getByText("Get Premium for $4.99")).toBeVisible();
});

it("keeps the Season Pass without showing a demo when the wallet omits Premium", async () => {
  renderStore();
  expect(await screen.findByText("Season Pass")).toBeVisible();
  expect(screen.queryByText("View plans")).toBeNull();
});

it("keeps subscription management in the store when new sales are disabled", async () => {
  renderStore({ ...offer, mode: "live", checkoutEnabled: false, active: true, state: "active", plan: "year", paidUntil: "2030-01-01" });
  expect(await screen.findByText("Cancel renewal")).toBeVisible();
  expect(screen.queryByText("View plans")).toBeNull();
});
