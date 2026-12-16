import { useRef, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({ fetchCrates: vi.fn(), openCrate: vi.fn(), fetchCrateHistory: vi.fn(), createCrateIntent: vi.fn(), fetchPendingCrates: vi.fn() }));
const auth = vi.hoisted(() => ({ state: { status: "authenticated", user: { id: "user-a", avatar_customization: null } as { id: string; avatar_customization: null } | null } }));
const toastError = vi.hoisted(() => vi.fn());
const search = vi.hoisted(() => ({ applied: "" }));

vi.mock("../crates.api", async (orig) => ({ ...(await orig<typeof import("../crates.api")>()), ...api }));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: Object.assign((selector: (s: typeof auth.state) => unknown) => selector(auth.state), { getState: () => auth.state }),
}));
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/features/flair/copy", () => ({ useFlairCopy: () => ({ copy: {} }) }));
vi.mock("@/features/profile/season3/collection/entry", () => ({ entryName: (e: { name: Record<string, string> }) => e.name.en ?? "" }));
vi.mock("@/features/profile/season3/collection/ItemThumb", () => ({ ItemThumb: () => null }));
vi.mock("@/features/collection-layouts/model", () => ({ toCollectible: (_e: unknown, _p: unknown, name: string) => ({ name }) }));
vi.mock("@/features/store/search/StoreSearchProvider", () => ({ useStoreSearchQuery: () => (search.applied ? { applied: search.applied } : null) }));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({ data: { coins: 1000 } }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { error: toastError } }));
// Like the real one, it keeps showing the last items while its exit plays: only a remount clears them.
vi.mock("@/features/unlock/UnlockMoment", () => ({
  UnlockMoment: function Unlock({ queue, onRevealed, onDone }: { queue: Array<{ item: { name: string }; how?: string }>; onRevealed?: (i: number) => void; onDone: () => void }) {
    const last = useRef(queue);
    if (queue.length > 0) last.current = queue;
    return (
      <>
        <div data-testid="unlock">{last.current.map((q) => `${q.item.name}|${q.how ?? ""}`).join(",")}</div>
        {queue.length > 0 && <button type="button" data-testid="turn" onClick={() => onRevealed?.(0)} />}
        {queue.length > 0 && <button type="button" data-testid="done" onClick={onDone} />}
      </>
    );
  },
}));

const prize = { key: "p:zz_pebble", kind: "item", slot: "ball", part: "ball", itemId: "zz_pebble", name: { en: "Pebble" }, rarity: "common", earnedOnly: false, acquire: "buy", owned: true, chance: 0 };
const crate = { id: "kickoff", version: 2, name: { en: "Test" }, price: 300, odds: { common: 100, rare: 0, epic: 0, legendary: 0 }, duplicateCoins: 100, available: true, duplicateChance: 0, items: [{ ...prize, owned: false, chance: 100 }], special: null };
const wallet = { coins: 700, tickets: 0, ticketPurchaseCooldown: { canBuy: true, nextAvailableAt: null, remainingSeconds: 0, ticketsRemainingInWindow: 0 } };
const receipt = (requestId: string, over: Record<string, unknown> = {}) => ({ requestId, crateId: "kickoff", version: 2, prize, duplicate: false, coinsSpent: 300, coinsBack: 0, coinsToDebt: 0, replayed: true, ...over });

