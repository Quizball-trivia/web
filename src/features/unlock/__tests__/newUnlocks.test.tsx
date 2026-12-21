import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth.store";

vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
const api = vi.hoisted(() => ({ fetchUnlockPending: vi.fn(), claimUnlocks: vi.fn(), markUnlocksSeen: vi.fn() }));
vi.mock("../unlocks.api", () => api);

const { resetNewUnlockRuns, useHasNewUnlocks, useNewKeys, useNewUnlocksStore, useTakeNewUnlocks } = await import("../newUnlocks");

const event = (n: number, slot = "frame") => ({ id: `e${n}`, kind: "item", ref: `r${n}`, createdAt: "", display: {}, entry: { key: `p:item-${n}`, slot } });
const claim = (events: ReturnType<typeof event>[], token = "tok") => ({ enabled: true, claimToken: token, expiresAt: null, expiresInMs: 120_000, events });

let pending = 0;
function Probe({ take }: { take: boolean }) {
  useTakeNewUnlocks(take);
  const dot = useHasNewUnlocks();
  const keys = useNewKeys();
  return <div data-dot={dot} data-keys={[...keys].join(",")} />;
}
const probe = () => document.querySelector("[data-dot]")!;
const mount = (take: boolean) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return { client, ...render(<QueryClientProvider client={client}><Probe take={take} /></QueryClientProvider>) };
};

beforeEach(() => {
  vi.resetAllMocks();
  pending = 0;
  useNewUnlocksStore.setState({ owner: null, keys: new Set() });
  resetNewUnlockRuns();
  useAuthStore.setState({ status: "authenticated", user: { id: "me" } as never });
  api.fetchUnlockPending.mockImplementation(async () => ({ enabled: true, count: pending }));
  api.markUnlocksSeen.mockImplementation(async (_owner: string, _token: string, ids: string[]) => {
    pending -= ids.length;
    return { ok: true, seen: ids.length };
  });
});
afterEach(() => cleanup());

