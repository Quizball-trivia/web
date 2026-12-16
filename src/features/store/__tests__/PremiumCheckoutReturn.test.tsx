import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PremiumBanner } from "../PremiumPreview";
import { RankedTicketOffer } from "../tickets/RankedTicketOffer";
import type { Membership } from "../premiumBilling";

const { post, wallet } = vi.hoisted(() => ({
  post: vi.fn(),
  wallet: { premium: { active: false, state: "none", plan: null, paidUntil: null, cancelAtEnd: false } },
}));
vi.mock("@/lib/api/client", () => ({ apiFetch: post }));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({ data: wallet }) }));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: Object.assign(() => "buyer", { getState: () => ({ user: { id: "buyer" } }) }),
}));
vi.mock("@/lib/sounds/gameSounds", () => ({ isMuted: () => false, subscribeMuted: () => () => {} }));

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  post.mockReset();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

it.each([
  ["tickets", "month", "4.99"],
  ["tickets", "year", "39.99"],
  ["store", "month", "4.99"],
  ["store", "year", "39.99"],
] as const)("plays Stadium Roar once after verified %s checkout (%s)", async (source, plan, price) => {
  const assign = vi.fn();
  const url = "https://checkout.stripe.com/c/pay/cs_test_premium";
  post.mockResolvedValueOnce({ url });
  const start = render(
    <QueryClientProvider client={new QueryClient()}>
      {source === "tickets" ? (
        <RankedTicketOffer tickets={0} onClose={vi.fn()} />
      ) : (
        <PremiumBanner membership={wallet.premium} />
      )}
    </QueryClientProvider>,
  );
  fireEvent.click(
    screen.getByRole("button", { name: source === "tickets" ? /^Get Premium$/ : /View plans/ }),
  );
  if (plan === "month") fireEvent.click(screen.getByRole("button", { name: /Monthly/ }));
  vi.stubGlobal("location", { ...window.location, assign });
  fireEvent.click(screen.getByText("Get Premium for $" + price));
  await waitFor(() => expect(assign).toHaveBeenCalledWith(url));
  expect(post).toHaveBeenCalledWith(
    "post",
    "/api/v1/store/premium/checkout",
    expect.objectContaining({ body: { plan } }),
  );
  start.unmount();
  vi.unstubAllGlobals();

  window.history.replaceState(null, "", "/store?premium=success");
  const pending = { ...wallet.premium, plan, state: "pending" };
  post.mockResolvedValueOnce(pending);
  const client = new QueryClient();
  const store = (membership: Membership) => (
    <QueryClientProvider client={client}>
      <PremiumBanner membership={membership} />
    </QueryClientProvider>
  );
  const back = render(store(pending));
  expect(await screen.findByText(/Waiting for Stripe/)).toBeVisible();
  expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  const active = { ...pending, active: true, state: "active", paidUntil: "2030-01-01" };
  back.rerender(store(active));
  expect(await screen.findByText("Premium unlocked!")).toBeVisible();
  expect(document.querySelector("audio")).toHaveAttribute("src", "/sounds/premium-stadium-roar.mp3");
  await waitFor(() => expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce());
  fireEvent.click(screen.getByText("Continue"));
  back.unmount();
  render(store(active));
  expect(screen.queryByText("Premium unlocked!")).toBeNull();
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
});

it("discards a canceled checkout without playing the unlock sound", async () => {
  window.history.replaceState(null, "", "/store?premium=cancelled");
  sessionStorage.setItem("qb:premium-return:buyer", "year:" + Date.now());
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PremiumBanner membership={wallet.premium} />
    </QueryClientProvider>,
  );
  expect(await screen.findByText(/Checkout canceled/)).toBeVisible();
  expect(sessionStorage.getItem("qb:premium-return:buyer")).toBeNull();
  expect(screen.queryByText("Premium unlocked!")).toBeNull();
  expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
});
