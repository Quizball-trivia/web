import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ZoneMatchRematchPayload } from "@/lib/realtime/socket.types";
import { FullTimeActions, keyMomentOf } from "../ZoneMatchFullTimeExtras";
import { isZoneQueuedMatch } from "../queuedMatch";
import { nextRematchState } from "../useZoneRematch";
import type { GoalMoment } from "../zoneMatch.replay";

const listeners = vi.hoisted(() => new Map<string, Set<(p?: unknown) => void>>());
const socket = vi.hoisted(() => ({
  connected: true, emit: vi.fn(),
  on: (e: string, f: (p?: unknown) => void) => { (listeners.get(e) ?? listeners.set(e, new Set()).get(e)!).add(f); },
  off: (e: string, f: (p?: unknown) => void) => { listeners.get(e)?.delete(f); },
}));
const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => router }));
vi.mock("@/lib/sounds/gameSounds", async (original) => ({ ...(await original<object>()), playSfx: vi.fn() }));

const hear = (state: ZoneMatchRematchPayload["state"], extra: object = {}) => act(() => { for (const f of listeners.get("zone:rematch") ?? []) f({ matchId: "m1", state, ...extra }); });
const onPlayAgain = vi.fn();
const open = () => render(<FullTimeActions rematchOf="m1" opponentName="rustaveli99" label="New opponent" onPlayAgain={onPlayAgain} />);
const rematch = () => screen.queryByRole("button", { name: "Rematch" });
const sent = () => socket.emit.mock.calls.map(([, p]) => (p as { action: string }).action);

beforeEach(() => { vi.useFakeTimers(); listeners.clear(); socket.emit.mockClear(); router.replace.mockClear(); onPlayAgain.mockClear(); sessionStorage.clear(); });
afterEach(() => { act(() => { vi.runOnlyPendingTimers(); }); vi.useRealTimers(); });

describe("rematch at full time", () => {
  it("offers nothing until the server does (an older one never answers)", () => {
    open();
    expect(sent()).toEqual(["look"]);
    expect(rematch()).toBeNull();
    hear("closed");
    expect(rematch()).toBeNull();
    expect(screen.queryByText(/has left/)).toBeNull();
    hear("open");
    expect(rematch()).toBeTruthy();
  });

  it("asks, waits, and goes to the new match", () => {
    open();
    hear("open");
    fireEvent.click(rematch()!);
    expect(sent()).toEqual(["look", "ask"]);
    expect(screen.getByText("Waiting for rustaveli99…")).toBeTruthy();
    fireEvent.click(rematch()!);
    expect(sent()).toHaveLength(2);
    hear("matched", { nextMatchId: "m2" });
    expect(router.replace).toHaveBeenCalledWith("/sala/m2");
    expect(isZoneQueuedMatch("m2")).toBe(true);
  });

  it("says when they want one, and when they have left", () => {
    open();
    hear("open");
    hear("asked");
    expect(screen.getByText("rustaveli99 wants a rematch")).toBeTruthy();
    hear("closed");
    expect(screen.getByText("rustaveli99 has left")).toBeTruthy();
    expect(rematch()).toBeNull();
  });

  it("a match another tab asked for is not opened here", () => {
    open();
    hear("open");
    hear("matched", { nextMatchId: "m2" });
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("asks again on a new connection while waiting", () => {
    open();
    hear("open");
    fireEvent.click(rematch()!);
    act(() => { for (const f of listeners.get("connect") ?? []) f(); });
    expect(sent()).toEqual(["look", "ask", "ask"]);
  });

  it("gives up when no answer ever comes", () => {
    open();
    hear("open");
    fireEvent.click(rematch()!);
    act(() => { vi.advanceTimersByTime(32_100); });
    expect(screen.getByText("rustaveli99 has left")).toBeTruthy();
  });

  it("tells the rival when this player moves on, by a new search", () => {
    open();
    hear("open");
    fireEvent.click(screen.getByRole("button", { name: "New opponent" }));
    expect(sent()).toEqual(["look", "leave"]);
    expect(onPlayAgain).toHaveBeenCalledTimes(1);
  });

  it("tells the rival when this player closes the screen", () => {
    const { unmount } = open();
    hear("open");
    unmount();
    act(() => { vi.advanceTimersByTime(500); });
    expect(sent()).toEqual(["look", "leave"]);
  });

  it("keeps waiting when their ask crosses this one", () => {
    expect(nextRematchState("waiting", { matchId: "m1", state: "asked" })).toBe("waiting");
  });
});

describe("the key moment", () => {
  const goal = (duelNo: number, scorer: "player" | "opponent", player: number, opponent: number) => ({ duelNo, scorer, score: { player, opponent } }) as GoalMoment;
  const goals = [goal(1, "opponent", 0, 1), goal(4, "player", 1, 1), goal(7, "player", 2, 1)];
  it("is the winning goal, or the last one before penalties", () => {
    expect(keyMomentOf(goals, { score: { player: 2, opponent: 1 }, shootout: null }, "player")?.duelNo).toBe(7);
    expect(keyMomentOf(goals.slice(0, 2), { score: { player: 1, opponent: 1 }, shootout: {} as never }, "player")?.duelNo).toBe(4);
  });
  it("is none when a goal was missed here, or nobody scored", () => {
    expect(keyMomentOf(goals.slice(0, 1), { score: { player: 1, opponent: 1 }, shootout: {} as never }, "player")).toBeNull();
    expect(keyMomentOf([], { score: { player: 0, opponent: 0 }, shootout: null }, null)).toBeNull();
  });
});
