import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({ data: { coins: 500 } }) }));

import { useAuthStore } from "@/stores/auth.store";
import { canAnswer } from "../zoneMatch.answer";
import { itemRefreshFor, useHelplineWallet, zoneMatchCancelled, type ZoneMatchServerView } from "../ZoneMatchRoom";
import { zoneMatchCopy } from "../zoneMatch.copy";
import { fromOtherTab, useZoneItemsSync } from "../api/zoneItems";

const mcq = (over: Partial<{ mine: number | null; miss: number | null; hidden: number[] }> = {}) => ({
  answers: { player: over.mine ?? null, opponent: null },
  firstMiss: { player: over.miss ?? null, opponent: null },
  hidden: { player: over.hidden ?? [], opponent: [] },
});

describe("one answer per question (no refused answers sent)", () => {
  it("allows a first answer on a visible option", () => {
    expect(canAnswer(mcq(), 2)).toBe(true);
  });
  it("sends nothing once an answer is locked or on its way (the optimistic answer counts)", () => {
    for (const index of [0, 1, 2, 3]) expect(canAnswer(mcq({ mine: 1 }), index)).toBe(false);
  });
  it("lets Second Ball retry on another option, never the one already missed", () => {
    expect(canAnswer(mcq({ miss: 0 }), 0)).toBe(false);
    expect(canAnswer(mcq({ miss: 0 }), 3)).toBe(true);
  });
  it("never sends an option the 50/50 removed", () => {
    expect(canAnswer(mcq({ hidden: [1, 2] }), 1)).toBe(false);
    expect(canAnswer(mcq({ hidden: [1, 2] }), 0)).toBe(true);
  });
});

describe("item refreshes only when they matter", () => {
  it("items match (v5): the bag after a spend or a not-owned refusal; never the wallet, never for other refusals", () => {
    expect(itemRefreshFor(true, { spent: true, error: null })).toBe("locker");
    expect(itemRefreshFor(true, { spent: false, error: "helpline_not_owned" })).toBe("locker");
    for (const error of ["rejected", "stale", "insufficient_coins", "not_open", null]) expect(itemRefreshFor(true, { spent: false, error })).toBeNull();
  });
  it("coin match (v2/v4): the wallet after a charge or an insufficient-coins refusal only", () => {
    expect(itemRefreshFor(false, { spent: true, error: null })).toBe("wallet");
    expect(itemRefreshFor(false, { spent: false, error: "insufficient_coins" })).toBe("wallet");
    for (const error of ["rejected", "stale", "helpline_not_owned", null]) expect(itemRefreshFor(false, { spent: false, error })).toBeNull();
  });

  const view = (items: boolean, used: string[]) => ({ items, opponentAnswered: false, match: { used: { player: used, opponent: [] } } }) as unknown as ZoneMatchServerView;
  let client: QueryClient;
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  beforeEach(() => {
    vi.useFakeTimers();
    client = new QueryClient();
    useAuthStore.setState({ status: "authenticated" } as never);
  });
  afterEach(() => {
    vi.useRealTimers();
    useAuthStore.setState({ status: "loading" } as never);
  });
  const keys = (spy: { mock: { calls: unknown[][] } }): string[] => spy.mock.calls.map((call) => JSON.stringify((call[0] as { queryKey: unknown }).queryKey));

  it("a burst of refused answers refetches nothing; a reload (first render) refetches nothing", () => {
    const spy = vi.spyOn(client, "invalidateQueries");
    const { rerender } = renderHook(({ error }) => useHelplineWallet(view(true, ["fog"]), error, "m1"), { wrapper, initialProps: { error: null as string | null } });
    for (let i = 0; i < 6; i += 1) {
      rerender({ error: "rejected" });
      rerender({ error: null });
    }
    act(() => { vi.advanceTimersByTime(5_000); });
    expect(spy).not.toHaveBeenCalled();
  });

  it("a helpline used refreshes the bag once, after the burst settles", () => {
    const spy = vi.spyOn(client, "invalidateQueries");
    const { rerender } = renderHook(({ used, error }) => useHelplineWallet(view(true, used), error, "m1"), { wrapper, initialProps: { used: [] as string[], error: null as string | null } });
    rerender({ used: ["fog"], error: null });
    rerender({ used: ["fog"], error: "helpline_not_owned" });
    act(() => { vi.advanceTimersByTime(300); });
    expect(spy).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1_000); });
    expect(keys(spy).filter((k) => k.includes("locker"))).toHaveLength(1);
  });

  it("a coin match refreshes the wallet when coins ran short, not for an answer refusal", () => {
    const spy = vi.spyOn(client, "invalidateQueries");
    const { rerender } = renderHook(({ error }) => useHelplineWallet(view(false, []), error, "m1"), { wrapper, initialProps: { error: null as string | null } });
    rerender({ error: "rejected" });
    act(() => { vi.advanceTimersByTime(2_000); });
    expect(spy).not.toHaveBeenCalled();
    rerender({ error: "insufficient_coins" });
    act(() => { vi.advanceTimersByTime(2_000); });
    expect(keys(spy)).toHaveLength(1);
    expect(keys(spy)[0]).not.toContain("locker");
  });
});

describe("called off for inactivity", () => {
  const cancelled = (over: Partial<ZoneMatchServerView>) => ({ phase: "cancelled", items: true, ...over }) as ZoneMatchServerView;
  it("says why, and that the helplines came back (items match)", () => {
    const c = zoneMatchCopy("en").room;
    expect(zoneMatchCancelled(cancelled({ cancelReason: "idle" }), "en")).toEqual([c.idleCancelledTitle, `${c.idleCancelledText} ${c.idleCancelledRefund}`]);
    expect(zoneMatchCancelled(cancelled({ cancelReason: "idle" }), "en")?.join(" ")).toBe("Match called off Nobody played for too long. Helplines you used have been returned.");
  });
  it("a coin match promises no refund", () => {
    expect(zoneMatchCancelled(cancelled({ cancelReason: "idle", items: false }), "fr")).toEqual([zoneMatchCopy("fr").room.idleCancelledTitle, zoneMatchCopy("fr").room.idleCancelledText]);
  });
  it("other cancels (and older servers without a reason) keep the room's notice", () => {
    expect(zoneMatchCancelled(cancelled({ cancelReason: "players" }), "en")).toBeNull();
    expect(zoneMatchCancelled(cancelled({}), "en")).toBeNull();
  });
});

describe("bag changes told to the other tabs", () => {
  it("a page ignores its own message (its lockers were refreshed already) and acts on other tabs', old or new", () => {
    const seen: unknown[] = [];
    const original = globalThis.BroadcastChannel;
    class FakeChannel { constructor(public name: string) {} postMessage(data: unknown) { seen.push(data); } close() {} onmessage = null; }
    globalThis.BroadcastChannel = FakeChannel as unknown as typeof BroadcastChannel;
    try {
      const client = new QueryClient();
      const { result } = renderHook(() => useZoneItemsSync(), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
      act(() => result.current());
      expect(seen).toHaveLength(1);
      expect(fromOtherTab(seen[0])).toBe(false);
      expect(fromOtherTab("changed")).toBe(true);
      expect(fromOtherTab({ type: "changed", from: "another-tab" })).toBe(true);
    } finally {
      globalThis.BroadcastChannel = original;
    }
  });
});
