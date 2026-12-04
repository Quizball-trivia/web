import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth.store";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { useImmersiveStore } from "@/stores/immersive.store";
import { useRankedMatchmakingStore } from "@/stores/rankedMatchmaking.store";
import type { UnlockClaim, UnlockEvent } from "../unlocks.api";

const api = vi.hoisted(() => ({ fetchUnlockPending: vi.fn(), claimUnlocks: vi.fn(), markUnlocksSeen: vi.fn() }));
const nav = vi.hoisted(() => ({ path: "/play", push: vi.fn() }));
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("../unlocks.api", () => api);
vi.mock("next/navigation", () => ({ usePathname: () => nav.path, useRouter: () => ({ push: nav.push }) }));
vi.mock("@/features/collection-layouts/shared", () => ({ useHow: () => () => "how" }));
vi.mock("@/features/flair/api", () => ({ useSetIdentityLoadout: () => ({ set: vi.fn(), busy: false }) }));
vi.mock("@/features/flair/copy", () => ({ useFlairCopy: () => ({ copy: { ui: { gradeUp: "Grade up" } }, locale: "en" }) }));
vi.mock("@/features/profile/season3/collection/entry", () => ({ entryName: (e: { key: string }) => e.key }));
// The moment's own reveal is tested in UnlockMoment.reveal.test.tsx; here a stand-in with a reveal button.
vi.mock("../UnlockMoment", () => ({
  UnlockMoment: function Moment({ queue, onDone, onRevealed }: { queue: Array<{ item: { key: string } }>; onDone: () => void; onRevealed?: (i: number) => void }) {
    const [index, setIndex] = useState(0);
    return (
      <div role="dialog" aria-modal="true" data-moment={queue[index]!.item.key}>
        <button type="button" data-reveal onClick={() => onRevealed?.(index)}>reveal</button>
        <button type="button" data-next onClick={() => (index + 1 < queue.length ? setIndex(index + 1) : onDone())}>next</button>
        <button type="button" data-close onClick={onDone}>close</button>
      </div>
    );
  },
}));

const { UnlockHost } = await import("../UnlockHost");

const ev = (id: string, slug: string): UnlockEvent => ({
  id, kind: "item", ref: `p-${id}`, createdAt: "2026-12-04T10:00:00Z",
  display: { slug, slot: "ball", rarity: "rare" },
  entry: { key: `p:${slug}`, kind: "item", slot: "ball", owned: true, rarity: "rare", earnedOnly: true } as UnlockEvent["entry"],
});
const claim = (events: UnlockEvent[], token = "tok-1", expiresInMs = 120_000): UnlockClaim =>
  ({ enabled: true, claimToken: events.length ? token : null, expiresAt: null, expiresInMs, events });
const moment = () => document.querySelector("[data-moment]")?.getAttribute("data-moment") ?? null;
const click = (what: "reveal" | "next" | "close") => fireEvent.click(document.querySelector(`[data-${what}]`)!);
const seenIds = () => api.markUnlocksSeen.mock.calls.flatMap((c) => c[2] as string[]);
const signIn = (id: string) => act(() => { useAuthStore.setState({ status: "authenticated", user: { id } as never }); });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const addSheet = () => {
  const sheet = document.createElement("div");
  sheet.setAttribute("data-reward-sheet", "");
  document.body.appendChild(sheet);
  return sheet;
};