async function mount() {
  const { StoreCrates } = await import("../StoreCrates");
  const intents = await import("../crateIntent");
  const { CrateOpenError } = await import("../crates.api");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const view = render(<StoreCrates />, { wrapper });
  return { view, client, intents, CrateOpenError, StoreCrates, wrapper, remount: () => render(<StoreCrates />, { wrapper }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.resetModules();
  // The real reel registers its own layer (as here); its animation is not under test. Mocked after each reset so it
  // uses the same moment store as the component under test.
  vi.doMock("../CrateReel", async () => {
    const { useShowingMoment } = await import("@/stores/moment.store");
    return {
      CrateReel: function Reel({ onDone }: { onDone: () => void }) {
        useShowingMoment("moment");
        return <button data-testid="reel" onClick={onDone} />;
      },
    };
  });
  window.localStorage.clear();
  search.applied = "";
  auth.state = { status: "authenticated", user: { id: "user-a", avatar_customization: null } };
  api.fetchCrates.mockResolvedValue({ blocked: false, crates: [crate] });
  api.fetchCrateHistory.mockResolvedValue({ opens: [] });
  api.fetchPendingCrates.mockResolvedValue([]);
  api.createCrateIntent.mockImplementation(async (crateId: string, version: number) => ({ requestId: "44444444-4444-4444-8444-444444444444", crateId, version }));
});

const noteSent = (account: string, requestId: string, crateId = "kickoff", version = 2) =>
  window.localStorage.setItem(`qb.crate.sent.${account}`, JSON.stringify([{ requestId, crateId, version }]));
const ID = "11111111-1111-4111-8111-111111111111";
const pendingOnly = async () => {
  const { CrateOpenError } = await import("../crates.api");
  return new CrateOpenError("CONFLICT", "pending", 409, "intent_pending");
};

describe("StoreCrates: server-owned opens, lost replies and accounts", () => {
  it("shelf blocked: a paid open this browser sent is asked for (replay only) and revealed; a never-paid pending one is not run", async () => {
    api.fetchCrates.mockResolvedValue({ blocked: true, crates: [] });
    noteSent("user-a", ID, "kickoff", 1);
    api.fetchPendingCrates.mockResolvedValue([{ requestId: "55555555-5555-4555-8555-555555555555", crateId: "derby", version: 2 }]);
    const refusal = await pendingOnly();
    api.openCrate.mockImplementation(async (_c: string, _v: number, id: string) => {
      if (id === ID) return { wallet, receipt: receipt(ID) };
      throw refusal;
    });
    const { intents } = await mount();
    await waitFor(() => expect(screen.getByTestId("unlock").textContent).toContain("Pebble|crates.fromCrate"));
    expect(api.openCrate).toHaveBeenCalledWith("kickoff", 1, ID, "user-a", { replayOnly: true });
    expect(api.openCrate).toHaveBeenCalledWith("derby", 2, "55555555-5555-4555-8555-555555555555", "user-a", { replayOnly: true });
    expect(api.openCrate.mock.calls.every((c) => c[4]?.replayOnly === true)).toBe(true);
    expect(intents.sentCrateOpens("user-a")).toEqual([]);
  });

  it("shelf usable: the server's pending open (confirmed, reply never seen) is run and revealed", async () => {
    api.fetchPendingCrates.mockResolvedValue([{ requestId: ID, crateId: "kickoff", version: 2 }]);
    api.openCrate.mockResolvedValue({ wallet, receipt: receipt(ID, { replayed: false }) });
    await mount();
    await waitFor(() => expect(screen.getByTestId("unlock").textContent).toContain("Pebble"));
    expect(api.openCrate).toHaveBeenCalledWith("kickoff", 2, ID, "user-a", {});
    expect(api.fetchPendingCrates).toHaveBeenCalledWith("user-a");
  });

  it("a recovered open that lands while the unlock feed's moment plays waits for it to end", async () => {
    const { useMomentStore } = await import("@/stores/moment.store");
    let feed = 0;
    act(() => { feed = useMomentStore.getState().open("unlock"); });
    api.fetchPendingCrates.mockResolvedValue([{ requestId: ID, crateId: "kickoff", version: 2 }]);
    api.openCrate.mockResolvedValue({ wallet, receipt: receipt(ID, { replayed: false }) });
    await mount();
    await waitFor(() => expect(api.openCrate).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 200));
    expect(screen.getByTestId("unlock").textContent).toBe("");
    act(() => useMomentStore.getState().close(feed));
    await waitFor(() => expect(screen.getByTestId("unlock").textContent).toContain("Pebble"));
  });

  it("a reveal still waiting for the feed when Store is left comes back next visit; once its card turns it is done", async () => {
    const { useMomentStore } = await import("@/stores/moment.store");
    let feed = 0;
    act(() => { feed = useMomentStore.getState().open("unlock"); });
    api.fetchPendingCrates.mockResolvedValueOnce([{ requestId: ID, crateId: "kickoff", version: 2 }]);
    api.openCrate.mockResolvedValueOnce({ wallet, receipt: receipt(ID, { replayed: false }) });
    api.openCrate.mockResolvedValue({ wallet, receipt: receipt(ID) });
    const { view, remount } = await mount();
    await waitFor(() => expect(api.openCrate).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 200));
    expect(screen.getByTestId("unlock").textContent).toBe("");
    view.unmount();
    act(() => useMomentStore.getState().close(feed));
    const again = remount();
    await waitFor(() => expect(screen.getByTestId("unlock").textContent).toContain("Pebble"));
    expect(api.openCrate).toHaveBeenLastCalledWith("kickoff", 2, ID, "user-a", { replayOnly: true });
    // Closed without turning it: still the next visit's.
    fireEvent.click(screen.getByTestId("done"));
    again.unmount();
    const third = remount();
    await waitFor(() => expect(screen.getByTestId("unlock").textContent).toContain("Pebble"));
    fireEvent.click(screen.getByTestId("turn"));
    expect(JSON.parse(window.localStorage.getItem("qb.crate.sent.user-a") ?? "[]")).toEqual([]);
    third.unmount();
    const calls = api.openCrate.mock.calls.length;
    remount();
    await waitFor(() => expect(api.fetchPendingCrates).toHaveBeenCalledTimes(4));
    await new Promise((r) => setTimeout(r, 200));
    expect(api.openCrate).toHaveBeenCalledTimes(calls);
    expect(screen.getByTestId("unlock").textContent).toBe("");
  });

  it("the crate sheet and the reel count as moments on screen (the unlock feed waits for them)", async () => {
    const { useMomentStore } = await import("@/stores/moment.store");
    const { momentShowing } = await import("@/stores/moment.store");
    await mount();
    await waitFor(() => expect(document.querySelector('[data-crate="kickoff"]')).not.toBeNull());
    expect(momentShowing(useMomentStore.getState())).toBe(false);
    fireEvent.click(document.querySelector('[data-crate="kickoff"]')!);
    await waitFor(() => expect(momentShowing(useMomentStore.getState())).toBe(true));
    api.openCrate.mockResolvedValue({ wallet, receipt: receipt("44444444-4444-4444-8444-444444444444", { replayed: false }) });
    await act(async () => { fireEvent.click(document.querySelector("[data-crate-open]")!); });
    await waitFor(() => expect(screen.queryByTestId("reel")).not.toBeNull());
    expect(momentShowing(useMomentStore.getState())).toBe(true);
    act(() => { fireEvent.click(screen.getByTestId("reel")); });
    // The reveal itself is the (mocked) UnlockMoment's own layer: the sheet and reel have let go.
    await waitFor(() => expect(useMomentStore.getState().layers).toEqual([]));
  });

  it("the crate sheet's layer lives with the sheet: a search that hides it, or leaving Store, releases it", async () => {
    const { useMomentStore } = await import("@/stores/moment.store");
    const { view, StoreCrates } = await mount();
    fireEvent.click(await screen.findByRole("button", { name: /^Test/ }));
    await waitFor(() => expect(document.querySelector("[data-crate-detail]")).not.toBeNull());
    expect(useMomentStore.getState().layers).toHaveLength(1);
    // The debounced search applies with the sheet open: the shelf (and its sheet) leave the page.
    search.applied = "zz";
    view.rerender(<StoreCrates />);
    await waitFor(() => expect(document.querySelector("[data-crate-detail]")).toBeNull());
    await waitFor(() => expect(useMomentStore.getState().layers).toEqual([]));
    search.applied = "";
    view.rerender(<StoreCrates />);
    fireEvent.click(await screen.findByRole("button", { name: /^Test/ }));
    await waitFor(() => expect(useMomentStore.getState().layers).toHaveLength(1));
    view.unmount();
    expect(useMomentStore.getState().layers).toEqual([]);
  });

  it("a recovered duplicate whose coins went to debt says so", async () => {
    noteSent("user-a", ID);
    api.openCrate.mockResolvedValue({ wallet, receipt: receipt(ID, { duplicate: true, coinsBack: 50, coinsToDebt: 50 }) });
    await mount();
    await waitFor(() => expect(screen.getByTestId("unlock").textContent).toContain("crates.duplicateHowDebt"));
  });

  it("keeps the note when the recovery fails ambiguously; never sends another account's id", async () => {
    noteSent("user-a", ID);
    noteSent("user-b", "22222222-2222-4222-8222-222222222222");
    api.openCrate.mockRejectedValue(new TypeError("Failed to fetch"));
    const { intents } = await mount();
    await waitFor(() => expect(api.openCrate).toHaveBeenCalledTimes(1));
    expect(api.openCrate.mock.calls[0]![2]).toBe(ID);
    expect(api.openCrate.mock.calls[0]![3]).toBe("user-a");
    expect(intents.sentCrateOpens("user-a").map((i) => i.requestId)).toEqual([ID]);
  });

  it("confirm: the id comes from the server; a lost reply is asked for again (replay only) before anything new", async () => {
    api.openCrate.mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce({ wallet, receipt: receipt("44444444-4444-4444-8444-444444444444") });
    const { client } = await mount();
    fireEvent.click(await screen.findByRole("button", { name: /^Test/ }));
    fireEvent.click(await screen.findByText("crates.open"));
    await waitFor(() => expect(api.openCrate).toHaveBeenCalledTimes(1));
    expect(api.createCrateIntent).toHaveBeenCalledWith("kickoff", 2, "user-a");
    expect(api.openCrate.mock.calls[0]).toEqual(["kickoff", 2, "44444444-4444-4444-8444-444444444444", "user-a", {}]);
    await waitFor(() => expect(screen.getByText("crates.open").closest("button")).not.toBeDisabled());
    fireEvent.click(screen.getByText("crates.open"));
    await waitFor(() => expect(api.openCrate).toHaveBeenCalledTimes(2));
    expect(api.openCrate.mock.calls[1]).toEqual(["kickoff", 2, "44444444-4444-4444-8444-444444444444", "user-a", { replayOnly: true }]);
    expect(api.createCrateIntent).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(client.getQueryData(["store", "wallet"])).toEqual(wallet));
    expect(await screen.findByTestId("reel")).toBeInTheDocument();
  });

  it("account_mismatch on the intent: nothing sent, the confirmation closes", async () => {
    const { CrateOpenError } = await mount();
    api.createCrateIntent.mockRejectedValueOnce(new CrateOpenError("account_mismatch", "Signed in as another account", 409));
    fireEvent.click(await screen.findByRole("button", { name: /^Test/ }));
    fireEvent.click(await screen.findByText("crates.open"));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("crates.sessionChanged"));
    expect(api.openCrate).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText("crates.open")).toBeNull());
  });

  it("a stored refusal shows its message and forgets the id", async () => {
    const { CrateOpenError, intents } = await mount();
    api.openCrate.mockRejectedValueOnce(new CrateOpenError("not_enough_coins", "no", 400, null, true));
    fireEvent.click(await screen.findByRole("button", { name: /^Test/ }));
    fireEvent.click(await screen.findByText("crates.open"));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("crates.notEnough"));
    expect(intents.sentCrateOpens("user-a")).toEqual([]);
  });

  it("the reveal belongs to its viewer: another account signing in never sees it, even mid-exit", async () => {
    noteSent("user-a", ID);
    api.openCrate.mockResolvedValue({ wallet, receipt: receipt(ID) });
    const { view, StoreCrates, client } = await mount();
    await waitFor(() => expect(screen.getByTestId("unlock").textContent).toContain("Pebble"));
    client.setQueryData(["store", "crates", "user-b"], { blocked: false, crates: [crate] });
    auth.state = { status: "authenticated", user: { id: "user-b", avatar_customization: null } };
    view.rerender(<StoreCrates />);
    expect(screen.getByTestId("unlock").textContent).toBe("");
  });

  it("a reply that lands after another account signed in touches neither the wallet cache nor the reveal", async () => {
    let resolve!: (v: unknown) => void;
    api.openCrate.mockReturnValueOnce(new Promise((r) => { resolve = r; }));
    const { client, view, StoreCrates } = await mount();
    fireEvent.click(await screen.findByRole("button", { name: /^Test/ }));
    fireEvent.click(await screen.findByText("crates.open"));
    await waitFor(() => expect(api.openCrate).toHaveBeenCalledTimes(1));
    auth.state = { status: "authenticated", user: { id: "user-b", avatar_customization: null } };
    view.rerender(<StoreCrates />);
    await act(async () => { resolve({ wallet, receipt: receipt("x", { replayed: false }) }); });
    expect(client.getQueryData(["store", "wallet"])).toBeUndefined();
    expect(screen.queryByTestId("reel")).toBeNull();
  });

  it("lists and history are keyed by account and sent for that account", async () => {
    api.fetchCrates.mockResolvedValue(null);
    api.fetchCrateHistory.mockResolvedValue({ opens: [{ ...receipt("33333333-3333-4333-8333-333333333333"), openedAt: new Date().toISOString() }] });
    const { client } = await mount();
    // Crates off for this member: the shelf is gone, the way to their receipts is not.
    expect(await screen.findByText("crates.history.link")).toBeInTheDocument();
    expect(api.fetchCrates).toHaveBeenCalledWith("user-a");
    expect(api.fetchCrateHistory).toHaveBeenCalledWith("user-a", 50);
    expect(client.getQueryData(["store", "crates", "history", "user-a"])).toBeTruthy();
    expect(client.getQueryData(["store", "crates", "history", "user-b"])).toBeUndefined();
  });

  it("no history and the shelf off: nothing is shown", async () => {
    api.fetchCrates.mockResolvedValue({ blocked: true, crates: [] });
    const { view } = await mount();
    await waitFor(() => expect(api.fetchCrateHistory).toHaveBeenCalled());
    expect(view.container.querySelector("[data-crate-history-link]")).toBeNull();
  });

  it("an open that succeeds after its mount is gone is revealed once by the new mount, without a second send", async () => {
    let resolve!: (v: unknown) => void;
    api.openCrate.mockReturnValueOnce(new Promise((r) => { resolve = r; }));
    const { view, remount, intents } = await mount();
    fireEvent.click(await screen.findByRole("button", { name: /^Test/ }));
    fireEvent.click(await screen.findByText("crates.open"));
    await waitFor(() => expect(api.openCrate).toHaveBeenCalledTimes(1));
    view.unmount();
    remount();
    await act(async () => { resolve({ wallet, receipt: receipt("x", { replayed: false }) }); });
    await waitFor(() => expect(screen.getByTestId("unlock").textContent).toBe("Pebble|crates.fromCrate"));
    expect(api.openCrate).toHaveBeenCalledTimes(1);
    expect(intents.sentCrateOpens("user-a")).toEqual([]);
  });

  it("the history sheet goes at once when another account signs in (no exit animation with the old receipts)", async () => {
    api.fetchCrateHistory.mockResolvedValue({ opens: [{ ...receipt("33333333-3333-4333-8333-333333333333"), openedAt: new Date().toISOString() }] });
    const { view, StoreCrates, client } = await mount();
    fireEvent.click(await screen.findByText("crates.history.link"));
    expect(await screen.findByText("Pebble")).toBeInTheDocument();
    // B's shelf is already cached, so the section keeps its shape and only the viewer changes.
    client.setQueryData(["store", "crates", "user-b"], { blocked: false, crates: [crate] });
    auth.state = { status: "authenticated", user: { id: "user-b", avatar_customization: null } };
    view.rerender(<StoreCrates />);
    expect(document.querySelector("[data-crate-history]")).toBeNull();
    expect(screen.queryByText("Pebble")).toBeNull();
  });
});

it("shows local demo draws only for an absent catalogue, never for a blocked account", async () => {
  vi.stubEnv("NODE_ENV", "development");
  try {
    api.fetchCrates.mockResolvedValue(null);
    const { view } = await mount();
    expect(await screen.findAllByText("Preview draw")).toHaveLength(3);
    view.unmount();
    api.fetchCrates.mockResolvedValue({ blocked: true, crates: [] });
    await mount();
    await screen.findByText("store.rm.unavailable");
    expect(screen.queryByText("Preview draw")).toBeNull();
    expect(api.createCrateIntent).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllEnvs();
  }
});
