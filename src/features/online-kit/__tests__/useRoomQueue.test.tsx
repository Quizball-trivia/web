import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const replace = vi.fn();
const socket = vi.hoisted(() => {
  const handlers = new Map<string, Set<(payload?: unknown) => void>>();
  return {
    handlers, connected: true, emit: vi.fn(),
    on: (event: string, fn: (payload?: unknown) => void) => { handlers.set(event, (handlers.get(event) ?? new Set()).add(fn)); },
    off: (event: string, fn: (payload?: unknown) => void) => { handlers.get(event)?.delete(fn); },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace }) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en" }) }));
vi.mock("@/lib/realtime/realtime-principal", () => ({ useEnsureGuestPrincipal: () => "ready", useRealtimePrincipal: () => ({ kind: "member", userId: "member-1" }) }));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));
vi.mock("@/lib/realtime/useRealtimeConnection", () => ({ useRealtimeConnection: () => socket }));

const { useRoomQueue, SETTLE_MS, SETTLE_TRIES, FOUND_MS } = await import("../useRoomQueue");

const say = (event: string, payload: unknown) => act(() => { socket.handlers.get(event)?.forEach((fn) => fn(payload)); });
const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const searchId = () => socket.emit.mock.calls.filter(([event]) => event === "room:search_start").at(-1)![1].searchId as string;
const state = (over: object) => ({ game: "pistas", serverNow: new Date().toISOString(), ...over });

beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); socket.handlers.clear(); sessionStorage.clear(); });
afterEach(() => vi.useRealTimers());

describe("a search's error is said only once it really failed", () => {
  it("an unanswered start whose match then begins never shows the error", async () => {
    const { result } = renderHook(() => useRoomQueue("pistas"));
    act(() => result.current.start());
    await pass(10_500);
    expect(result.current).toMatchObject({ error: null, settling: true });
    say("room:search_state", state({ state: "found", searchId: searchId(), matchId: "match-1", opponent: null }));
    expect(result.current).toMatchObject({ phase: "found", error: null, settling: false });
    await pass(FOUND_MS + SETTLE_MS * SETTLE_TRIES);
    expect(push).toHaveBeenCalledWith("/sala/match-1");
    expect(result.current.error).toBeNull();
  });

  it("the server says nothing is open: the error comes after one wait", async () => {
    const { result } = renderHook(() => useRoomQueue("pistas"));
    act(() => result.current.start());
    await pass(10_100);
    say("room:search_state", state({ state: "idle", searchId: null }));
    expect(result.current.error).toBeNull();
    await pass(SETTLE_MS);
    expect(result.current).toMatchObject({ error: "default", settling: false, phase: "idle" });
  });

  it("a server that never answers is asked a few times, then the error is shown", async () => {
    const { result } = renderHook(() => useRoomQueue("pistas"));
    act(() => result.current.start());
    await pass(10_100 + SETTLE_MS * (SETTLE_TRIES - 1));
    expect(result.current.error).toBeNull();
    await pass(SETTLE_MS);
    expect(result.current.error).toBe("default");
  });

  it("'already in a match' waits for that match; a reason the server gives is shown at once", async () => {
    const { result } = renderHook(() => useRoomQueue("pistas"));
    act(() => result.current.start());
    say("session:blocked", { operation: "room:search_start" });
    expect(result.current).toMatchObject({ error: null, settling: true });
    act(() => result.current.start());
    expect(result.current.settling).toBe(false);
    say("room:search_state", state({ state: "idle", searchId: searchId(), reason: "no_opponent" }));
    expect(result.current).toMatchObject({ error: "no_opponent", settling: false });
  });
});

describe("an online table's search counts the people at its table", () => {
  it("follows the server's count while searching, forgets it when the search ends, and opens after the table's found moment", async () => {
    const { result } = renderHook(() => useRoomQueue("football_treble", { foundMs: 5_000 }));
    act(() => result.current.start());
    expect(result.current.seated).toBeNull();
    const id = searchId();
    say("room:search_state", state({ game: "football_treble", state: "searching", searchId: id, seated: 1 }));
    expect(result.current.seated).toBe(1);
    say("room:search_state", state({ game: "football_treble", state: "searching", searchId: id, seated: 3 }));
    expect(result.current.seated).toBe(3);
    // A state without a count (a reload's sync before the next pass) keeps the last one.
    say("room:search_state", state({ game: "football_treble", state: "searching", searchId: id }));
    expect(result.current.seated).toBe(3);
    say("room:search_state", state({ game: "football_treble", state: "found", searchId: id, matchId: "table-1", opponents: [] }));
    await pass(FOUND_MS);
    expect(push).not.toHaveBeenCalled();
    await pass(5_000 - FOUND_MS);
    expect(push).toHaveBeenCalledWith("/sala/table-1");
  });

  it("an ended search drops its count", () => {
    const { result } = renderHook(() => useRoomQueue("football_treble"));
    act(() => result.current.start());
    const id = searchId();
    say("room:search_state", state({ game: "football_treble", state: "searching", searchId: id, seated: 2 }));
    say("room:search_state", state({ game: "football_treble", state: "idle", searchId: id, reason: "cancelled" }));
    expect(result.current).toMatchObject({ seated: null, phase: "idle" });
  });
});

it("a reloaded page's search refused over a waiting room goes to Play; a pressed one says why it failed", async () => {
  const { result } = renderHook(() => useRoomQueue("pistas"));
  act(() => result.current.start({ resume: true }));
  expect(socket.emit).toHaveBeenLastCalledWith("room:search_start", expect.objectContaining({ resume: true }));
  say("session:blocked", { operation: "room:search_start", reason: "ACTIVE_MATCH", stateSnapshot: { waitingLobbyId: "room-1" } });
  expect(replace).toHaveBeenCalledWith("/play");
  expect(result.current).toMatchObject({ error: null, settling: false });
  replace.mockClear();
  act(() => result.current.start());
  expect(socket.emit.mock.calls.at(-1)![1]).not.toHaveProperty("resume");
  say("session:blocked", { operation: "room:search_start", reason: "ACTIVE_MATCH", stateSnapshot: { waitingLobbyId: null } });
  expect(replace).not.toHaveBeenCalled();
  expect(result.current.settling).toBe(true);
});

it("a reloaded page's search refused over another game's search goes to Play", async () => {
  const { result } = renderHook(() => useRoomQueue("pistas"));
  replace.mockClear();
  act(() => result.current.start({ resume: true }));
  say("session:blocked", { operation: "room:search_start", reason: "QUEUE_UNAVAILABLE", stateSnapshot: { waitingLobbyId: null, queueSearchId: "s9" } });
  expect(replace).toHaveBeenCalledWith("/play");
});