function Harness({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
}
const mount = () => render(<Harness><UnlockHost /></Harness>);

beforeEach(() => {
  vi.clearAllMocks();
  nav.path = "/play";
  api.fetchUnlockPending.mockResolvedValue({ enabled: true, count: 2 });
  api.claimUnlocks.mockResolvedValue(claim([]));
  api.markUnlocksSeen.mockResolvedValue(undefined);
  act(() => {
    useImmersiveStore.setState({ count: 0 });
    useGameSessionStore.setState({ stage: "idle" });
    useRankedMatchmakingStore.setState({ rankedSearching: false });
  });
  signIn("user-a");
});
afterEach(() => {
  document.querySelectorAll("[data-reward-sheet]").forEach((n) => n.remove());
});

describe("UnlockHost", () => {
  it("claims on Play for this account, plays in order and marks each seen once revealed, under its claim token", async () => {
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one"), ev("e2", "two")]));
    mount();
    await waitFor(() => expect(moment()).toBe("p:one"));
    expect(api.claimUnlocks).toHaveBeenCalledWith("user-a");
    await sleep(1200);
    expect(api.markUnlocksSeen).not.toHaveBeenCalled();
    click("reveal");
    await waitFor(() => expect(api.markUnlocksSeen).toHaveBeenCalledWith("user-a", "tok-1", ["e1"]), { timeout: 2500 });
    click("next");
    expect(moment()).toBe("p:two");
    click("reveal");
    click("next");
    await waitFor(() => expect(moment()).toBeNull());
    expect(seenIds()).toEqual(["e1", "e2"]);
  });

  it("a card skipped past without its face up is never acknowledged, even when a later card was revealed; it comes back later", async () => {
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one"), ev("e2", "two")]));
    mount();
    await waitFor(() => expect(moment()).toBe("p:one"));
    click("next");
    expect(moment()).toBe("p:two");
    click("reveal");
    click("close");
    await waitFor(() => expect(api.markUnlocksSeen).toHaveBeenCalled());
    expect(seenIds()).toEqual(["e2"]);
    // Held on this screen; another idle screen offers the skipped card again.
    nav.path = "/profile";
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 3000 });
    expect(seenIds()).toEqual(["e2"]);
  });

  it("closed before a card is revealed: nothing is marked seen; the rest waits for another screen", async () => {
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one"), ev("e2", "two")]));
    const view = mount();
    await waitFor(() => expect(moment()).toBe("p:one"));
    click("close");
    await waitFor(() => expect(moment()).toBeNull());
    expect(api.markUnlocksSeen).not.toHaveBeenCalled();
    await sleep(1200);
    expect(moment()).toBeNull();
    nav.path = "/profile";
    view.rerender(<Harness><UnlockHost /></Harness>);
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 2500 });
    click("reveal");
    click("close");
    await waitFor(() => expect(seenIds()).toEqual(["e1"]));
  });

  it("never claims or plays on a game route; a result sheet closing allows it there once", async () => {
    nav.path = "/ranked2";
    act(() => useGameSessionStore.setState({ stage: "finalResults" }));
    api.claimUnlocks.mockResolvedValue(claim([ev("e1", "one")]));
    const view = mount();
    await sleep(300);
    expect(api.claimUnlocks).not.toHaveBeenCalled();
    const sheet = addSheet();
    await sleep(1200);
    expect(api.claimUnlocks).not.toHaveBeenCalled();
    sheet.remove();
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 2500 });
    nav.path = "/tic-tac-toe";
    view.rerender(<Harness><UnlockHost /></Harness>);
    await waitFor(() => expect(moment()).toBeNull());
  });

  it("Play Again on the same route: a slow claim that lands after matchmaking began is dropped", async () => {
    nav.path = "/ranked2";
    act(() => useGameSessionStore.setState({ stage: "finalResults" }));
    let resolve: (v: UnlockClaim) => void = () => undefined;
    api.claimUnlocks.mockImplementationOnce(() => new Promise<UnlockClaim>((r) => { resolve = r; }));
    mount();
    const sheet = addSheet();
    await sleep(1100);
    sheet.remove();
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(1), { timeout: 2500 });
    // Same pathname: the rematch's search starts before the claim answers.
    act(() => useGameSessionStore.setState({ stage: "matchmaking" }));
    await act(async () => resolve(claim([ev("e1", "one")])));
    await sleep(1200);
    expect(moment()).toBeNull();
    // Into the match and back to its result: the dropped claim is not replayed from memory.
    act(() => useGameSessionStore.setState({ stage: "playing" }));
    act(() => useGameSessionStore.setState({ stage: "finalResults" }));
    await sleep(1200);
    expect(moment()).toBeNull();
    expect(api.markUnlocksSeen).not.toHaveBeenCalled();
  });

  it("a moment on the result screen stops the moment matchmaking starts (same route); none while searching or in a match on Play", async () => {
    nav.path = "/ranked2";
    act(() => useGameSessionStore.setState({ stage: "finalResults" }));
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one")]));
    const view = mount();
    const sheet = addSheet();
    await sleep(1100);
    sheet.remove();
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 2500 });
    act(() => useGameSessionStore.setState({ stage: "matchmaking" }));
    await waitFor(() => expect(moment()).toBeNull());

    nav.path = "/play";
    act(() => {
      useGameSessionStore.setState({ stage: "idle" });
      useRankedMatchmakingStore.setState({ rankedSearching: true });
    });
    view.rerender(<Harness><UnlockHost /></Harness>);
    await sleep(500);
    expect(moment()).toBeNull();
    act(() => useRankedMatchmakingStore.setState({ rankedSearching: false }));
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 2500 });
  });

  it("an immersive screen on Play holds the moment until it ends", async () => {
    act(() => useImmersiveStore.setState({ count: 1 }));
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one")]));
    mount();
    await sleep(300);
    expect(api.claimUnlocks).not.toHaveBeenCalled();
    act(() => useImmersiveStore.setState({ count: 0 }));
    await waitFor(() => expect(moment()).toBe("p:one"));
  });

  it("an expired claim stops the moment and is never acknowledged; queued cards past expiry are dropped unplayed", async () => {
    // Expiry margin is 5 s: 5.4 s from the server leaves 0.4 s here.
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one"), ev("e2", "two")], "tok-short", 5_400));
    mount();
    await waitFor(() => expect(moment()).toBe("p:one"));
    await sleep(600);
    expect(moment()).toBeNull();
    // A late reveal of the stopped moment cannot happen; the queue is gone too.
    await sleep(1200);
    expect(moment()).toBeNull();
    expect(api.markUnlocksSeen).not.toHaveBeenCalled();
  });

  it("the claim window counts from when the request was sent: a slow reply leaves only what remains of it", async () => {
    // 6 s lease less the 5 s margin = 1 s from sending; the reply takes 0.8 s, so 0.2 s remain (not 1 s from the reply).
    api.claimUnlocks.mockImplementationOnce(() => new Promise<UnlockClaim>((r) => setTimeout(() => r(claim([ev("e1", "one")], "tok-slow", 6_000)), 800)));
    mount();
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 2000 });
    await sleep(500);
    expect(moment()).toBeNull();
    expect(api.markUnlocksSeen).not.toHaveBeenCalled();
  });

  it("another account signing in drops the queue: A's unlocks are never shown to B", async () => {
    let resolveA: (v: UnlockClaim) => void = () => undefined;
    api.claimUnlocks.mockImplementationOnce(() => new Promise<UnlockClaim>((r) => { resolveA = r; }));
    mount();
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(1));
    let resolveB: (v: UnlockClaim) => void = () => undefined;
    api.claimUnlocks.mockImplementationOnce(() => new Promise<UnlockClaim>((r) => { resolveB = r; }));
    signIn("user-b");
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(2));
    expect(api.claimUnlocks.mock.calls.map((c) => c[0])).toEqual(["user-a", "user-b"]);
    await act(async () => { resolveA(claim([ev("a1", "a-one")])); });
    await sleep(300);
    expect(moment()).toBeNull();
    await act(async () => { resolveB(claim([ev("b1", "b-one")], "tok-b")); });
    await waitFor(() => expect(moment()).toBe("p:b-one"));
    signIn("user-c");
    await waitFor(() => expect(moment()).toBeNull());
    expect(seenIds()).not.toContain("a1");
  });

  it("feed off: nothing is claimed", async () => {
    api.fetchUnlockPending.mockResolvedValue({ enabled: false, count: 0 });
    mount();
    await waitFor(() => expect(api.fetchUnlockPending).toHaveBeenCalled());
    await sleep(300);
    expect(api.claimUnlocks).not.toHaveBeenCalled();
  });
});
