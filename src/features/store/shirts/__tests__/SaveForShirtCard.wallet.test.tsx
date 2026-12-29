import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

// The wallet query itself, not a stand-in: the card and the offer in it both ask for the balance.
const server = vi.hoisted(() => ({ coins: 7_000, wallet: vi.fn() }));
vi.mock("@/lib/config", async (load) => ({ ...(await load<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("@/stores/auth.store", () => {
  const state = { user: { id: "u1", favorite_club: "Liverpool", country: "GE" }, status: "authenticated" };
  return { useAuthStore: Object.assign((select: (s: unknown) => unknown) => select(state), { getState: () => state }) };
});
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/lib/repositories/store.repo", () => ({
  getStoreWallet: server.wallet,
  getStoreInventory: async () => ({ items: [] }),
  listStoreProducts: async () => ({ items: [{ id: "p", slug: "avatar_jersey_liverpool", type: "avatar", name: {}, description: {}, priceCents: 10_000, currency: "coins", metadata: {} }] }),
}));
vi.mock("@/features/store/coins/realMoney", () => ({
  formatUsd: (cents: number) => `$${cents / 100}`,
  useRealMoneyOffers: () => ({ data: { offers: [{ slug: "s3_starter_kit", claimed: false, choices: null, quote: { priceCents: 299, totalCoins: 10_000, kind: "chest", items: [], choice: null } }] }, isStale: false, isFetchedAfterMount: true, isRefetchError: false }),
}));

import { writeGoal } from "../goal";
import { SaveForShirtCard } from "../SaveForShirtCard";

const offer = () => document.querySelector("[data-coin-top-up-offer]");
const openStrip = async () => {
  await waitFor(() => expect(document.querySelector("[data-shirt-strip]")).toBeInTheDocument(), { timeout: 10_000 });
  fireEvent.click(document.querySelector("[data-shirt-strip]")!);
};

beforeEach(() => {
  localStorage.clear();
  server.coins = 7_000;
  server.wallet.mockReset().mockImplementation(async () => ({ coins: server.coins, coinDebt: 0 }));
});
afterEach(cleanup);

it("shows the offer and leaves the server alone after", async () => {
  writeGoal("u1", { partId: "jersey_liverpool", seenCoins: 6_900 });
  render(<QueryClientProvider client={new QueryClient()}><SaveForShirtCard userId="u1" paying={false} seen /></QueryClientProvider>);
  await openStrip();
  await waitFor(() => expect(offer()).toBeInTheDocument(), { timeout: 10_000 });
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(offer()).toBeInTheDocument();
  expect(server.wallet.mock.calls.length).toBeLessThanOrEqual(3);
});

it("asks for the balance again when the match has paid", async () => {
  writeGoal("u1", { partId: "jersey_liverpool", seenCoins: 6_900 });
  const client = new QueryClient();
  const card = (paying: boolean) => <QueryClientProvider client={client}><SaveForShirtCard userId="u1" paying={paying} seen /></QueryClientProvider>;
  const view = render(card(true));
  await openStrip();
  await waitFor(() => expect(screen.getAllByRole("progressbar").at(-1)).toHaveAttribute("aria-valuenow", "7000"), { timeout: 10_000 });
  expect(offer()).toBeNull();
  server.coins = 10_200;
  view.rerender(card(false));
  await waitFor(() => expect(document.querySelector("[data-shirt-get]")).toBeInTheDocument(), { timeout: 10_000 });
});
