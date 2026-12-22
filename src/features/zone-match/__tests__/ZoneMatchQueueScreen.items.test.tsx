import { StrictMode } from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (payload?: unknown) => void;
const socket = vi.hoisted(() => {
  const handlers = new Map<string, Handler[]>();
  return {
    id: "sock-1" as string | undefined,
    connected: true,
    emitted: [] as Array<[string, Record<string, unknown> | undefined]>,
    on(event: string, fn: Handler) { handlers.set(event, [...(handlers.get(event) ?? []), fn]); },
    off(event: string, fn: Handler) { handlers.set(event, (handlers.get(event) ?? []).filter((h) => h !== fn)); },
    emit(event: string, payload?: Record<string, unknown>) { this.emitted.push([event, payload]); },
    fire(event: string, payload?: unknown) { for (const fn of handlers.get(event) ?? []) fn(payload); },
    reset() { handlers.clear(); this.emitted = []; },
  };
});
const account = vi.hoisted(() => ({ signedIn: true, lockerFailed: false }));
vi.mock("@/lib/config", async (original) => ({ ...(await original<object>()), SEASON_3_ENABLED: true }));
const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));
vi.mock("@/lib/realtime/useRealtimeConnection", () => ({ useRealtimeConnection: () => socket }));
vi.mock("@/lib/realtime/realtime-principal", () => ({ useRealtimePrincipal: () => ({ kind: "member", userId: "u1" }), useEnsureGuestPrincipal: () => "idle" }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (k: string) => k === "playSeason3.quizMatch" ? "Kick Off" : k }) }));
vi.mock("../search/SearchStadium3D", () => ({ SearchStadium3D: ({ reveal, onCancel }: { reveal?: boolean; onCancel: () => void }) => <button data-searching data-found={reveal ? "yes" : "no"} onClick={onCancel} /> }));
vi.mock("../ZoneMatchPrototype", () => ({ ScreenFrame: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("../ZoneMatchCardFace", () => ({ PlaystyleBadge: () => null }));
vi.mock("@/features/play-redesign/cosmetics/CosmeticsShop", () => ({ LoadoutChips: () => null }));
vi.mock("@/features/play-redesign/cosmetics/GameShops", () => ({ QuizMatchShopSheet: () => null }));
vi.mock("@/features/play-redesign/cosmetics/quizMatchItems", () => ({
  LOCKER_ERROR: "Couldn't load your items",
  useQuizMatchItems: () => ({
    server: true, signedIn: account.signedIn, ready: !account.lockerFailed, failed: account.lockerFailed, coins: 500,
  }),
}));

const reload = vi.hoisted(() => ({ next: false }));
vi.mock("@/lib/realtime/pageReload", () => ({ takePageReload: () => { const was = reload.next; reload.next = false; return was; } }));

import { ZoneMatchQueueScreen } from "../ZoneMatchQueueScreen";
import { retireStadiumHandoff, stadiumHandoff } from "../search/stadiumHandoff";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";

const starts = () => socket.emitted.filter(([name]) => name === "zone:search_start").map(([, p]) => p!);
const cancels = () => socket.emitted.filter(([name]) => name === "zone:search_cancel").map(([, p]) => p!);
// The search starts once this connection's session state is in.
const searching = async () => {
  act(() => socket.fire("session:state", {}));
  await waitFor(() => expect(starts()).toHaveLength(1));
};
const followSession = (queueSearchId: string) =>
  act(() => useRealtimeMatchStore.setState({ sessionState: { queueSearchId } as never }));

describe("Kick Off queue (Season 3)", () => {
  beforeEach(() => {
    socket.reset(); replace.mockClear(); account.signedIn = true; account.lockerFailed = false; sessionStorage.clear();
    socket.connected = true;
    useRealtimeMatchStore.setState({ sessionState: null });
  });

  it("a reload while in a friend room (joined in another tab) goes to Play; a press there still searches", async () => {
    const inRoom = { queueSearchId: null, waitingLobbyId: "room-1" } as never;
    reload.next = true;
    const view = render(<ZoneMatchQueueScreen />);
    act(() => { useRealtimeMatchStore.setState({ sessionState: inRoom }); socket.fire("session:state", {}); });
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/play"));
    expect(starts()).toHaveLength(0);
    view.unmount();
    render(<ZoneMatchQueueScreen />);
    act(() => { useRealtimeMatchStore.setState({ sessionState: inRoom }); });
    await searching();
  });

  it("a reloaded page whose session says nothing of a room yet lets the server decide; a refusal goes to Play", async () => {
    reload.next = true;
    render(<ZoneMatchQueueScreen />);
    await searching();
    expect(starts()[0]).toMatchObject({ resume: true });
    act(() => socket.fire("session:blocked", { operation: "zone:search_start", stateSnapshot: { waitingLobbyId: "room-1" } }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/play"));
  });

  it("searches immediately with only the attempt id", async () => {
    render(<StrictMode><ZoneMatchQueueScreen /></StrictMode>);
    expect(socket.emitted.some(([name]) => name === "zone:queue_info")).toBe(false);
    expect(document.querySelector("[data-zm-find-match]")).toBeNull();
    expect(document.querySelector("[data-searching]")).not.toBeNull();
    expect(document.querySelector("[data-helpline-card]")).toBeNull();
    await searching();
    expect(starts()).toEqual([{ attemptId: expect.any(String) }]);
  });

  it("hands its stadium to the room it opens, even when the match comes in the same batch as the first answer", async () => {
    render(<ZoneMatchQueueScreen />);
    await searching();
    const attemptId = starts()[0].attemptId;
    act(() => {
      socket.fire("zone:search_state", { state: "searching", searchId: "s1", attemptId, helplines: ["fifty"] });
      socket.fire("zone:search_state", { state: "matched", searchId: "s1", attemptId, matchId: "m1" });
    });
    // Found: the search says so (no clock, no Cancel) while the room loads.
    expect(document.querySelector("[data-found]")?.getAttribute("data-found")).toBe("yes");
    const handoff = stadiumHandoff("m1");
    expect(handoff?.mystery.name).toBe("???");
    expect(stadiumHandoff("m2")).toBeNull();
    retireStadiumHandoff("m1");
    expect(stadiumHandoff("m1")).toBeNull();
  });

  it("cancels an acknowledged search and exits without requeueing", async () => {
    render(<ZoneMatchQueueScreen />);
    await searching();
    const attemptId = starts()[0].attemptId;
    act(() => socket.fire("zone:search_state", { state: "searching", searchId: "s1", attemptId }));
    fireEvent.click(document.querySelector("[data-searching]")!);
    expect(socket.emitted).toContainEqual(["zone:search_cancel", { searchId: "s1", attemptId }]);
    act(() => socket.fire("zone:search_state", { state: "idle", searchId: "s1", attemptId }));
    expect(replace).toHaveBeenCalledWith("/play");
    expect(starts()).toHaveLength(1);
  });

  it("cancels a pending start at once (once) and ignores what the queue says after", async () => {
    const { unmount } = render(<ZoneMatchQueueScreen />);
    await searching();
    const attemptId = starts()[0].attemptId;
    fireEvent.click(document.querySelector("[data-searching]")!);
    expect(replace).toHaveBeenCalledWith("/play");
    expect(cancels()).toEqual([{ searchId: "*", attemptId }]);
    act(() => socket.fire("zone:search_state", { state: "matched", searchId: "s1", attemptId, matchId: "m1" }));
    expect(replace).not.toHaveBeenCalledWith("/sala/m1");
    unmount();
    expect(cancels()).toHaveLength(1);
  });

  it("does not start before this connection's session state is in", async () => {
    render(<ZoneMatchQueueScreen />);
    await act(() => new Promise((r) => setTimeout(r, 50)));
    expect(starts()).toHaveLength(0);
    await searching();
  });

  it.each([
    ["error", { code: "ZONE_QUEUE_UNAVAILABLE", message: "off" }],
    ["session:blocked", { reason: "ACTIVE_MATCH", message: "busy", operation: "zone:search_start" }],
  ])("leaves when the server refuses the start (%s)", async (event, payload) => {
    render(<ZoneMatchQueueScreen />);
    await searching();
    act(() => socket.fire(event, payload));
    expect(replace).toHaveBeenCalledWith("/play");
    expect(cancels()).toEqual([{ searchId: "*", attemptId: starts()[0].attemptId }]);
  });

  it("ignores a refusal of another operation", async () => {
    render(<ZoneMatchQueueScreen />);
    await searching();
    act(() => socket.fire("session:blocked", { reason: "ACTIVE_MATCH", message: "busy", operation: "lobby:create" }));
    act(() => socket.fire("error", { code: "MATCH_ABANDONED", message: "x" }));
    expect(replace).not.toHaveBeenCalled();
  });

  it("follows the account's search, and goes back to Play (no new search) when the server says it is gone", async () => {
    render(<ZoneMatchQueueScreen />);
    followSession("s9");
    act(() => socket.fire("session:state", {}));
    const sync = socket.emitted.find(([name]) => name === "zone:search_sync")?.[1];
    expect(sync).toMatchObject({ searchId: "s9" });
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(starts()).toHaveLength(0);
    act(() => socket.fire("zone:search_state", { state: "idle", searchId: "s9", attemptId: sync!.attemptId }));
    expect(replace).toHaveBeenCalledWith("/play");
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(starts()).toHaveLength(0);
  });

  it("goes back to Play when the question about the account's search fails", async () => {
    render(<ZoneMatchQueueScreen />);
    followSession("s9");
    act(() => socket.fire("session:state", {}));
    act(() => socket.fire("error", { code: "ZONE_SEARCH_BUSY", message: "busy" }));
    expect(replace).toHaveBeenCalledWith("/play");
    expect(starts()).toHaveLength(0);
  });

  it("follows a search the account already has to its match", async () => {
    render(<ZoneMatchQueueScreen />);
    followSession("s9");
    act(() => socket.fire("session:state", {}));
    act(() => socket.fire("zone:search_state", { state: "matched", searchId: "s9", matchId: "m9" }));
    expect(replace).toHaveBeenCalledWith("/sala/m9");
    expect(starts()).toHaveLength(0);
  });

  it("leaves when the followed search is cancelled in another tab", async () => {
    render(<ZoneMatchQueueScreen />);
    followSession("s9");
    act(() => socket.fire("session:state", {}));
    act(() => socket.fire("zone:search_state", { state: "idle", searchId: "s9" }));
    expect(replace).toHaveBeenCalledWith("/play");
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(starts()).toHaveLength(0);
  });

  it("a guest plays without helplines", async () => {
    account.signedIn = false;
    render(<ZoneMatchQueueScreen />);
    await searching();
    expect(starts()[0]).not.toHaveProperty("helplines");
  });

  it("a locker that could not be read still starts the search, without helplines", async () => {
    account.lockerFailed = true;
    render(<ZoneMatchQueueScreen />);
    expect(document.querySelector("[data-zm-queue]")).toBeNull();
    await searching();
    expect(starts()).toHaveLength(1);
    expect(starts()[0].helplines ?? []).toEqual([]);
  });
});
