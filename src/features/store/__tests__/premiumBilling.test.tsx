import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PremiumBanner, PremiumPreview } from "../PremiumPreview";

const post = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/client", () => ({ apiFetch: post }));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: Object.assign(() => "local-user", { getState: () => ({ user: { id: "local-user" } }) }),
}));
const empty = { active: false, state: "none", plan: null, paidUntil: null, cancelAtEnd: false };

it("posts only the selected plan and rejects a live checkout redirect", async () => {
  post.mockResolvedValueOnce({ url: "https://checkout.stripe.com/c/pay/cs_live_invalid" });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PremiumPreview membership={empty} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: /Monthly/ }));
  fireEvent.click(screen.getByText("Get Premium for $4.99"));
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(post).toHaveBeenCalledWith(
    "post",
    "/api/v1/store/premium/checkout",
    expect.objectContaining({ body: { plan: "month" } }),
  );
});

it("checks a successful return with the server and never unlocks by query parameter", async () => {
  window.history.replaceState(null, "", "/store?premium=success");
  post.mockResolvedValueOnce({ ...empty, state: "pending" });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PremiumBanner membership={empty} />
    </QueryClientProvider>,
  );
  expect(await screen.findByText(/Waiting for Stripe/)).toBeVisible();
  expect(screen.queryByText("Cancel renewal")).toBeNull();
  expect(window.location.search).toBe("");
});

it.each([false, true])("manages renewal for existing subscriptions (cancelAtEnd=%s)", async (cancelAtEnd) => {
  const membership = {
    ...empty,
    state: "active",
    active: true,
    cancelAtEnd,
    paidUntil: "2030-01-01T00:00:00Z",
  };
  post.mockResolvedValueOnce(membership);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PremiumBanner membership={membership} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByText(cancelAtEnd ? "Resume renewal" : "Cancel renewal"));
  await waitFor(() =>
    expect(post).toHaveBeenLastCalledWith(
      "post",
      "/api/v1/store/premium/renewal",
      expect.objectContaining({ body: { renew: cancelAtEnd } }),
    ),
  );
});

it("locks the billing period until a failed checkout can be retried", async () => {
  let reject!: (error: Error) => void;
  post.mockReturnValueOnce(
    new Promise((_, fail) => {
      reject = fail;
    }),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PremiumPreview membership={empty} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByText("Get Premium for $39.99"));
  const monthly = screen.getByRole("button", { name: /Monthly/ });
  expect(monthly).toBeDisabled();
  await waitFor(() => expect(screen.getByText("Opening Stripe…")).toBeDisabled());
  reject(new Error("offline"));
  await screen.findByRole("alert");
  expect(monthly).toBeEnabled();
  fireEvent.click(monthly);
  expect(screen.getByText("Get Premium for $4.99")).toBeEnabled();
});
