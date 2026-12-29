import { beforeEach, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getPartsBySlot } from "@/lib/avatars/parts";
import { forgetMaybeOwned } from "@/features/store/maybeOwned";
import { ApiError } from "@/lib/api/api";
import { AvatarPicker } from "../components/AvatarPicker";

const mocks = vi.hoisted(() => ({ buy: vi.fn(), opened: vi.fn(), purchased: vi.fn(), coins: 1_000_000 }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", setLocale: vi.fn(), t: (key: string) => key }) }));
vi.mock("@/lib/config", async (original) => ({ ...(await original<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("@/hooks/useMobile", () => ({ useIsMobile: () => false }));
vi.mock("@/components/AvatarPreview", () => ({ AvatarPreview: () => null }));
// eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
vi.mock("next/image", () => ({ default: ({ src, alt }: { src: unknown; alt?: string }) => <img src={typeof src === "string" ? src : ""} alt={alt ?? ""} /> }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/analytics/game-events", async (original) => ({ ...(await original<object>()), trackCoinItemOpened: mocks.opened, trackItemPurchased: mocks.purchased }));
vi.mock("@/features/store/coins/CoinTopUp", () => ({ CoinTopUp: () => <div data-testid="top-up" /> }));
vi.mock("@/lib/repositories/store.repo", async () => {
  const { noted } = await import("@/features/store/maybeOwned");
  return { purchaseStoreWithCoins: (body: { productSlug: string }, owner?: string) => noted(body.productSlug, mocks.buy(body, owner)) };
});
vi.mock("@/lib/queries/store.queries", () => ({
  useStoreProducts: () => ({ data: undefined }),
  useStoreWallet: () => ({ data: { coins: mocks.coins } }),
  useStoreInventory: () => ({ data: { items: [] } }),
}));

const [first, second] = getPartsBySlot("jersey").filter((part) => part.productSlug && !part.free);
const tile = (part: typeof first) => screen.getAllByRole("img").find((img) => img.getAttribute("src") === part!.asset)!.closest("button")!;

beforeEach(() => {
  forgetMaybeOwned();
  vi.clearAllMocks();
  mocks.coins = 1_000_000;
});

it("records the item that was paid for and what it cost, not the one open when the server answers", async () => {
  let answer: (value: unknown) => void = () => {};
  mocks.buy.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AvatarPicker open onOpenChange={vi.fn()} onSelect={vi.fn()} initialTab="jersey" />
    </QueryClientProvider>,
  );
  const [one, two] = [tile(first), tile(second)];
  fireEvent.click(one);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(mocks.buy).toHaveBeenCalledWith({ productSlug: first!.productSlug, maxPrice: expect.any(Number) }, undefined));
  fireEvent.click(two);
  expect(mocks.opened).toHaveBeenCalledTimes(2);
  answer({ receipt: { coinsSpent: 777 } });
  await waitFor(() => expect(mocks.purchased).toHaveBeenCalledTimes(1));
  expect(mocks.purchased).toHaveBeenCalledWith(first!.productSlug, first!.productSlug, 777);
});

it("closes the window when the same item was reopened while its purchase was on the way", async () => {
  let answer: (value: unknown) => void = () => {};
  mocks.buy.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AvatarPicker open onOpenChange={vi.fn()} onSelect={vi.fn()} initialTab="jersey" />
    </QueryClientProvider>,
  );
  const one = tile(first);
  fireEvent.click(one);
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(mocks.buy).toHaveBeenCalled());
  fireEvent.click(one);
  await act(async () => answer({}));
  await waitFor(() => expect(screen.queryByText("profile.purchase.price")).toBeNull());
});

it("bought, its answer lost: no coin offer over the lower balance, and the next try finds it owned", async () => {
  mocks.buy.mockRejectedValueOnce(new Error("network")).mockRejectedValueOnce(new ApiError("owned", 409, { code: "already_owned" }));
  const client = new QueryClient();
  const picker = () => <QueryClientProvider client={client}><AvatarPicker open onOpenChange={vi.fn()} onSelect={vi.fn()} initialTab="jersey" /></QueryClientProvider>;
  const view = render(picker());
  fireEvent.click(tile(first));
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(mocks.buy).toHaveBeenCalledTimes(1));
  mocks.coins = 10;
  view.rerender(picker());
  expect(screen.queryByTestId("top-up")).toBeNull();
  fireEvent.click(await screen.findByText("profile.purchase.confirm"));
  await waitFor(() => expect(screen.queryByText("profile.purchase.price")).toBeNull());
  expect(mocks.buy).toHaveBeenCalledTimes(2);
  expect(mocks.purchased).not.toHaveBeenCalled();
  // The list of owned items still has not come: opened again, it is not sold a second time either.
  fireEvent.click(tile(first));
  expect(await screen.findByText("profile.purchase.confirm")).toBeInTheDocument();
  expect(screen.queryByTestId("top-up")).toBeNull();
});
