import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "@/messages/en.json";
import { useFootballGridStore } from "@/stores/footballGrid.store";
import { ActiveGridBanner } from "../ActiveGridBanner";
import { noteFriendGridMatch } from "../gridRejoin";

const env = vi.hoisted(() => ({ path: "/play", connected: true, emit: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), usePathname: () => env.path }));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => ({ emit: env.emit }) }));
vi.mock("@/lib/realtime/connection-health", () => ({ useRealtimeConnectionHealth: () => ({ connected: env.connected }) }));
vi.mock("@/lib/realtime/realtime-principal", () => ({ useRealtimePrincipal: () => ({ userId: "u1" }) }));

const match = (phase: string, players = ["u1", "u2"]) => useFootballGridStore.setState({ state: { matchId: "g1", phase, players: players.map((userId) => ({ userId })) } as never });
const link = () => screen.queryByRole("link", { name: en.appShell.rejoin });

describe("the way back into a running Tic Tac Toe match", () => {
  beforeEach(() => { window.localStorage.clear(); env.path = "/play"; env.connected = true; env.emit.mockClear(); useFootballGridStore.setState({ state: null }); });

  it("shows while the match runs without touching it, and goes when it ends", () => {
    match("turn");
    render(<ActiveGridBanner />);
    expect(link()).toHaveAttribute("href", "/tic-tac-toe?source=rejoin");
    act(() => match("paused"));
    expect(link()).not.toBeNull();
    expect(env.emit).not.toHaveBeenCalled();
    act(() => match("terminal"));
    expect(link()).toBeNull();
  });

  it.each(["/tic-tac-toe", "/football-grid", "/friend/room/ABC"])("stays out of %s", (path) => {
    env.path = path; match("turn");
    render(<ActiveGridBanner />);
    expect(link()).toBeNull();
    expect(env.emit).not.toHaveBeenCalled();
  });

  it("a friends' match comes back as one; the next match does not", () => {
    noteFriendGridMatch("g1"); match("turn");
    const { unmount } = render(<ActiveGridBanner />);
    expect(link()).toHaveAttribute("href", "/tic-tac-toe?source=friend_lobby");
    unmount(); noteFriendGridMatch("g0");
    render(<ActiveGridBanner />);
    expect(link()).toHaveAttribute("href", "/tic-tac-toe?source=rejoin");
  });

  it("not offline, and not for someone else's match", () => {
    env.connected = false; match("turn");
    const { unmount } = render(<ActiveGridBanner />);
    expect(link()).toBeNull();
    unmount(); env.connected = true; match("turn", ["u2", "u3"]);
    render(<ActiveGridBanner />);
    expect(link()).toBeNull();
  });
});
