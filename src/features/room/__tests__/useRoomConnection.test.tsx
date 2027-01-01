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

import { useRoomConnection, type RoomClientRules } from "../useRoomConnection";

type Word = { type: "word"; attempt: number; text: string };
/** An invented typing game: one command per attempt, settled once the state has moved past that attempt. */
const wordRules: RoomClientRules<Word> = {
  slot: (command) => String(command.attempt),
  settled: (view, command) => (view as { attempt: number }).attempt !== command.attempt,
};
const GAMES = ["word_game"];
const rulesFor = (game: string) => (game === "word_game" ? wordRules : null);

const snapshot = (stateVersion: number, game: string, view: unknown, extra: Record<string, unknown> = {}) => ({
  matchId: "m1", lobbyId: "l1", game, stateVersion, status: "active", phaseToken: 1, phaseDeadlineAt: null,
  serverNow: new Date(Date.now() + stateVersion).toISOString(), me: { userId: "u1", admitted: true, active: true, seat: 0, slot: 0, ready: true },
  seats: [], view, result: null, ...extra,
});
const atGate = (game: string) => snapshot(1, game, null, { status: "ready", me: { userId: "u1", admitted: false, active: true, seat: null, slot: 0, ready: false } });
const sent = (event: string) => socket.emitted.filter(([name]) => name === event).map(([, payload]) => payload as Record<string, unknown>);

