import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("@/lib/api/api", () => ({ api, ApiError: class ApiError extends Error { status = 0; data: unknown = null; } }));
const realMoney = vi.hoisted(() => ({ startRealMoneyCheckout: vi.fn(), fetchRealMoneyPurchase: vi.fn() }));
vi.mock("@/features/store/coins/realMoney", () => realMoney);
const native = vi.hoisted(() => ({ active: false, buy: vi.fn() }));
vi.mock("@/features/store/nativeBilling", () => ({
  get nativeStore() { return native.active; },
  buyNative: native.buy,
}));
const auth = vi.hoisted(() => ({ status: "authenticated", user: { id: "buyer" } }));
vi.mock("@/stores/auth.store", () => {
  const state = auth;
  const useAuthStore = Object.assign((select: (s: typeof state) => unknown) => select(state), { getState: () => state });
  return { useAuthStore };
});

const { useAuctionPackCheckout, refundOutcome } = await import("../useAuctionPackCheckout");

/** Invented packs. */
const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;

describe("useAuctionPackCheckout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    native.active = false;
    auth.user.id = "buyer";
    vi.spyOn(window, "open").mockReturnValue({ close: vi.fn(), location: { href: "" }, opener: null } as never);
  });

  describe("device billing", () => {
    beforeEach(() => {
      native.active = true;
      api.GET.mockResolvedValue({ offers: [{ slug: "auction_pack_legends", packs: ["legends"], quoteHash: "h" }] });
    });

    async function buyPack() {
      const handlers = { onUnlocked: vi.fn(), onFailure: vi.fn() };
      const { result } = renderHook(() => useAuctionPackCheckout(handlers), { wrapper });
      await act(async () => { await result.current.buy("auction_pack_legends", { packs: ["legends"] }); });
      expect(window.open).not.toHaveBeenCalled();
      expect(realMoney.startRealMoneyCheckout).not.toHaveBeenCalled();
      expect(native.buy).toHaveBeenCalledWith("auction_pack_legends", "h");
      expect(result.current.paying).toBe(false);
      return handlers;
    }

    it("unlocks the quoted pack after confirmation", async () => {
      native.buy.mockResolvedValueOnce({ purchaseId: "receipt" });
      const handlers = await buyPack();
      expect(handlers.onUnlocked).toHaveBeenCalledWith(["legends"], "receipt");
      expect(handlers.onFailure).not.toHaveBeenCalled();
    });

    it.each(["timeout", "no receipt"])("keeps the payment unconfirmed on %s", async (reason) => {
      if (reason === "timeout") native.buy.mockRejectedValueOnce(Error("bridge timeout"));
      else native.buy.mockResolvedValueOnce({});
      const handlers = await buyPack();
      expect(handlers.onFailure).toHaveBeenCalledWith("timeout");
      expect(handlers.onUnlocked).not.toHaveBeenCalled();
    });

    it("does not show the previous buyer's result after a switch", async () => {
      native.buy.mockImplementationOnce(async () => {
        auth.user.id = "another";
        return { purchaseId: "receipt" };
      });
      const handlers = await buyPack();
      expect(handlers.onUnlocked).not.toHaveBeenCalled();
      expect(handlers.onFailure).not.toHaveBeenCalled();
    });
  });

  it("the bundle lost a pack since the sheet opened: nothing is bought, the buyer is asked to look again", async () => {
    api.GET.mockResolvedValue({ held: [], offers: [{ slug: "auction_pack_all", packs: ["small-cup"], quoteHash: "h" }] });
    const onFailure = vi.fn();
    const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked: vi.fn(), onFailure }), { wrapper });
    await act(async () => { await result.current.buy("auction_pack_all", { packs: ["small-cup", "legends"], priceCents: 499 }); });
    expect(realMoney.startRealMoneyCheckout).not.toHaveBeenCalled();
    expect(onFailure).toHaveBeenCalledWith("changed");
  });

  it("the offer is what the sheet showed: checkout starts with its quote", async () => {
    api.GET.mockResolvedValue({ held: [], offers: [{ slug: "auction_pack_all", packs: ["legends", "small-cup"], quoteHash: "h", quote: { priceCents: 499 } }] });
    realMoney.startRealMoneyCheckout.mockResolvedValue({ url: "https://checkout.example/c/cs_1", sessionId: "cs_1" });
    realMoney.fetchRealMoneyPurchase.mockResolvedValue({ status: "pending" });
    const onFailure = vi.fn();
    const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked: vi.fn(), onFailure }), { wrapper });
    await act(async () => { await result.current.buy("auction_pack_all", { packs: ["small-cup", "legends"], priceCents: 499 }); });
    expect(realMoney.startRealMoneyCheckout).toHaveBeenCalledWith(expect.objectContaining({ productSlug: "auction_pack_all", quoteHash: "h" }));
    expect(onFailure).not.toHaveBeenCalled();
    expect(result.current.paying).toBe(true);
  });

  it("a stalled quote refresh cannot replace a checkout first seen after Buy", async () => {
    const client = new QueryClient();
    client.setQueryData(["auction", "packs", "mine", "buyer"], { openCheckouts: ["previous"] });
    api.GET.mockResolvedValue({ openCheckouts: ["previous", "newer"], offers: [{ slug: "auction_pack_legends", packs: ["legends"], quoteHash: "h" }] });
    realMoney.startRealMoneyCheckout.mockResolvedValue({ url: "https://checkout.example/c/cs_4", sessionId: "cs_4" });
    realMoney.fetchRealMoneyPurchase.mockResolvedValue({ status: "pending" });
    const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked: vi.fn(), onFailure: vi.fn() }), {
      wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
    await act(async () => { await result.current.buy("auction_pack_legends", { packs: ["legends"] }); });
    expect(realMoney.startRealMoneyCheckout).toHaveBeenCalledWith(expect.objectContaining({ replaces: ["previous"] }));
  });

  it.each([
    [{ result: { packs: ["legends"], redundantOf: "original" } }, "refunded"],
    [{ result: { packs: ["legends"], duplicateOf: "original" } }, "refunded"],
    [{ reversalOpen: true }, "refundPending"],
    [{ voided: { reason: "tier_mismatch" } }, "failed"],
  ] as const)("does not announce a new unlock for %j", async (overrides, reason) => {
    api.GET.mockResolvedValue({ offers: [{ slug: "auction_pack_legends", packs: ["legends"], quoteHash: "h" }] });
    realMoney.startRealMoneyCheckout.mockResolvedValue({ url: "https://checkout.example/c/cs_5", sessionId: "cs_5" });
    realMoney.fetchRealMoneyPurchase.mockResolvedValue({ status: "completed", result: { packs: ["legends"] }, ...overrides });
    const onFailure = vi.fn();
    const onUnlocked = vi.fn();
    const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked, onFailure }), { wrapper });
    await act(async () => { await result.current.buy("auction_pack_legends", { packs: ["legends"] }); });
    await vi.waitFor(() => expect(onFailure).toHaveBeenCalledWith(reason));
    expect(onUnlocked).not.toHaveBeenCalled();
  });

  it("does not reveal the previous buyer's pack after switching accounts in a hidden tab", async () => {
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    try {
      api.GET.mockResolvedValue({ offers: [{ slug: "auction_pack_legends", packs: ["legends"], quoteHash: "h" }] });
      realMoney.startRealMoneyCheckout.mockResolvedValue({ url: "https://checkout.example/c/cs_6", sessionId: "cs_6" });
      realMoney.fetchRealMoneyPurchase.mockResolvedValue({ status: "completed", result: { packs: ["legends"] } });
      const onUnlocked = vi.fn();
      const client = new QueryClient();
      const { result, rerender } = renderHook(() => useAuctionPackCheckout({ onUnlocked, onFailure: vi.fn() }), {
        wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
      });
      await act(async () => { await result.current.buy("auction_pack_legends", { packs: ["legends"] }); });
      await vi.waitFor(() => expect(client.getQueryData(["auction", "packs", "purchase", "buyer", "cs_6"])).toMatchObject({ status: "completed" }));
      auth.user.id = "another";
      rerender();
      visibility.mockReturnValue("visible");
      act(() => { document.dispatchEvent(new Event("visibilitychange")); });
      expect(result.current.paying).toBe(false);
      expect(onUnlocked).not.toHaveBeenCalled();
    } finally {
      auth.user.id = "buyer";
      visibility.mockRestore();
    }
  });

  it("the price moved since the sheet opened: nothing is bought", async () => {
    api.GET.mockResolvedValue({ held: [], offers: [{ slug: "auction_pack_all", packs: ["legends", "small-cup"], quoteHash: "h", quote: { priceCents: 599 } }] });
    const onFailure = vi.fn();
    const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked: vi.fn(), onFailure }), { wrapper });
    await act(async () => { await result.current.buy("auction_pack_all", { packs: ["small-cup", "legends"], priceCents: 499 }); });
    expect(realMoney.startRealMoneyCheckout).not.toHaveBeenCalled();
    expect(onFailure).toHaveBeenCalledWith("changed");
  });

  it("paid but every pack was already held: told the payment is refunded, not that nothing was charged", async () => {
    api.GET.mockResolvedValue({ held: [], offers: [{ slug: "auction_pack_legends", packs: ["legends"], quoteHash: "h" }] });
    realMoney.startRealMoneyCheckout.mockResolvedValue({ url: "https://checkout.example/c/cs_3", sessionId: "cs_3" });
    realMoney.fetchRealMoneyPurchase.mockResolvedValue({ status: "completed", result: { packs: [], nothingLeft: true }, voided: null });
    const onFailure = vi.fn();
    const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked: vi.fn(), onFailure }), { wrapper });
    await act(async () => { await result.current.buy("auction_pack_legends", { packs: ["legends"] }); });
    await vi.waitFor(() => expect(onFailure).toHaveBeenCalledWith("refunded"));
  });

  it("opening the checkout hangs: the buyer is freed after 20 s, and Buy again asks afresh", async () => {
    vi.useFakeTimers();
    try {
      api.GET.mockReturnValueOnce(new Promise(() => undefined));
      api.GET.mockResolvedValueOnce({ held: [], offers: [] });
      const onFailure = vi.fn();
      const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked: vi.fn(), onFailure }), { wrapper });
      let first: Promise<void> = Promise.resolve();
      act(() => { first = result.current.buy("auction_pack_legends", { packs: ["legends"] }); });
      await act(async () => { await vi.advanceTimersByTimeAsync(20_000); await first; });
      expect(onFailure).toHaveBeenCalledWith("failed");
      expect(result.current.starting).toBe(false);
      await act(async () => { await result.current.buy("auction_pack_legends", { packs: ["legends"] }); });
      expect(api.GET).toHaveBeenCalledTimes(2);
      expect(onFailure).toHaveBeenLastCalledWith("changed");
    } finally {
      vi.useRealTimers();
    }
  });

  it("not on sale and every pack already held: told they own it", async () => {
    api.GET.mockResolvedValue({ held: ["legends"], offers: [] });
    const onFailure = vi.fn();
    const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked: vi.fn(), onFailure }), { wrapper });
    await act(async () => { await result.current.buy("auction_pack_legends", { packs: ["legends"] }); });
    expect(onFailure).toHaveBeenCalledWith("owned");
  });

  it("not on sale while a refund for it is still open: told to wait for the refund, not that they own it", async () => {
    api.GET.mockResolvedValue({ held: [], onHold: ["legends"], offers: [] });
    const onFailure = vi.fn();
    const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked: vi.fn(), onFailure }), { wrapper });
    await act(async () => { await result.current.buy("auction_pack_legends", { packs: ["legends"] }); });
    expect(realMoney.startRealMoneyCheckout).not.toHaveBeenCalled();
    expect(onFailure).toHaveBeenCalledWith("refundPending");
  });

  it("the server refuses the checkout because a refund is open: told to wait for the refund", async () => {
    const { ApiError } = await import("@/lib/api/api");
    api.GET.mockResolvedValue({ held: [], offers: [{ slug: "auction_pack_legends", packs: ["legends"], quoteHash: "h" }] });
    const refused = Object.assign(new (ApiError as unknown as new (message: string) => Error)("refund open"), { status: 409, data: { code: "reversal_pending" } });
    realMoney.startRealMoneyCheckout.mockRejectedValue(refused);
    const onFailure = vi.fn();
    const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked: vi.fn(), onFailure }), { wrapper });
    await act(async () => { await result.current.buy("auction_pack_legends", { packs: ["legends"] }); });
    expect(onFailure).toHaveBeenCalledWith("refundPending");
  });

  it("an offer without a price is treated as changed, never bought blind", async () => {
    api.GET.mockResolvedValue({ held: [], offers: [{ slug: "auction_pack_legends", packs: ["legends"], quoteHash: "h" }] });
    const onFailure = vi.fn();
    const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked: vi.fn(), onFailure }), { wrapper });
    await act(async () => { await result.current.buy("auction_pack_legends", { packs: ["legends"], priceCents: 99 }); });
    expect(realMoney.startRealMoneyCheckout).not.toHaveBeenCalled();
    expect(onFailure).toHaveBeenCalledWith("changed");
  });

  it("a replaced checkout (failed) stops the waiting and says the payment didn't go through", async () => {
    api.GET.mockResolvedValue({ held: [], offers: [{ slug: "auction_pack_legends", packs: ["legends"], quoteHash: "h" }] });
    realMoney.startRealMoneyCheckout.mockResolvedValue({ url: "https://checkout.example/c/cs_2", sessionId: "cs_2" });
    realMoney.fetchRealMoneyPurchase.mockResolvedValue({ status: "failed", result: null, voided: null });
    const onFailure = vi.fn();
    const { result } = renderHook(() => useAuctionPackCheckout({ onUnlocked: vi.fn(), onFailure }), { wrapper });
    await act(async () => { await result.current.buy("auction_pack_legends", { packs: ["legends"] }); });
    await vi.waitFor(() => expect(onFailure).toHaveBeenCalledWith("failed"));
    expect(result.current.paying).toBe(false);
  });
});

describe("refundOutcome", () => {
  const base = { productSlug: "auction_pack_legends", productType: "auction_pack", quote: {}, voided: null } as never;
  const with_ = (extra: object) => ({ ...(base as object), ...extra }) as never;
  it("an open dispute is open, never a finished refund", () => {
    expect(refundOutcome(with_({ status: "refunded", result: { packs: ["legends"] }, reversalOpen: true }))).toBe("open");
  });
  it("paid for packs already held: owned (refunded for that reason)", () => {
    expect(refundOutcome(with_({ status: "refunded", result: { packs: [], nothingLeft: true } }))).toBe("owned");
    expect(refundOutcome(with_({ status: "completed", result: { packs: [], redundantOf: "x" } }))).toBe("owned");
  });
  it("refunded for any other reason: refunded; voided or failed: nothing", () => {
    expect(refundOutcome(with_({ status: "refunded", result: { packs: ["legends"] } }))).toBe("refunded");
    expect(refundOutcome(with_({ status: "failed", result: null }))).toBeNull();
    expect(refundOutcome(with_({ status: "refunded", result: null, voided: { reason: "tier_mismatch", cardCountry: null } }))).toBeNull();
  });
});
