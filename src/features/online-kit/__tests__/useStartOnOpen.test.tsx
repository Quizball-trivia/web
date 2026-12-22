import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const reload = vi.hoisted(() => ({ next: false }));
vi.mock("@/lib/realtime/pageReload", () => ({ takePageReload: () => { const was = reload.next; reload.next = false; return was; } }));

import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import { useStartOnOpen } from "../useStartOnOpen";

const start = vi.fn();
const leave = vi.fn();
const open = (phase: "idle" | "searching" = "idle") => renderHook(({ synced }: { synced: boolean }) => useStartOnOpen({ ready: true, synced, phase, start }, leave), { initialProps: { synced: false } });

describe("a room game's search on opening the screen", () => {
  beforeEach(() => { start.mockClear(); leave.mockClear(); reload.next = false; useRealtimeMatchStore.setState({ sessionState: { waitingLobbyId: "room-1" } as never }); });

  it("starts once the server has answered, also from a waiting room when it was pressed", () => {
    const view = open();
    expect(start).not.toHaveBeenCalled();
    view.rerender({ synced: true });
    view.rerender({ synced: true });
    expect([start.mock.calls.length, leave.mock.calls.length]).toEqual([1, 0]);
  });

  it("follows a running search instead", () => {
    open("searching").rerender({ synced: true });
    expect(start).not.toHaveBeenCalled();
  });

  it("a reload never takes the player out of a room joined in another tab", () => {
    reload.next = true;
    open().rerender({ synced: true });
    expect([start.mock.calls.length, leave.mock.calls.length]).toEqual([0, 1]);
    useRealtimeMatchStore.setState({ sessionState: { waitingLobbyId: null } as never });
    reload.next = true;
    open().rerender({ synced: true });
    expect(start).toHaveBeenCalledOnce();
  });
});
