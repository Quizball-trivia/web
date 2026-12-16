import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth.store";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { useImmersiveStore } from "@/stores/immersive.store";
import { useMomentStore, type MomentKind } from "@/stores/moment.store";
import { useRankedMatchmakingStore } from "@/stores/rankedMatchmaking.store";
import type { UnlockClaim, UnlockEvent } from "../unlocks.api";

const api = vi.hoisted(() => ({ fetchUnlockPending: vi.fn(), claimUnlocks: vi.fn(), markUnlocksSeen: vi.fn() }));
const loadout = vi.hoisted(() => ({ set: vi.fn() }));
const nav = vi.hoisted(() => ({ path: "/play", push: vi.fn() }));
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("../unlocks.api", () => api);
vi.mock("next/navigation", () => ({ usePathname: () => nav.path, useRouter: () => ({ push: nav.push }) }));
vi.mock("@/features/collection-layouts/shared", () => ({ useHow: () => () => "how" }));
vi.mock("@/features/flair/api", () => ({ useSetIdentityLoadout: () => ({ set: loadout.set, busy: false }) }));
vi.mock("@/features/flair/copy", () => ({ useFlairCopy: () => ({ copy: { ui: { gradeUp: "Grade up" } }, locale: "en" }) }));
vi.mock("@/features/profile/season3/collection/entry", () => ({ entryName: (e: { key: string }) => e.key }));
// The moment's own reveal is tested in UnlockMoment.reveal.test.tsx; here a stand-in with a reveal button.
vi.mock("../UnlockMoment", () => ({
  UnlockMoment: function Moment({ queue, onDone, onRevealed, canEquip, onEquip }: {
    queue: Array<{ item: { key: string }; equip?: string; faceUp?: boolean }>;
    onDone: () => void;
    onRevealed?: (i: number) => void;
    canEquip?: (item: never) => boolean;
    onEquip?: (item: never) => Promise<boolean> | boolean;
  }) {
    const [index, setIndex] = useState(0);
    const [equip, setEquip] = useState("idle");
    const item = queue[index]!.item as never;
    return (
      <div role="dialog" aria-modal="true" data-moment={queue[index]!.item.key} data-face-up={queue[index]!.faceUp ? "" : undefined}>
        <button type="button" data-reveal onClick={() => onRevealed?.(index)}>reveal</button>
        {onEquip && canEquip?.(item) && (
          <button type="button" data-equip={queue[index]!.equip === "idle" && equip === "failed" ? "failed" : queue[index]!.equip ?? equip}
            onClick={async () => setEquip((await onEquip(item)) ? "done" : "failed")}>equip</button>
        )}
        <button type="button" data-next onClick={() => (index + 1 < queue.length ? setIndex(index + 1) : onDone())}>next</button>
        <button type="button" data-close onClick={onDone}>close</button>
      </div>
    );
  },
}));