describe("useRoomConnection", () => {
  beforeEach(() => { socket.reset(); vi.useFakeTimers(); });
  afterEach(() => vi.useRealTimers());

  it("readies for a game it can draw, and every ready and resync lists the games it can draw", () => {
    renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", atGate("word_game")));
    expect(sent("room:ready")).toEqual([{ matchId: "m1", locale: "es", games: ["word_game"] }]);
    expect(sent("room:resync")).toEqual([{ matchId: "m1", locale: "es", games: ["word_game"] }]);
  });

  it("a new games array on every render does not reconnect or resync again", () => {
    const { rerender } = renderHook(() => useRoomConnection("m1", ["word_game"], rulesFor));
    rerender();
    rerender();
    expect(sent("room:resync")).toHaveLength(1);
  });

  it("never readies for a game this build cannot draw, however long the gate stays open", () => {
    renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", atGate("a_newer_game")));
    act(() => { vi.advanceTimersByTime(20_000); });
    expect(sent("room:ready")).toEqual([]);
  });

  it("sends one command per slot and frees the slot when the state settles it", () => {
    const { result } = renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", snapshot(1, "word_game", { attempt: 0 })));
    act(() => result.current.send({ type: "word", attempt: 0, text: "one" }));
    // The same attempt again while the first is in flight: nothing new is sent.
    act(() => result.current.send({ type: "word", attempt: 0, text: "two" }));
    expect(sent("room:command")).toHaveLength(1);
    expect(result.current.inFlight).toBe(1);
    act(() => socket.fire("room:state", snapshot(2, "word_game", { attempt: 1 })));
    expect(result.current.inFlight).toBe(0);
    act(() => result.current.send({ type: "word", attempt: 1, text: "three" }));
    expect(sent("room:command").map((c) => (c.command as Word).text)).toEqual(["one", "three"]);
  });

  it("a command whose answer never came stays held but not busy, and a retry sends it again as itself (same id)", () => {
    const { result } = renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", snapshot(1, "word_game", { attempt: 0 })));
    act(() => result.current.send({ type: "word", attempt: 0, text: "one" }));
    expect(result.current.isSlotBusy("0")).toBe(true);
    act(() => { vi.advanceTimersByTime(5_000); });
    // The resync shows the slot still open: held (no second, different command), but the input may retry it.
    act(() => socket.fire("room:state", snapshot(2, "word_game", { attempt: 0 })));
    expect(result.current.isSlotPending("0")).toBe(true);
    expect(result.current.isSlotBusy("0")).toBe(false);
    act(() => result.current.resendRetained());
    const commands = sent("room:command");
    expect(commands).toHaveLength(2);
    expect(commands[1].commandId).toBe(commands[0].commandId);
    expect((commands[1].command as Word).text).toBe("one");
    expect(result.current.isSlotBusy("0")).toBe(true);
  });

  it("says which commands a returning connection sent again: an unanswered one, not one the server already took", () => {
    const { result } = renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", snapshot(1, "word_game", { attempt: 0 })));
    const command: Word = { type: "word", attempt: 0, text: "one" };
    act(() => result.current.send(command));
    expect(result.current.resentOnConnect).toEqual([]);
    act(() => { socket.fire("disconnect", undefined); socket.fire("connect", undefined); });
    expect(sent("room:command")).toHaveLength(2);
    const first = result.current.resentOnConnect;
    expect(first).toEqual([command]);
    // Taken, its state still missing: the next connect sends nothing, and says nothing new.
    act(() => socket.fire("room:command_result", { matchId: "m1", commandId: sent("room:command")[0].commandId, ok: true }));
    act(() => { socket.fire("disconnect", undefined); socket.fire("connect", undefined); });
    expect(sent("room:command")).toHaveLength(2);
    expect(result.current.resentOnConnect).toBe(first);
  });

  it("a game may let its own command go out again sooner", () => {
    const quick = (game: string) => { const rules = rulesFor(game); return rules && ({ ...rules, giveUpMs: () => 1_200 } as unknown as RoomClientRules<never>); };
    const { result } = renderHook(() => useRoomConnection("m1", GAMES, quick));
    act(() => socket.fire("room:state", snapshot(1, "word_game", { attempt: 0 })));
    act(() => result.current.send({ type: "word", attempt: 0, text: "one" } as never));
    act(() => { vi.advanceTimersByTime(1_100); });
    expect(result.current.isSlotBusy("0")).toBe(true);
    act(() => { vi.advanceTimersByTime(200); });
    expect(result.current.isSlotBusy("0")).toBe(false);
    act(() => result.current.resendRetained());
    const commands = sent("room:command");
    expect(commands.map((c) => c.commandId)).toEqual([commands[0].commandId, commands[0].commandId]);
  });

  it("several commands at once: each is settled, refused or retried by its own answer", () => {
    const names: RoomClientRules<Word> = { slot: (c) => c.text, settled: () => false, acceptSettles: true };
    const { result } = renderHook(() => useRoomConnection("m1", GAMES, () => names as RoomClientRules<never>));
    act(() => socket.fire("room:state", snapshot(1, "word_game", { attempt: 0 })));
    act(() => { for (const text of ["a", "b", "c"]) result.current.send({ type: "word", attempt: 0, text } as never); });
    const ids = sent("room:command").map((c) => c.commandId);
    act(() => socket.fire("room:command_result", { matchId: "m1", commandId: ids[0], ok: true }));
    act(() => socket.fire("room:command_result", { matchId: "m1", commandId: ids[1], ok: false, code: "not_on_list" }));
    expect(result.current.error).toBe("not_on_list");
    expect(result.current.refused).toEqual({ type: "word", attempt: 0, text: "b" });
    // Only the one whose answer never came is sent again when the connection returns.
    act(() => socket.fire("connect", undefined));
    expect(sent("room:command").slice(3).map((c) => c.commandId)).toEqual([ids[2]]);
  });

  it("a refused command frees its slot at once", () => {
    const { result } = renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", snapshot(1, "word_game", { attempt: 0 })));
    act(() => result.current.send({ type: "word", attempt: 0, text: "one" }));
    const [first] = sent("room:command");
    act(() => socket.fire("room:command_result", { matchId: "m1", commandId: first.commandId, ok: false, code: "stale_round" }));
    expect(result.current.inFlight).toBe(0);
    expect(result.current.retained).toBeNull();
  });

  it("a command refused for being behind asks for the current state; other refusals do not", () => {
    const { result } = renderHook(() => useRoomConnection("m1", GAMES, rulesFor));
    act(() => socket.fire("room:state", snapshot(1, "word_game", { attempt: 0 })));
    const before = sent("room:resync").length;
    act(() => result.current.send({ type: "word", attempt: 0, text: "one" }));
    act(() => socket.fire("room:command_result", { matchId: "m1", commandId: sent("room:command")[0].commandId, ok: false, code: "invalid" }));
    expect(sent("room:resync")).toHaveLength(before);
    act(() => result.current.send({ type: "word", attempt: 0, text: "two" }));
    act(() => socket.fire("room:command_result", { matchId: "m1", commandId: sent("room:command")[1].commandId, ok: false, code: "stale_turn" }));
    expect(sent("room:resync")).toHaveLength(before + 1);
  });
});
