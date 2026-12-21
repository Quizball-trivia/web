import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "@/messages/en.json";
import { useFriendRoomHandoffStore } from "@/stores/friendRoomHandoff.store";
import { ActiveRoomBanner } from "../ActiveRoomBanner";

const env = vi.hoisted(() => ({ path: "/play", connected: true, emit: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), usePathname: () => env.path }));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => ({ emit: env.emit }) }));
vi.mock("@/lib/realtime/connection-health", () => ({ useRealtimeConnectionHealth: () => ({ connected: env.connected }) }));

const store = () => useFriendRoomHandoffStore.getState();
const found = (matchId: string) => store().setFound({ matchId, game: "zone_match", lobbyId: "l1" } as never);
const link = () => screen.queryByRole("link", { name: en.appShell.rejoin });

describe("the way back into a running room match", () => {
  beforeEach(() => {
    store().reset();
    useFriendRoomHandoffStore.setState({ endedIds: [] });
    env.path = "/play"; env.connected = true; env.emit.mockClear();
  });

  it("asks the server first and shows the link only on its word", () => {
    found("m1");
    render(<ActiveRoomBanner />);
    expect(env.emit).toHaveBeenCalledWith("room:pointer");
    expect(link()).toBeNull();
    act(() => { found("m1"); store().answered(true, 1); });
    expect(link()).toHaveAttribute("href", "/sala/m1");
    act(() => store().ended("m1"));
    expect(link()).toBeNull();
  });

  it("no live match in the answer: nothing", () => {
    found("m1");
    render(<ActiveRoomBanner />);
    act(() => { store().ended(); store().answered(false, 1); });
    expect(link()).toBeNull();
  });

  it.each(["/sala/m1", "/friend/room/ABC"])("stays out of %s, which follows the match itself", (path) => {
    env.path = path;
    found("m1");
    render(<ActiveRoomBanner />);
    expect(env.emit).not.toHaveBeenCalled();
    expect(link()).toBeNull();
  });

  it("a match this player left is not offered again", () => {
    found("m1");
    store().setSittingOut({ matchId: "m1", lobbyId: "l1" });
    render(<ActiveRoomBanner />);
    act(() => store().answered(true, 1));
    expect(link()).toBeNull();
  });
});
