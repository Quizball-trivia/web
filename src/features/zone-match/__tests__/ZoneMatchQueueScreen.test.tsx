import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The loadout queue is covered in ZoneMatchQueueScreen.items.test.tsx.
vi.mock("@/lib/config", async load => ({ ...await load<typeof import("@/lib/config")>(), SEASON_3_ENABLED: false }));

type Handler = (payload?: unknown) => void;
const socket = vi.hoisted(() => {
  const handlers = new Map<string, Handler[]>();
  return {
    id: "sock-1" as string | undefined,
    connected: true,
    emitted: [] as Array<[string, Record<string, unknown>]>,
    on(event: string, fn: Handler) { handlers.set(event, [...(handlers.get(event) ?? []), fn]); },
    off(event: string, fn: Handler) { handlers.set(event, (handlers.get(event) ?? []).filter((h) => h !== fn)); },
    emit(event: string, payload: Record<string, unknown>) { this.emitted.push([event, payload]); },
    fire(event: string, payload?: unknown) { for (const fn of handlers.get(event) ?? []) fn(payload); },
    reset() { handlers.clear(); this.emitted = []; this.id = "sock-1"; this.connected = true; },
  };
});
const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));
vi.mock("@/lib/realtime/useRealtimeConnection", () => ({ useRealtimeConnection: () => socket }));
vi.mock("@/lib/realtime/realtime-principal", () => ({
  useRealtimePrincipal: () => ({ kind: "member", userId: "u1" }), useEnsureGuestPrincipal: () => "idle",
}));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (k: string) => k }) }));
vi.mock("../search/SearchStadium3D", () => ({ SearchStadium3D: ({ onCancel }: { onCancel: () => void }) => <button type="button" data-searching onClick={onCancel}>cancel</button> }));
vi.mock("../ZoneMatchPrototype", () => ({ ScreenFrame: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("../ZoneMatchCardFace", () => ({ PlaystyleBadge: () => null }));

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ZoneMatchQueueScreen as Screen } from "../ZoneMatchQueueScreen";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import type { SessionStatePayload } from "@/lib/realtime/socket.types";

const session = (queueSearchId: string | null): SessionStatePayload => ({
  state: queueSearchId ? "IN_QUEUE" : "IDLE", activeMatchId: null, waitingLobbyId: null, queueSearchId, openLobbyIds: [], resolvedAt: new Date().toISOString(),
});
const setSession = (queueSearchId: string | null) => act(() => { useRealtimeMatchStore.setState({ sessionState: session(queueSearchId) }); });

/** The screen reads the account's items through react-query (a guest here: nothing is fetched). */
function ZoneMatchQueueScreen() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return <QueryClientProvider client={client}><Screen /></QueryClientProvider>;
}

const sent = (event: string) => socket.emitted.filter(([name]) => name === event).map(([, payload]) => payload);
const find = () => fireEvent.click(document.querySelector("[data-zm-find-match]")!);
const searching = () => document.querySelector("[data-searching]") !== null;

describe("Kick Off queue screen", () => {
  beforeEach(() => { socket.reset(); push.mockReset(); useRealtimeMatchStore.setState({ sessionState: null }); });
  afterEach(() => vi.restoreAllMocks());

  it("starts with its own attempt id and follows only that attempt's search", () => {
    render(<ZoneMatchQueueScreen />);
    find();
    const [{ attemptId }] = sent("zone:search_start");
    expect(typeof attemptId).toBe("string");
    // Another tab's search (a different attempt) never moves this screen.
    act(() => socket.fire("zone:search_state", { state: "searching", searchId: "other", attemptId: "someone-else" }));
    expect(searching()).toBe(false);
    act(() => socket.fire("zone:search_state", { state: "searching", searchId: "s1", attemptId, queuedAt: new Date().toISOString() }));
    expect(searching()).toBe(true);
    // A match made from another search is not this screen's to open.
    act(() => socket.fire("zone:search_state", { state: "matched", searchId: "other", matchId: "m-other" }));
    expect(push).not.toHaveBeenCalled();
    act(() => socket.fire("zone:search_state", { state: "matched", searchId: "s1", attemptId, matchId: "m1" }));
    expect(push).toHaveBeenCalledWith("/sala/m1");
  });

  it("cancels by its attempt (and search) and leaves on the server's idle for it", () => {
    const { unmount } = render(<ZoneMatchQueueScreen />);
    find();
    const [{ attemptId }] = sent("zone:search_start");
    act(() => socket.fire("zone:search_state", { state: "searching", searchId: "s1", attemptId }));
    fireEvent.click(screen.getByText("cancel"));
    expect(sent("zone:search_cancel")).toEqual([{ searchId: "s1", attemptId }]);
    expect(searching()).toBe(true);
    act(() => socket.fire("zone:search_state", { state: "idle", searchId: "s1", attemptId }));
    expect(searching()).toBe(false);
    unmount();
    expect(sent("zone:search_cancel")).toHaveLength(1);
  });

  it("leaving before the first answer cancels that attempt by id", () => {
    const { unmount } = render(<ZoneMatchQueueScreen />);
    find();
    const [{ attemptId }] = sent("zone:search_start");
    unmount();
    expect(sent("zone:search_cancel")).toEqual([{ searchId: "*", attemptId }]);
  });

  it("follows the match of a search it joined from another tab", () => {
    render(<ZoneMatchQueueScreen />);
    find();
    const [{ attemptId }] = sent("zone:search_start");
    act(() => socket.fire("zone:search_state", { state: "searching", searchId: "q", attemptId }));
    act(() => socket.fire("zone:search_state", { state: "matched", searchId: "q", attemptId: "the-other-tab", matchId: "m9" }));
    expect(push).toHaveBeenCalledWith("/sala/m9");
  });

  it("a start sent while offline counts as sent on the connection that delivers it (a later reconnect syncs)", () => {
    socket.connected = false;
    socket.id = undefined;
    render(<ZoneMatchQueueScreen />);
    find();
    const [{ attemptId }] = sent("zone:search_start");
    socket.connected = true;
    socket.id = "sock-1";
    act(() => socket.fire("connect"));
    expect(sent("zone:search_sync")).toEqual([]);
    socket.id = "sock-2";
    act(() => socket.fire("connect"));
    expect(sent("zone:search_sync")).toEqual([{ searchId: null, attemptId }]);
  });

  it("back on a new connection, asks where its search stands and follows the answer", () => {
    render(<ZoneMatchQueueScreen />);
    find();
    const [{ attemptId }] = sent("zone:search_start");
    act(() => socket.fire("zone:search_state", { state: "searching", searchId: "s1", attemptId }));
    // The same connection coming up again asks nothing; a new one does.
    act(() => socket.fire("connect"));
    expect(sent("zone:search_sync")).toEqual([]);
    socket.id = "sock-2";
    act(() => socket.fire("connect"));
    expect(sent("zone:search_sync")).toEqual([{ searchId: "s1", attemptId }]);
    act(() => socket.fire("zone:search_state", { state: "idle", searchId: "s1", attemptId }));
    expect(searching()).toBe(false);
  });

  it("a tab opened while the account is searching follows that search into its match", () => {
    render(<ZoneMatchQueueScreen />);
    // The connection's session state names the account's search (started in another tab).
    setSession("s-other-tab");
    const [ask] = sent("zone:search_sync");
    expect(ask).toEqual({ searchId: "s-other-tab", attemptId: expect.any(String) });
    expect(searching()).toBe(false);
    act(() => socket.fire("zone:search_state", { state: "searching", searchId: "s-other-tab", attemptId: ask.attemptId, queuedAt: new Date().toISOString() }));
    expect(searching()).toBe(true);
    // The match broadcast carries the other tab's attempt: this one follows it by the search id.
    act(() => socket.fire("zone:search_state", { state: "matched", searchId: "s-other-tab", attemptId: "the-other-tab", matchId: "m5" }));
    expect(push).toHaveBeenCalledWith("/sala/m5");
    expect(sent("zone:search_sync")).toHaveLength(1);
  });

  it("follows a search that matched before the server answered it", () => {
    render(<ZoneMatchQueueScreen />);
    setSession("s2");
    act(() => socket.fire("zone:search_state", { state: "matched", searchId: "s2", attemptId: "the-other-tab", matchId: "m6" }));
    expect(push).toHaveBeenCalledWith("/sala/m6");
  });

  it("another game's search (the server says idle) leaves the picker as it is, and is not asked about again", () => {
    render(<ZoneMatchQueueScreen />);
    setSession("ranked-search");
    const [ask] = sent("zone:search_sync");
    act(() => socket.fire("zone:search_state", { state: "idle", searchId: "ranked-search", attemptId: ask.attemptId }));
    expect(searching()).toBe(false);
    setSession("ranked-search");
    expect(sent("zone:search_sync")).toHaveLength(1);
  });

  it("a session state left over from an earlier search never reopens the match that search became", () => {
    act(() => { useRealtimeMatchStore.setState({ sessionState: session("old-search") }); });
    render(<ZoneMatchQueueScreen />);
    const [ask] = sent("zone:search_sync");
    act(() => socket.fire("zone:search_state", { state: "matched", searchId: "old-search", attemptId: ask.attemptId, matchId: "m-old" }));
    expect(push).not.toHaveBeenCalled();
  });

  it("leaving a search it only followed does not cancel it (the tab that started it keeps it)", () => {
    const { unmount } = render(<ZoneMatchQueueScreen />);
    setSession("s3");
    const [ask] = sent("zone:search_sync");
    act(() => socket.fire("zone:search_state", { state: "searching", searchId: "s3", attemptId: ask.attemptId }));
    unmount();
    // By its own attempt id: the server removes only a search started under that id.
    expect(sent("zone:search_cancel")).toEqual([{ searchId: "*", attemptId: ask.attemptId }]);
  });

  it("its own search is never re-asked about through the session state", () => {
    render(<ZoneMatchQueueScreen />);
    find();
    const [{ attemptId }] = sent("zone:search_start");
    act(() => socket.fire("zone:search_state", { state: "searching", searchId: "mine", attemptId }));
    setSession("mine");
    act(() => socket.fire("zone:search_state", { state: "idle", searchId: "mine", attemptId }));
    expect(sent("zone:search_sync")).toEqual([]);
  });
});
