import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({ fetchBundles: vi.fn(), purchaseBundle: vi.fn() }));
const auth = vi.hoisted(() => ({ state: { status: "authenticated", user: { id: "user-a" } as { id: string } | null } }));
const toasts = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), message: vi.fn() }));
const balance = vi.hoisted(() => ({ coins: 20_000 }));

vi.mock("../bundles.api", async (orig) => ({ ...(await orig<typeof import("../bundles.api")>()), ...api }));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: Object.assign((selector: (s: typeof auth.state) => unknown) => selector(auth.state), { getState: () => auth.state }),
}));
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/features/store/search/StoreSearchProvider", () => ({ useStoreSearchQuery: () => null }));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({ data: { coins: balance.coins } }) }));
vi.mock("@/features/store/components/CoinIcon", () => ({ CoinIcon: () => null }));
vi.mock("@/features/store/coins/ChestContents", () => ({
  H: {},
  LineIcon: () => null,
  RarityChip: () => null,
  useLineText: () => (line: { slug: string }) => ({ name: line.slug, kind: "" }),
}));
vi.mock("sonner", () => ({ toast: toasts }));

// Invented-universe items.
const line = (slug: string, kind: "fixed" | "option", value: number, owned = false, slot = "ball") => ({
  slug, line: kind, type: "cosmetic", name: { en: slug }, game: "zone_match", slot, itemId: slug, rarity: "rare", value, owned,
});
const pair = {
  slug: "zz_bundle_pair", bundleId: "pair", name: { en: "Pebble Pair" }, description: {}, listPrice: 12000, limit: null, claimed: false, checkoutOpen: false,
  lines: [line("zz_ball_pebble", "fixed", 8000, true), line("zz_cel_hop", "fixed", 8000, false, "celebration")],
  choices: null, quote: { choice: null, fullValue: 16000, missingValue: 8000, price: 6000 },
};
const kit = {
  slug: "zz_bundle_kit", bundleId: "kit", name: { en: "Kit" }, description: {}, listPrice: 2000, limit: "account" as const, claimed: false, checkoutOpen: false,
  lines: [line("zz_cel_wave", "fixed", 600, false, "celebration"), line("zz_ball_moon", "option", 3000, true), line("zz_ball_comet", "option", 3000)],
  choices: [
    { choice: "zz_ball_moon", fullValue: 3600, missingValue: 600, price: 333 },
    { choice: "zz_ball_comet", fullValue: 3600, missingValue: 3600, price: 2000 },
  ],
  quote: { choice: "zz_ball_comet", fullValue: 3600, missingValue: 3600, price: 2000 },
};
const owned = { ...pair, slug: "zz_bundle_owned", name: { en: "Owned Pair" }, lines: pair.lines.map((l) => ({ ...l, owned: true })), quote: { ...pair.quote, missingValue: 0, price: null } };
const claimed = { ...kit, slug: "zz_bundle_claimed", name: { en: "Claimed Kit" }, claimed: true };
const wallet = { coins: 14_000, coinDebt: 0, tickets: 0, ticketPurchaseCooldown: { canBuy: true, nextAvailableAt: null, remainingSeconds: 0, ticketsRemainingInWindow: 0 } };
const receipt = (requestId: string) => ({ purchaseId: "p1", requestId, productSlug: pair.slug, productType: "coin_bundle", choice: null, coinsSpent: 6000, granted: { zz_cel_hop: 1 }, replayed: false });

async function mount() {
  const { StoreBundles } = await import("../StoreBundles");
  const { BundleError } = await import("../bundles.api");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const view = render(<StoreBundles />, { wrapper });
  await screen.findByText("Pebble Pair");
  return { view, client, BundleError, rerender: () => view.rerender(<StoreBundles />) };
}

const card = (slug: string) => document.querySelector(`[data-bundle="${slug}"]`) as HTMLElement;
const sheet = () => document.querySelector("[data-bundle-sheet]") as HTMLElement | null;
const confirmButton = () => document.querySelector("[data-bundle-confirm]") as HTMLButtonElement;
const openSheet = (slug: string) => fireEvent.click(card(slug).querySelector("[data-bundle-buy]")!);

