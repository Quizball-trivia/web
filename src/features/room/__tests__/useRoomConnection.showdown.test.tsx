import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (payload: unknown) => void;
const socket = vi.hoisted(() => {
  const handlers = new Map<string, Handler[]>();
  return {
    connected: true,
    emitted: [] as Array<[string, unknown]>,
    on(event: string, fn: Handler) { handlers.set(event, [...(handlers.get(event) ?? []), fn]); },
    off(event: string, fn: Handler) { handlers.set(event, (handlers.get(event) ?? []).filter((h) => h !== fn)); },
    emit(event: string, payload: unknown) { this.emitted.push([event, payload]); },
    fire(event: string, payload: unknown) { for (const fn of handlers.get(event) ?? []) fn(payload); },
    reset() { handlers.clear(); this.emitted = []; },
  };
});
vi.mock("@/lib/realtime/useRealtimeConnection", () => ({ useRealtimeConnection: () => socket }));
vi.mock("@/lib/realtime/realtime-principal", () => ({ useRealtimePrincipal: () => ({ kind: "guest", userId: "u1" }), useEnsureGuestPrincipal: () => "idle" }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "es", t: (k: string) => k }) }));
vi.mock("@/lib/config", async (original) => ({ ...(await original<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));

import { useRoomConnection, type RoomClientRules } from "../useRoomConnection";
import { ROOM_SHOWDOWN_MS, roomShowdownHoldMs } from "../roomShowdown";

const rules: RoomClientRules<{ type: "x" }> = { slot: () => "x", settled: () => true };
const rulesFor = () => rules;
const GAMES = ["word_game", "zone_match"];

const seat = (userId: string, slot: number) => ({ userId, username: userId, slot, seat: null, active: true, ready: userId !== "u1", connected: true });
const atGate = (game: string, seats: number, version = 1) => ({
  matchId: "m1", lobbyId: null, game, stateVersion: version, status: "ready", phaseToken: 1, phaseDeadlineAt: null,
  serverNow: new Date(Date.now() + version).toISOString(), me: { userId: "u1", admitted: false, active: true, seat: null, slot: 0, ready: false },
  seats: Array.from({ length: seats }, (_, i) => seat(i === 0 ? "u1" : `u${i + 1}`, i)), view: null, result: null,
});
const readies = () => socket.emitted.filter(([name]) => name === "room:ready");

describe("useRoomConnection under Season 3: the 1v1 showdown", () => {
  beforeEach(() => { socket.reset(); vi.useFakeTimers(); });
  afterEach(() => vi.useRealTimers());

  it("a 1v1 seat says ready only once its showdown has played, also across new states of the gate", () => {
    renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", atGate("word_game", 2)));
    expect(readies()).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(ROOM_SHOWDOWN_MS - 100); });
    act(() => socket.fire("room:state", atGate("word_game", 2, 2)));
    expect(readies()).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(100); });
    expect(readies()).toHaveLength(1);
  });

  it("a gate near its deadline gets the ready in time (the hold is cut short, or skipped)", () => {
    renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    const late = { ...atGate("word_game", 2), serverNow: new Date(Date.now()).toISOString(), phaseDeadlineAt: new Date(Date.now() + 4_000).toISOString() };
    act(() => socket.fire("room:state", late));
    act(() => { vi.advanceTimersByTime(1_000); });
    expect(readies()).toHaveLength(1);
    socket.reset();
    const { unmount } = renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", { ...late, phaseDeadlineAt: new Date(Date.now() + 2_000).toISOString() }));
    act(() => { vi.advanceTimersByTime(0); });
    expect(readies()).toHaveLength(1);
    unmount();
  });

  it("a newer state with less time left brings the held ready forward (never later)", () => {
    renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    const at = (remaining: number, version: number) => ({ ...atGate("word_game", 2, version), serverNow: new Date(Date.now()).toISOString(), phaseDeadlineAt: new Date(Date.now() + remaining).toISOString() });
    act(() => socket.fire("room:state", at(6_900, 1)));
    act(() => { vi.advanceTimersByTime(200); });
    act(() => socket.fire("room:state", at(3_300, 2)));
    act(() => { vi.advanceTimersByTime(300); });
    expect(readies()).toHaveLength(1);
    socket.reset();
    const { unmount } = renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", at(20_000, 1)));
    act(() => { vi.advanceTimersByTime(1_000); });
    act(() => socket.fire("room:state", at(19_000, 2)));
    act(() => { vi.advanceTimersByTime(ROOM_SHOWDOWN_MS - 1_100); });
    expect(readies()).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(100); });
    expect(readies()).toHaveLength(1);
    unmount();
  });

  it("a friend room of two (no search before it) says ready at once", () => {
    renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", { ...atGate("word_game", 2), lobbyId: "lobby-1" }));
    expect(readies()).toHaveLength(1);
  });

  it("a match that turns fatal during the hold is never readied", () => {
    renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", atGate("word_game", 2)));
    act(() => socket.fire("room:error", { matchId: "m1", code: "not_in_match", message: "x" }));
    act(() => { vi.advanceTimersByTime(ROOM_SHOWDOWN_MS + 5_000); });
    expect(readies()).toHaveLength(0);
  });

  it("a table of three, and Kick Off (its own showdown stage), say ready at once", () => {
    renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", atGate("word_game", 3)));
    expect(readies()).toHaveLength(1);
    socket.reset();
    const { unmount } = renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", atGate("zone_match", 2)));
    expect(readies().length).toBeGreaterThan(0);
    unmount();
  });
});

describe("roomShowdownHoldMs", () => {
  it("holds the whole showdown with time to spare, less near the deadline, none past it", () => {
    const now = Date.parse("2026-12-21T00:00:00Z");
    const at = (ms: number) => new Date(now + ms).toISOString();
    expect(roomShowdownHoldMs(at(20_000), now)).toBe(ROOM_SHOWDOWN_MS);
    expect(roomShowdownHoldMs(at(4_000), now)).toBe(1_000);
    expect(roomShowdownHoldMs(at(1_000), now)).toBe(0);
    expect(roomShowdownHoldMs(null, now)).toBe(ROOM_SHOWDOWN_MS);
  });
});