describe("the New dot instead of the unlock moment", () => {
  it("the dot shows while unlocks wait; nothing is claimed until the Collection is open", async () => {
    pending = 2;
    mount(false);
    await waitFor(() => expect(probe().getAttribute("data-dot")).toBe("true"));
    expect(api.claimUnlocks).not.toHaveBeenCalled();
  });

  it("opening the Collection claims everything in batches, tags it New, marks it seen and clears the dot", async () => {
    pending = 23;
    const first = Array.from({ length: 20 }, (_, i) => event(i));
    const second = [event(20, "badge"), event(21, "title"), event(22)];
    api.claimUnlocks.mockResolvedValueOnce(claim(first, "t1")).mockResolvedValueOnce(claim(second, "t2")).mockResolvedValue(claim([], null as never));
    mount(true);
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(probe().getAttribute("data-dot")).toBe("false"));
    expect(api.claimUnlocks.mock.calls).toEqual([["me", 20], ["me", 20], ["me", 20]]);
    expect(api.markUnlocksSeen.mock.calls.map((c) => [c[1], c[2].length])).toEqual([["t1", 20], ["t2", 3]]);
    expect(probe().getAttribute("data-keys")!.split(",")).toHaveLength(23);
  });

  it("a /seen that fails is tried once more, then the run stops; the count is read again after the server's lease", async () => {
    pending = 25;
    api.claimUnlocks.mockResolvedValue(claim(Array.from({ length: 20 }, (_, i) => event(i))));
    api.markUnlocksSeen.mockResolvedValue({ ok: false, retry: true });
    const later = vi.spyOn(window, "setTimeout");
    mount(true);
    await waitFor(() => expect(api.markUnlocksSeen).toHaveBeenCalledTimes(2));
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(api.claimUnlocks).toHaveBeenCalledTimes(1);
    expect(later.mock.calls.some(([, ms]) => ms === 125_000)).toBe(true);
    later.mockRestore();
  });

  it("a claim with no answer stops the run without tagging anything", async () => {
    pending = 3;
    api.claimUnlocks.mockResolvedValue({ ...claim([]), claimToken: null, uncertain: true });
    mount(true);
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(1));
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(api.claimUnlocks).toHaveBeenCalledTimes(1);
    expect(api.markUnlocksSeen).not.toHaveBeenCalled();
    expect(probe().getAttribute("data-keys")).toBe("");
  });

  it("opening the Collection reads the count fresh, so a grant made meanwhile is still found", async () => {
    pending = 0;
    const view = mount(false);
    await waitFor(() => expect(api.fetchUnlockPending).toHaveBeenCalledTimes(1));
    pending = 1;
    api.claimUnlocks.mockResolvedValueOnce(claim([event(7)])).mockResolvedValue(claim([], null as never));
    view.rerender(<QueryClientProvider client={view.client}><Probe take /></QueryClientProvider>);
    await waitFor(() => expect(probe().getAttribute("data-keys")).toBe("p:item-7"));
  });

  it("tags belong to the account that claimed them: another account sees none", async () => {
    pending = 1;
    api.claimUnlocks.mockResolvedValueOnce(claim([event(1)])).mockResolvedValue(claim([], null as never));
    mount(true);
    await waitFor(() => expect(probe().getAttribute("data-keys")).toBe("p:item-1"));
    act(() => useAuthStore.setState({ status: "authenticated", user: { id: "someone-else" } as never }));
    await waitFor(() => expect(probe().getAttribute("data-keys")).toBe(""));
  });

  it("leaving the Collection stops the run before its next claim", async () => {
    pending = 40;
    let release: (v: unknown) => void = () => undefined;
    api.claimUnlocks.mockImplementationOnce(() => new Promise((r) => { release = r; })).mockResolvedValue(claim([event(30)]));
    const view = mount(true);
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(1));
    view.rerender(<QueryClientProvider client={view.client}><Probe take={false} /></QueryClientProvider>);
    await act(async () => { release(claim(Array.from({ length: 20 }, (_, i) => event(i)))); await new Promise((r) => setTimeout(r, 20)); });
    expect(api.claimUnlocks).toHaveBeenCalledTimes(1);
    // Never shown: left to its lease, so it is counted again and tagged on the next visit.
    expect(api.markUnlocksSeen).not.toHaveBeenCalled();
    expect(probe().getAttribute("data-keys")).toBe("");
  });

  it("closing the Collection page (unmount) mid-claim marks nothing seen", async () => {
    pending = 40;
    let release: (v: unknown) => void = () => undefined;
    api.claimUnlocks.mockImplementationOnce(() => new Promise((r) => { release = r; })).mockResolvedValue(claim([event(30)]));
    const view = mount(true);
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(1));
    view.unmount();
    await act(async () => { release(claim(Array.from({ length: 20 }, (_, i) => event(i)))); await new Promise((r) => setTimeout(r, 20)); });
    expect(api.claimUnlocks).toHaveBeenCalledTimes(1);
    expect(api.markUnlocksSeen).not.toHaveBeenCalled();
  });

  it("a Collection in a hidden tab claims nothing until the tab is in front", async () => {
    pending = 3;
    const state = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    api.claimUnlocks.mockResolvedValueOnce(claim([event(1), event(2), event(3)])).mockResolvedValue(claim([], null as never));
    mount(true);
    await waitFor(() => expect(probe().getAttribute("data-dot")).toBe("true"));
    expect(api.claimUnlocks).not.toHaveBeenCalled();
    state.mockReturnValue("visible");
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    await waitFor(() => expect(probe().getAttribute("data-dot")).toBe("false"));
    expect(api.markUnlocksSeen).toHaveBeenCalledTimes(1);
    state.mockRestore();
  });

  it("a claim with no answer holds the account for the lease, not the short pause", async () => {
    pending = 2;
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    try {
      api.claimUnlocks.mockResolvedValueOnce({ enabled: false, claimToken: null, expiresAt: null, expiresInMs: 0, events: [], uncertain: true })
        .mockResolvedValueOnce(claim([event(1), event(2)])).mockResolvedValue(claim([], null as never));
      mount(true);
      await act(async () => { await vi.advanceTimersByTimeAsync(500); });
      expect(api.claimUnlocks).toHaveBeenCalledTimes(1);
      await act(async () => { await vi.advanceTimersByTimeAsync(20_000); });
      expect(api.claimUnlocks).toHaveBeenCalledTimes(1);
      await act(async () => { await vi.advanceTimersByTimeAsync(110_000); });
      await act(async () => { await vi.advanceTimersByTimeAsync(500); });
      expect(api.claimUnlocks.mock.calls.length).toBeGreaterThanOrEqual(2);
      expect(api.markUnlocksSeen).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("coming back right after leaving: the run starts again once the short pause is over", async () => {
    pending = 2;
    let release: (v: unknown) => void = () => undefined;
    api.claimUnlocks.mockImplementationOnce(() => new Promise((r) => { release = r; }));
    const view = mount(true);
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(1));
    view.rerender(<QueryClientProvider client={view.client}><Probe take={false} /></QueryClientProvider>);
    await act(async () => { release(claim([], null as never)); await new Promise((r) => setTimeout(r, 20)); });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    try {
      api.claimUnlocks.mockResolvedValueOnce(claim([event(1), event(2)])).mockResolvedValue(claim([], null as never));
      view.rerender(<QueryClientProvider client={view.client}><Probe take /></QueryClientProvider>);
      await act(async () => { await vi.advanceTimersByTimeAsync(1_000); });
      expect(api.claimUnlocks).toHaveBeenCalledTimes(1);
      await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
      await act(async () => { await vi.advanceTimersByTimeAsync(100); });
      expect(api.markUnlocksSeen).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a feed that is off shows no dot and claims nothing", async () => {
    api.fetchUnlockPending.mockResolvedValue({ enabled: false, count: 0 });
    mount(true);
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(probe().getAttribute("data-dot")).toBe("false");
    expect(api.claimUnlocks).not.toHaveBeenCalled();
  });
});