beforeEach(() => {
  vi.clearAllMocks();
  vi.resetModules();
  auth.state = { status: "authenticated", user: { id: "user-a" } };
  balance.coins = 20_000;
  api.fetchBundles.mockResolvedValue({ bundles: [pair, kit, owned, claimed] });
});

describe("StoreBundles", () => {
  it("each card shows the price for this player, the list price struck when part is owned; owned or claimed bundles can't be bought", async () => {
    await mount();
    expect(api.fetchBundles).toHaveBeenCalledWith("user-a");
    const price = card(pair.slug).querySelector("[data-bundle-price]")!;
    expect(price.getAttribute("data-bundle-price")).toBe("6000");
    expect(price.querySelector("[data-bundle-list-price]")!.textContent).toBe("12,000");
    expect(card(kit.slug).querySelector("[data-bundle-price]")!.getAttribute("data-bundle-price")).toBe("2000");
    expect(card(kit.slug).querySelector("[data-bundle-list-price]")).toBeNull();
    expect(card(owned.slug).getAttribute("data-bundle-state")).toBe("owned");
    expect((card(owned.slug).querySelector("[data-bundle-buy]") as HTMLButtonElement).disabled).toBe(true);
    expect(card(claimed.slug).querySelector("[data-bundle-buy]")!.textContent).toBe("store.rm.claimed");
    openSheet(owned.slug);
    expect(sheet()).toBeNull();
  });

  it("the sheet's layer lives with the sheet: leaving Store with it open releases it", async () => {
    const { useMomentStore } = await import("@/stores/moment.store");
    act(() => useMomentStore.setState({ layers: [] }));
    const { view } = await mount();
    openSheet(pair.slug);
    await waitFor(() => expect(sheet()).not.toBeNull());
    expect(useMomentStore.getState().layers).toHaveLength(1);
    view.unmount();
    expect(useMomentStore.getState().layers).toEqual([]);
  });

  it("the pick: required, each option priced for this player, and the chosen price is the one sent", async () => {
    api.purchaseBundle.mockImplementation(async (_slug: string, input: { requestId: string }) => ({ wallet, receipt: receipt(input.requestId) }));
    await mount();
    openSheet(kit.slug);
    expect(confirmButton().disabled).toBe(true);
    expect(confirmButton().textContent).toContain("store.bundles.pickFirst");
    const prices = [...document.querySelectorAll("[data-bundle-option-price]")].map((e) => e.getAttribute("data-bundle-option-price"));
    expect(prices).toEqual(["333", "2000"]);
    fireEvent.click(document.querySelector('[data-bundle-option="zz_ball_moon"]')!);
    expect(document.querySelector("[data-bundle-total]")!.textContent).toContain("333");
    expect(document.querySelector("[data-bundle-discount]")).not.toBeNull();
    fireEvent.click(confirmButton());
    await waitFor(() => expect(api.purchaseBundle).toHaveBeenCalledTimes(1));
    const [slug, input, owner] = api.purchaseBundle.mock.calls[0];
    expect(slug).toBe(kit.slug);
    expect(input).toEqual({ requestId: expect.stringMatching(/^[0-9a-f-]{36}$/), maxPrice: 333, choice: "zz_ball_moon" });
    expect(owner).toBe("user-a");
    await waitFor(() => expect(sheet()).toBeNull());
  });

  it("no reply: tapping Buy again sends the same request id and the pick stays locked; a success sets the wallet", async () => {
    const { client, BundleError } = await mount();
    api.purchaseBundle.mockRejectedValueOnce(new BundleError("NO_REPLY", "x", 0));
    openSheet(kit.slug);
    fireEvent.click(document.querySelector('[data-bundle-option="zz_ball_comet"]')!);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("store.bundles.noReply"));
    expect(sheet()).not.toBeNull();
    expect((document.querySelector('[data-bundle-option="zz_ball_moon"]') as HTMLButtonElement).disabled).toBe(true);
    api.purchaseBundle.mockImplementation(async (_slug: string, input: { requestId: string }) => ({ wallet, receipt: receipt(input.requestId) }));
    fireEvent.click(confirmButton());
    await waitFor(() => expect(api.purchaseBundle).toHaveBeenCalledTimes(2));
    expect(api.purchaseBundle.mock.calls[1][1].requestId).toBe(api.purchaseBundle.mock.calls[0][1].requestId);
    await waitFor(() => expect(sheet()).toBeNull());
    expect(client.getQueryData(["store", "wallet"])).toEqual(wallet);
    // A new confirmation is a new request.
    openSheet(pair.slug);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(api.purchaseBundle).toHaveBeenCalledTimes(3));
    expect(api.purchaseBundle.mock.calls[2][1].requestId).not.toBe(api.purchaseBundle.mock.calls[0][1].requestId);
  });

  it("a lost reply with exactly enough coins: the balance drops to 0 and the bundle shows owned, yet Retry sends the same request and shows the purchase", async () => {
    balance.coins = 2000;
    const { BundleError, rerender, client } = await mount();
    api.purchaseBundle.mockRejectedValueOnce(new BundleError("NO_REPLY", "x", 0));
    openSheet(kit.slug);
    fireEvent.click(document.querySelector('[data-bundle-option="zz_ball_comet"]')!);
    expect(confirmButton().disabled).toBe(false);
    // The debit committed on the server; the reply was lost. The refreshed wallet and list now say so.
    const bought = { ...kit, claimed: true, lines: kit.lines.map((l) => ({ ...l, owned: true })), choices: kit.choices.map((c) => ({ ...c, missingValue: 0, price: null })), quote: { ...kit.quote, missingValue: 0, price: null } };
    api.fetchBundles.mockResolvedValue({ bundles: [pair, bought, owned, claimed] });
    fireEvent.click(confirmButton());
    await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("store.bundles.noReply"));
    balance.coins = 0;
    await waitFor(() => expect(api.fetchBundles).toHaveBeenCalledTimes(2));
    rerender();
    await waitFor(() => expect(card(kit.slug).getAttribute("data-bundle-state")).toBe("unresolved"));
    expect(sheet()).not.toBeNull();
    expect(confirmButton().getAttribute("data-unresolved")).toBe("true");
    expect(confirmButton().textContent).toContain("store.bundles.retry");
    expect(confirmButton().disabled).toBe(false);
    expect((document.querySelector('[data-bundle-option="zz_ball_moon"]') as HTMLButtonElement).disabled).toBe(true);
    // Closed and opened again from its card: still the same request.
    fireEvent.click(screen.getByLabelText("Close"));
    await waitFor(() => expect(sheet()).toBeNull());
    expect((card(kit.slug).querySelector("[data-bundle-buy]") as HTMLButtonElement).disabled).toBe(false);
    openSheet(kit.slug);
    expect(confirmButton().disabled).toBe(false);
    api.purchaseBundle.mockImplementation(async (_slug: string, input: { requestId: string }) => ({ wallet: { ...wallet, coins: 0 }, receipt: { ...receipt(input.requestId), replayed: true } }));
    fireEvent.click(confirmButton());
    await waitFor(() => expect(api.purchaseBundle).toHaveBeenCalledTimes(2));
    expect(api.purchaseBundle.mock.calls[1]).toEqual(api.purchaseBundle.mock.calls[0]);
    expect(api.purchaseBundle.mock.calls[0][1]).toEqual({ requestId: expect.any(String), maxPrice: 2000, choice: "zz_ball_comet" });
    await waitFor(() => expect(sheet()).toBeNull());
    expect(toasts.success).toHaveBeenCalledWith("store.bundles.bought");
    expect(client.getQueryData(["store", "wallet"])).toMatchObject({ coins: 0 });
    expect(card(kit.slug).getAttribute("data-bundle-state")).toBe("claimed");
  });

  it("an unresolved request survives the bundle leaving the list: the sheet keeps it and Retry still sends it", async () => {
    const { BundleError, rerender } = await mount();
    api.purchaseBundle.mockRejectedValueOnce(new BundleError("ERROR", "x", 503));
    openSheet(pair.slug);
    api.fetchBundles.mockResolvedValue({ bundles: [kit] });
    fireEvent.click(confirmButton());
    await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("store.bundles.noReply"));
    await waitFor(() => expect(api.fetchBundles).toHaveBeenCalledTimes(2));
    rerender();
    await waitFor(() => expect(card(pair.slug).getAttribute("data-bundle-unlisted")).toBe("true"));
    expect(sheet()).not.toBeNull();
    api.purchaseBundle.mockImplementation(async (_slug: string, input: { requestId: string }) => ({ wallet, receipt: { ...receipt(input.requestId), replayed: true } }));
    fireEvent.click(confirmButton());
    await waitFor(() => expect(sheet()).toBeNull());
    expect(api.purchaseBundle.mock.calls[1]).toEqual(api.purchaseBundle.mock.calls[0]);
    expect(api.purchaseBundle.mock.calls[0][1].maxPrice).toBe(6000);
  });

  it("a refusal (nothing charged) frees the confirmation: not_enough_coins leaves Buy as it was, no Retry", async () => {
    const { BundleError } = await mount();
    api.purchaseBundle.mockRejectedValueOnce(new BundleError("not_enough_coins", "x", 400));
    openSheet(pair.slug);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("store.bundles.notEnough"));
    expect(confirmButton().getAttribute("data-unresolved")).toBeNull();
    expect(card(pair.slug).getAttribute("data-bundle-state")).toBe("buyable");
  });

  const lost = async (BundleError: new (code: string, message: string, status: number) => Error, slug: string, status = 0) => {
    api.purchaseBundle.mockRejectedValueOnce(new BundleError(status === 0 ? "NO_REPLY" : "ERROR", "x", status));
    openSheet(slug);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(toasts.error).toHaveBeenCalled());
    toasts.error.mockClear();
    return api.purchaseBundle.mock.calls.at(-1)!;
  };
  const closeSheet = async () => {
    fireEvent.click(screen.getByLabelText("Close"));
    await waitFor(() => expect(sheet()).toBeNull());
  };
  const replayAll = () => api.purchaseBundle.mockImplementation(async (slug: string, input: { requestId: string }) => ({ wallet, receipt: { ...receipt(input.requestId), productSlug: slug, replayed: true } }));

  it("(a) A's reply is lost, then B is bought: A's request is untouched and its Retry sends it", async () => {
    const { BundleError } = await mount();
    const first = await lost(BundleError, pair.slug);
    await closeSheet();
    expect(card(pair.slug).getAttribute("data-bundle-state")).toBe("unresolved");
    replayAll();
    openSheet(kit.slug);
    fireEvent.click(document.querySelector('[data-bundle-option="zz_ball_comet"]')!);
    expect(confirmButton().getAttribute("data-unresolved")).toBeNull();
    fireEvent.click(confirmButton());
    await waitFor(() => expect(sheet()).toBeNull());
    expect(api.purchaseBundle.mock.calls[1][1].requestId).not.toBe(first[1].requestId);
    expect(card(pair.slug).getAttribute("data-bundle-state")).toBe("unresolved");
    openSheet(pair.slug);
    expect(confirmButton().getAttribute("data-unresolved")).toBe("true");
    fireEvent.click(confirmButton());
    await waitFor(() => expect(api.purchaseBundle).toHaveBeenCalledTimes(3));
    expect(api.purchaseBundle.mock.calls[2]).toEqual(first);
    await waitFor(() => expect(card(pair.slug).getAttribute("data-bundle-state")).toBe("buyable"));
  });

  it("(b) A leaves the list and its sheet is closed: A keeps a card with Retry, which reopens the sheet and sends the same request", async () => {
    const { BundleError, rerender } = await mount();
    api.fetchBundles.mockResolvedValue({ bundles: [kit, owned, claimed] });
    const first = await lost(BundleError, pair.slug);
    await waitFor(() => expect(api.fetchBundles).toHaveBeenCalledTimes(2));
    rerender();
    await closeSheet();
    const left = card(pair.slug);
    expect(left.getAttribute("data-bundle-unlisted")).toBe("true");
    expect(left.getAttribute("data-bundle-state")).toBe("unresolved");
    expect((left.querySelector("[data-bundle-buy]") as HTMLButtonElement).disabled).toBe(false);
    openSheet(pair.slug);
    replayAll();
    fireEvent.click(confirmButton());
    await waitFor(() => expect(sheet()).toBeNull());
    expect(api.purchaseBundle.mock.calls[1]).toEqual(first);
    await waitFor(() => expect(card(pair.slug)).toBeNull());
  });

  it("(c) a Retry that gets no authoritative answer (401, account_mismatch, 503, no reply) keeps the request; only the server's answer clears it", async () => {
    const { BundleError } = await mount();
    const first = await lost(BundleError, pair.slug);
    for (const [code, status] of [["UNAUTHORIZED", 401], ["account_mismatch", 409], ["ERROR", 503], ["NO_REPLY", 0], ["feature_disabled", 404]] as const) {
      api.purchaseBundle.mockRejectedValueOnce(new BundleError(code, "x", status));
      if (!sheet()) openSheet(pair.slug);
      fireEvent.click(confirmButton());
      await waitFor(() => expect(toasts.error).toHaveBeenCalled());
      toasts.error.mockClear();
      if (code === "account_mismatch") await waitFor(() => expect(sheet()).toBeNull());
      expect(api.purchaseBundle.mock.calls.at(-1)).toEqual(first);
      await waitFor(() => expect(card(pair.slug).getAttribute("data-bundle-state")).toBe("unresolved"));
    }
    // The server says it charged nothing for it (already owned under another request): resolved.
    api.purchaseBundle.mockRejectedValueOnce(new BundleError("already_owned", "x", 409));
    if (!sheet()) openSheet(pair.slug);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(toasts.message).toHaveBeenCalledWith("store.bundles.allYours"));
    expect(api.purchaseBundle.mock.calls.at(-1)).toEqual(first);
    await waitFor(() => expect(card(pair.slug).getAttribute("data-bundle-state")).toBe("buyable"));
  });

  it("two unresolved at once: each keeps its own request; resolving one leaves the other", async () => {
    const { BundleError } = await mount();
    const a = await lost(BundleError, pair.slug);
    await closeSheet();
    api.purchaseBundle.mockRejectedValueOnce(new BundleError("NO_REPLY", "x", 0));
    openSheet(kit.slug);
    fireEvent.click(document.querySelector('[data-bundle-option="zz_ball_comet"]')!);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(api.purchaseBundle).toHaveBeenCalledTimes(2));
    const b = api.purchaseBundle.mock.calls[1];
    await waitFor(() => expect(confirmButton().getAttribute("data-unresolved")).toBe("true"));
    await closeSheet();
    expect(card(pair.slug).getAttribute("data-bundle-state")).toBe("unresolved");
    expect(card(kit.slug).getAttribute("data-bundle-state")).toBe("unresolved");
    replayAll();
    openSheet(kit.slug);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(sheet()).toBeNull());
    expect(api.purchaseBundle.mock.calls[2]).toEqual(b);
    expect(card(pair.slug).getAttribute("data-bundle-state")).toBe("unresolved");
    openSheet(pair.slug);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(sheet()).toBeNull());
    expect(api.purchaseBundle.mock.calls[3]).toEqual(a);
  });

  it("account A's unresolved request is hidden from account B (never sent as B) and back for A", async () => {
    const { BundleError, rerender } = await mount();
    const first = await lost(BundleError, pair.slug);
    await closeSheet();
    auth.state = { status: "authenticated", user: { id: "user-b" } };
    rerender();
    await waitFor(() => expect(api.fetchBundles).toHaveBeenCalledWith("user-b"));
    await waitFor(() => expect(card(pair.slug).getAttribute("data-bundle-state")).toBe("buyable"));
    replayAll();
    openSheet(pair.slug);
    expect(confirmButton().getAttribute("data-unresolved")).toBeNull();
    fireEvent.click(confirmButton());
    await waitFor(() => expect(sheet()).toBeNull());
    const asB = api.purchaseBundle.mock.calls[1];
    expect(asB[2]).toBe("user-b");
    expect(asB[1].requestId).not.toBe(first[1].requestId);
    auth.state = { status: "authenticated", user: { id: "user-a" } };
    rerender();
    await waitFor(() => expect(card(pair.slug).getAttribute("data-bundle-state")).toBe("unresolved"));
    openSheet(pair.slug);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(sheet()).toBeNull());
    expect(api.purchaseBundle.mock.calls[2]).toEqual(first);
  });

  it("while unresolved, the sheet and card show what was sent (not today's ownership) and say it is a check, not a new charge", async () => {
    const { BundleError, rerender } = await mount();
    // The debit committed, the reply was lost; the refetched list now says every line is owned and there is no price.
    api.fetchBundles.mockResolvedValue({ bundles: [{ ...owned, slug: pair.slug, name: pair.name }, kit] });
    await lost(BundleError, pair.slug);
    await waitFor(() => expect(api.fetchBundles).toHaveBeenCalledTimes(2));
    rerender();
    await waitFor(() => expect(card(pair.slug).getAttribute("data-bundle-state")).toBe("unresolved"));
    const lines = [...sheet()!.querySelectorAll("[data-bundle-line]")];
    expect(lines.map((l) => [l.getAttribute("data-bundle-line"), l.getAttribute("data-owned")])).toEqual([["zz_ball_pebble", "true"], ["zz_cel_hop", null]]);
    expect(document.querySelector("[data-bundle-total]")!.textContent).toContain("6,000");
    expect(document.querySelector("[data-bundle-retry-note]")!.textContent).toBe("store.bundles.retryNote");
    expect(confirmButton().textContent).toContain("store.bundles.retry");
    // The card too: the snapshot's lines, not the live all-owned ones.
    await closeSheet();
    const icons = [...card(pair.slug).querySelectorAll("span.relative")].map((e) => e.className.includes("opacity-40"));
    expect(icons).toEqual([true, false]);
    // A fresh confirmation has no note.
    api.fetchBundles.mockResolvedValue({ bundles: [pair, kit] });
    openSheet(kit.slug);
    expect(document.querySelector("[data-bundle-retry-note]")).toBeNull();
  });

  it("price changed: the sheet stays with the fresh price and the bundles are reloaded", async () => {
    const { BundleError } = await mount();
    api.purchaseBundle.mockRejectedValueOnce(new BundleError("price_changed", "x", 409, { price: 7000 }));
    openSheet(pair.slug);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("store.bundles.priceChanged"));
    expect(sheet()).not.toBeNull();
    await waitFor(() => expect(api.fetchBundles).toHaveBeenCalledTimes(2));
  });

  it("owner binding: another account closes the sheet, its list is its own, and a late reply for the first is dropped", async () => {
    const { client, rerender } = await mount();
    let settle!: (value: unknown) => void;
    api.purchaseBundle.mockReturnValue(new Promise((resolve) => { settle = resolve; }));
    openSheet(pair.slug);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(api.purchaseBundle).toHaveBeenCalledWith(pair.slug, expect.anything(), "user-a"));
    auth.state = { status: "authenticated", user: { id: "user-b" } };
    rerender();
    await waitFor(() => expect(sheet()).toBeNull());
    await waitFor(() => expect(api.fetchBundles).toHaveBeenCalledWith("user-b"));
    await act(async () => settle({ wallet, receipt: receipt("r") }));
    expect(client.getQueryData(["store", "wallet"])).toBeUndefined();
    expect(toasts.success).not.toHaveBeenCalled();
  });

  it("a sheet opened by another account is never sent under this one", async () => {
    const { rerender } = await mount();
    openSheet(pair.slug);
    // The store switched accounts before React re-rendered: confirm checks who is signed in now.
    auth.state = { status: "authenticated", user: { id: "user-b" } };
    fireEvent.click(confirmButton());
    expect(api.purchaseBundle).not.toHaveBeenCalled();
    rerender();
    expect(sheet()).toBeNull();
  });

  it("the server says another account is signed in (409 account_mismatch): the sheet closes, nothing else changes", async () => {
    const { client, BundleError } = await mount();
    api.purchaseBundle.mockRejectedValueOnce(new BundleError("account_mismatch", "x", 409));
    openSheet(pair.slug);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("store.bundles.sessionChanged"));
    await waitFor(() => expect(sheet()).toBeNull());
    expect(client.getQueryData(["store", "wallet"])).toBeUndefined();
  });

  it("signed out: nothing is shown and nothing is fetched", async () => {
    auth.state = { status: "unauthenticated", user: null };
    const { StoreBundles } = await import("../StoreBundles");
    const client = new QueryClient();
    const { container } = render(<QueryClientProvider client={client}><StoreBundles /></QueryClientProvider>);
    expect(container.innerHTML).toBe("");
    expect(api.fetchBundles).not.toHaveBeenCalled();
  });
});