const { UnlockHost, CLAIM_LEASE_MS } = await import("../UnlockHost");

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
/** A reward sheet or another moment on screen (they announce themselves through the moment store). */
const showMoment = (kind: MomentKind = "result") => {
  let id = 0;
  act(() => { id = useMomentStore.getState().open(kind); });
  let shown = true;
  return { remove: () => { if (shown) act(() => useMomentStore.getState().close(id)); shown = false; } };
};
const addSheet = () => showMoment("result");
/** Any other dialog (not one of the moments): found by its aria-modal. */
const addDialog = () => {
  const dialog = document.createElement("div");
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("data-other-dialog", "");
  document.body.appendChild(dialog);
  return dialog;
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
  api.markUnlocksSeen.mockImplementation(async (_o: string, _t: string, ids: string[]) => ({ ok: true, seen: ids.length }));
  act(() => {
    useMomentStore.setState({ layers: [] });
    useImmersiveStore.setState({ count: 0 });
    useGameSessionStore.setState({ stage: "idle" });
    useRankedMatchmakingStore.setState({ rankedSearching: false });
  });
  signIn("user-a");
});
afterEach(() => {
  document.querySelectorAll("[data-other-dialog]").forEach((n) => n.remove());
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

  it.each([
    { lease: 5_400, latency: 0, early: 0 },
    { lease: 6_500, latency: 800, early: 0 },
    { lease: 6_500, latency: 800, early: 1 },
  ])("expires unseen cards from request time (reply after $latency ms, timer $early ms early)", async ({ lease, latency, early }) => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    const advance = async (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
    let sentAt = 0;
    api.claimUnlocks.mockImplementationOnce(async () => {
      sentAt = Date.now();
      if (latency) await sleep(latency);
      return claim([ev("e1", "one"), ev("e2", "two")], "tok-short", lease);
    });
    const view = mount();
    try {
      await advance(1);
      expect(api.claimUnlocks).toHaveBeenCalledOnce();
      if (latency) {
        expect(moment()).toBeNull();
        await advance(latency);
      }
      expect(moment()).toBe("p:one");
      // A timeout can run just before the wall clock reaches the deadline.
      if (early) vi.setSystemTime(Date.now() - early);
      const deadline = sentAt + lease - 5_000;
      await advance(deadline - Date.now() - 1);
      expect(moment()).toBe("p:one");
      await advance(1);
      expect(moment()).toBeNull();
      await advance(1_200);
      expect(moment()).toBeNull();
      expect(api.markUnlocksSeen).not.toHaveBeenCalled();
    } finally {
      view.unmount();
      vi.useRealTimers();
    }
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

  it("never claims while a streak moment shows (the lease would run out unseen); claims and plays once it closes", async () => {
    const streak = showMoment("moment");
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one")]));
    mount();
    await sleep(1300);
    expect(api.claimUnlocks).not.toHaveBeenCalled();
    expect(moment()).toBeNull();
    streak.remove();
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 2500 });
    expect(api.claimUnlocks).toHaveBeenCalledTimes(1);
  });

  it("never claims under another dialog either; claims once it closes", async () => {
    const dialog = addDialog();
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one")]));
    mount();
    await sleep(1300);
    expect(api.claimUnlocks).not.toHaveBeenCalled();
    dialog.remove();
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 2500 });
  });

  it("a moment opening over the unlock moment stops it unacknowledged; it plays again when that closes", async () => {
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one"), ev("e2", "two")]));
    mount();
    await waitFor(() => expect(moment()).toBe("p:one"));
    const streak = showMoment("moment");
    await waitFor(() => expect(moment()).toBeNull());
    await sleep(1200);
    expect(moment()).toBeNull();
    expect(api.markUnlocksSeen).not.toHaveBeenCalled();
    streak.remove();
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 2500 });
    expect(api.claimUnlocks).toHaveBeenCalledTimes(1);
    click("reveal");
    click("next");
    click("reveal");
    click("next");
    await waitFor(() => expect(seenIds().sort()).toEqual(["e1", "e2"]), { timeout: 2500 });
  });

  it("a claim that lands as a dialog opens is held and played when the dialog closes, within the lease", async () => {
    let resolve: (v: UnlockClaim) => void = () => undefined;
    api.claimUnlocks.mockImplementationOnce(() => new Promise<UnlockClaim>((r) => { resolve = r; }));
    mount();
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(1));
    const dialog = addDialog();
    await act(async () => resolve(claim([ev("e1", "one")])));
    await sleep(1200);
    expect(moment()).toBeNull();
    dialog.remove();
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 2500 });
    expect(api.claimUnlocks).toHaveBeenCalledTimes(1);
  });

  it("a claim that runs out behind a dialog is not lost: once the server's lease ends it is claimed again and plays", async () => {
    // The server: a 5.2 s lease (dropped here after 0.2 s, less the 5 s margin); until it ends nothing is pending or
    // handed out again.
    const LEASE = 5_200;
    let claimedAt = 0;
    const leased = () => claimedAt > 0 && Date.now() - claimedAt < LEASE;
    api.fetchUnlockPending.mockImplementation(async () => ({ enabled: true, count: leased() ? 0 : 1 }));
    let resolve: (v: UnlockClaim) => void = () => undefined;
    api.claimUnlocks.mockImplementationOnce(() => {
      claimedAt = Date.now();
      return new Promise<UnlockClaim>((r) => { resolve = r; });
    });
    mount();
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(1));
    api.claimUnlocks.mockImplementation(async () => (leased() ? claim([]) : claim([ev("e1", "one")], "tok-again")));
    const dialog = addDialog();
    await act(async () => resolve(claim([ev("e1", "one")], "tok-short", LEASE)));
    await sleep(1500);
    dialog.remove();
    await sleep(1500);
    // Dropped: this device's claim ran out, and the server has not freed it yet.
    expect(moment()).toBeNull();
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 5000 });
    expect(api.claimUnlocks.mock.results.length).toBeGreaterThanOrEqual(2);
    click("reveal");
    await waitFor(() => expect(api.markUnlocksSeen).toHaveBeenCalledWith("user-a", "tok-again", ["e1"]), { timeout: 2500 });
  }, 12_000);

  /** A server whose lease starts when it stamps the claim (`stampAfter` after the request) and lasts `lease` + `slack`. */
  const leaseServer = (lease: number, stampAfter: number, slack = 0) => {
    let stampedAt = 0;
    const leased = () => stampedAt > 0 && Date.now() - stampedAt < lease + slack;
    api.fetchUnlockPending.mockImplementation(async () => ({ enabled: true, count: leased() ? 0 : 1 }));
    let resolveFirst: () => void = () => undefined;
    api.claimUnlocks.mockImplementationOnce(() => new Promise<UnlockClaim>((r) => {
      resolveFirst = () => { stampedAt = Date.now(); r(claim([ev("e1", "one")], "tok-first", lease)); };
      if (stampAfter >= 0) setTimeout(resolveFirst, stampAfter);
    }));
    return { leased, resolveFirst: () => resolveFirst(), thenServe: () => api.claimUnlocks.mockImplementation(async () => (leased() ? claim([]) : claim([ev("e1", "one")], "tok-again"))) };
  };

  it("a lease the server stamped after the request was sent is waited out, with retries while it still holds it", async () => {
    // Stamped 0.8 s after the request (the reply comes then); the server frees it 1.5 s later than its lease says.
    const server = leaseServer(5_200, 800, 1_500);
    server.thenServe();
    mount();
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(1));
    const blocker = addDialog();
    await sleep(2500);
    blocker.remove();
    expect(moment()).toBeNull();
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 9000 });
    expect(api.claimUnlocks.mock.calls.length).toBeGreaterThanOrEqual(2);
    click("reveal");
    await waitFor(() => expect(api.markUnlocksSeen).toHaveBeenCalledWith("user-a", "tok-again", ["e1"]), { timeout: 2500 });
  }, 20_000);

  it("a claim dropped because matchmaking started is claimed again after the match, once the server frees it", async () => {
    const server = leaseServer(5_200, -1);
    mount();
    await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(1));
    server.thenServe();
    act(() => useGameSessionStore.setState({ stage: "matchmaking" }));
    await act(async () => server.resolveFirst());
    await sleep(300);
    act(() => useGameSessionStore.setState({ stage: "idle" }));
    await sleep(1200);
    // Still the server's: nothing to claim yet.
    expect(moment()).toBeNull();
    await waitFor(() => expect(moment()).toBe("p:one"), { timeout: 8000 });
    expect(api.markUnlocksSeen).not.toHaveBeenCalledWith("user-a", "tok-first", expect.anything());
  }, 15_000);

  it("a moment opening right after a card turned: that card is acknowledged at once and never turned again", async () => {
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one"), ev("e2", "two")]));
    mount();
    await waitFor(() => expect(moment()).toBe("p:one"));
    click("reveal");
    const streak = showMoment("moment");
    await waitFor(() => expect(moment()).toBeNull());
    await waitFor(() => expect(seenIds()).toEqual(["e1"]));
    streak.remove();
    await waitFor(() => expect(moment()).toBe("p:two"), { timeout: 2500 });
    click("reveal");
    click("next");
    await waitFor(() => expect(seenIds()).toEqual(["e1", "e2"]), { timeout: 2500 });
  });

  it("an Equip still running when a moment pauses the unlock: back face up, still busy, one write, then Equipped", async () => {
    const frame = { ...ev("e1", "f"), entry: { key: "p:f", kind: "item", slot: "frame", itemId: "frame_x", owned: true, rarity: "rare", earnedOnly: true } as UnlockEvent["entry"] };
    api.claimUnlocks.mockResolvedValueOnce(claim([frame, ev("e2", "two")]));
    let finish: (v: unknown) => void = () => undefined;
    loadout.set.mockImplementationOnce(() => new Promise((r) => { finish = r; }));
    mount();
    await waitFor(() => expect(moment()).toBe("p:f"));
    click("reveal");
    act(() => { fireEvent.click(document.querySelector("[data-equip]")!); });
    await waitFor(() => expect(document.querySelector("[data-equip]")!.getAttribute("data-equip")).toBe("busy"));
    const streak = showMoment("moment");
    await waitFor(() => expect(moment()).toBeNull());
    streak.remove();
    await waitFor(() => expect(moment()).toBe("p:f"), { timeout: 2500 });
    expect(document.querySelector("[data-moment]")!.hasAttribute("data-face-up")).toBe(true);
    expect(document.querySelector("[data-equip]")!.getAttribute("data-equip")).toBe("busy");
    await act(async () => { fireEvent.click(document.querySelector("[data-equip]")!); });
    expect(loadout.set).toHaveBeenCalledTimes(1);
    await act(async () => finish({ ok: true, loadout: {} }));
    await waitFor(() => expect(document.querySelector("[data-equip]")!.getAttribute("data-equip")).toBe("done"));
    expect(seenIds()).toEqual(["e1"]);
    click("next");
    expect(moment()).toBe("p:two");
    expect(document.querySelector("[data-moment]")!.hasAttribute("data-face-up")).toBe(false);
  });

  it.each([
    ["frame", { key: "p:frame-x", kind: "item", slot: "frame", itemId: "frame_x" }, { frame: "frame_x" }],
    ["stadium", { key: "p:stadium-x", kind: "item", slot: "stadium", itemId: "arena_x" }, { stadium: "arena_x" }],
    ["title", { key: "t:invented_title|grant:7", kind: "title", slot: "title" }, { title: { id: "invented_title", ref: "grant:7" } }],
  ])("Equip on a %s: the loadout write, for the account that claimed it", async (_kind, entry, change) => {
    const e = { ...ev("e1", "x"), entry: { owned: true, rarity: "rare", earnedOnly: true, ...entry } as UnlockEvent["entry"] };
    api.claimUnlocks.mockResolvedValueOnce(claim([e]));
    loadout.set.mockResolvedValueOnce({ ok: true, loadout: {} });
    mount();
    await waitFor(() => expect(document.querySelector("[data-equip]")).not.toBeNull());
    await act(async () => { fireEvent.click(document.querySelector("[data-equip]")!); });
    expect(loadout.set).toHaveBeenCalledWith(change, "user-a");
    await waitFor(() => expect(document.querySelector("[data-equip]")!.getAttribute("data-equip")).toBe("done"));
  });

  it("Equip that the server refuses stays offered; balls and other items get no Equip", async () => {
    const frame = { ...ev("e1", "f"), entry: { key: "p:f", kind: "item", slot: "frame", itemId: "frame_x", owned: true, rarity: "rare", earnedOnly: true } as UnlockEvent["entry"] };
    api.claimUnlocks.mockResolvedValueOnce(claim([frame, ev("e2", "ball")]));
    loadout.set.mockResolvedValueOnce({ ok: false, reason: "not_owned" });
    mount();
    await waitFor(() => expect(moment()).toBe("p:f"));
    await act(async () => { fireEvent.click(document.querySelector("[data-equip]")!); });
    await waitFor(() => expect(document.querySelector("[data-equip]")!.getAttribute("data-equip")).toBe("failed"));
    click("next");
    expect(moment()).toBe("p:ball");
    expect(document.querySelector("[data-equip]")).toBeNull();
  });

  it("Equip after another account signed in writes nothing for it", async () => {
    const frame = { ...ev("e1", "f"), entry: { key: "p:f", kind: "item", slot: "frame", itemId: "frame_x", owned: true, rarity: "rare", earnedOnly: true } as UnlockEvent["entry"] };
    api.claimUnlocks.mockResolvedValueOnce(claim([frame]));
    let finish: (v: unknown) => void = () => undefined;
    loadout.set.mockImplementationOnce(() => new Promise((r) => { finish = r; }));
    mount();
    await waitFor(() => expect(document.querySelector("[data-equip]")).not.toBeNull());
    const button = document.querySelector("[data-equip]")!;
    act(() => { fireEvent.click(button); });
    expect(loadout.set).toHaveBeenCalledWith({ frame: "frame_x" }, "user-a");
    signIn("user-b");
    await act(async () => finish({ ok: true, loadout: {} }));
    expect(button.getAttribute("data-equip")).not.toBe("done");
  });

  it("a card turned in the last second of its claim is acknowledged at once; handed out again, it is acknowledged under the new claim and never flipped again", async () => {
    // A 5.6 s lease: given up here 0.6 s after the request (the 5 s margin). The first /seen never answers.
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one")], "tok-1", 5_600));
    api.markUnlocksSeen.mockImplementationOnce(() => new Promise(() => undefined));
    mount();
    await waitFor(() => expect(moment()).toBe("p:one"));
    click("reveal");
    expect(api.markUnlocksSeen).toHaveBeenCalledWith("user-a", "tok-1", ["e1"]);
    await sleep(900);
    // Past the local deadline: a turned card is not taken away.
    expect(moment()).toBe("p:one");
    click("close");
    await waitFor(() => expect(moment()).toBeNull());
    api.claimUnlocks.mockResolvedValue(claim([ev("e1", "one")], "tok-2"));
    nav.path = "/profile";
    await waitFor(() => expect(api.markUnlocksSeen).toHaveBeenCalledWith("user-a", "tok-2", ["e1"]), { timeout: 3000 });
    await sleep(300);
    expect(moment()).toBeNull();
  }, 10_000);

  it("a /seen with no answer is sent again while the lease holds", async () => {
    api.claimUnlocks.mockResolvedValueOnce(claim([ev("e1", "one")]));
    api.markUnlocksSeen.mockResolvedValueOnce({ ok: false, retry: true });
    mount();
    await waitFor(() => expect(moment()).toBe("p:one"));
    click("reveal");
    expect(api.markUnlocksSeen).toHaveBeenCalledTimes(1);
    click("close");
    await waitFor(() => expect(api.markUnlocksSeen).toHaveBeenCalledTimes(2), { timeout: 3500 });
    expect(api.markUnlocksSeen).toHaveBeenLastCalledWith("user-a", "tok-1", ["e1"]);
    await sleep(500);
    expect(api.markUnlocksSeen).toHaveBeenCalledTimes(2);
  }, 8_000);

  it("a claim whose reply was lost: nothing hammers the server, and the batch is claimed once the server's lease is over", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    try {
      let claimedAt = 0;
      const leased = () => claimedAt > 0 && Date.now() - claimedAt < CLAIM_LEASE_MS;
      api.fetchUnlockPending.mockImplementation(async () => ({ enabled: true, count: leased() ? 0 : 1 }));
      api.claimUnlocks.mockImplementationOnce(async () => {
        claimedAt = Date.now();
        return { ...claim([]), enabled: false, uncertain: true };
      });
      mount();
      await waitFor(() => expect(api.claimUnlocks).toHaveBeenCalledTimes(1));
      api.claimUnlocks.mockImplementation(async () => (leased() ? claim([]) : claim([ev("e1", "one")], "tok-again")));
      await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
      expect(api.claimUnlocks).toHaveBeenCalledTimes(1);
      expect(moment()).toBeNull();
      await act(async () => { await vi.advanceTimersByTimeAsync(CLAIM_LEASE_MS); });
      await waitFor(() => expect(moment()).toBe("p:one"));
    } finally {
      vi.useRealTimers();
    }
  });

  it("feed off: nothing is claimed", async () => {
    api.fetchUnlockPending.mockResolvedValue({ enabled: false, count: 0 });
    mount();
    await waitFor(() => expect(api.fetchUnlockPending).toHaveBeenCalled());
    await sleep(300);
    expect(api.claimUnlocks).not.toHaveBeenCalled();
  });
});
