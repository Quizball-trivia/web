import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { canAnswer } from "../zoneMatch.answer";
import { zoneMatchCancelled, type ZoneMatchServerView } from "../ZoneMatchRoom";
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

describe("called off for inactivity", () => {
  const cancelled = (over: Partial<ZoneMatchServerView>) => ({ phase: "cancelled", ...over }) as ZoneMatchServerView;
  it("explains inactivity without promising a refund", () => {
    expect(zoneMatchCancelled(cancelled({ cancelReason: "idle" }), "fr")).toEqual([zoneMatchCopy("fr").room.idleCancelledTitle, zoneMatchCopy("fr").room.idleCancelledText]);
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
