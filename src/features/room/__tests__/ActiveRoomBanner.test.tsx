import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "@/messages/en.json";
import { useAuthStore } from "@/stores/auth.store";
import { useAuctionActiveMatchStore } from "@/stores/auctionActiveMatch.store";
import { useFootballGridStore } from "@/stores/footballGrid.store";
import { useFriendRoomHandoffStore } from "@/stores/friendRoomHandoff.store";
import { ActiveRoomBanner } from "../ActiveRoomBanner";

const env = vi.hoisted(() => ({ path: "/play", connected: true, owner: "u1" as string | null, emit: vi.fn(), guest: vi.fn(), token: "g" as string | null }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), usePathname: () => env.path }));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => ({ emit: env.emit }) }));
vi.mock("@/lib/realtime/connection-health", () => ({ useRealtimeConnectionHealth: () => ({ connected: env.connected }) }));
vi.mock("@/lib/realtime/realtime-principal", () => ({ useRealtimePrincipal: () => ({ userId: env.owner }), ensureGuestPrincipal: env.guest }));
vi.mock("@/lib/guest/guestSession", async (original) => ({ ...(await original<object>()), peekGuestToken: () => env.token }));

const store = () => useFriendRoomHandoffStore.getState();
const found = (matchId: string) => store().setFound({ matchId, game: "zone_match", lobbyId: "l1" } as never);
const link = () => screen.queryByRole("link", { name: en.appShell.rejoin });

describe("the way back into a running room match", () => {
  beforeEach(() => {
    store().reset();
    useFriendRoomHandoffStore.setState({ endedIds: [] });
    window.localStorage.clear();
    useAuthStore.setState({ status: "authenticated" });
    env.path = "/play"; env.connected = true; env.owner = "u1"; env.token = "g"; env.emit.mockClear(); env.guest.mockClear();
  });

  it("asks the server first and shows the link only on its word", () => {
    found("m1");
    render(<ActiveRoomBanner />);
    expect(env.emit).toHaveBeenCalledWith("room:pointer");
    expect(link()).toBeNull();
    act(() => { found("m1"); store().answered(true, 1, "m1"); });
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
    act(() => store().answered(true, 1, "m1"));
    expect(link()).toBeNull();
  });

  it("an answer about another live match does not vouch for this one", () => {
    found("m1");
    render(<ActiveRoomBanner />);
    act(() => store().answered(true, 1, "minuto-2"));
    expect(link()).toBeNull();
  });

  it("goes while offline and after sign-out, and asks again on the way back", () => {
    found("m1");
    const { rerender } = render(<ActiveRoomBanner />);
    act(() => store().answered(true, 1, "m1"));
    expect(link()).not.toBeNull();
    env.connected = false; rerender(<ActiveRoomBanner />);
    expect(link()).toBeNull();
    env.connected = true; rerender(<ActiveRoomBanner />);
    expect(link()).toBeNull();
    expect(env.emit).toHaveBeenCalledTimes(2);
    act(() => store().answered(true, 2, "m1"));
    expect(link()).not.toBeNull();
    env.owner = null; rerender(<ActiveRoomBanner />);
    expect(link()).toBeNull();
  });

  it("an unanswered question is asked again, a few times at most, and never after an answer", () => {
    vi.useFakeTimers();
    try {
      found("m1");
      const first = render(<ActiveRoomBanner />);
      act(() => { vi.advanceTimersByTime(60_000); });
      expect(env.emit).toHaveBeenCalledTimes(4);
      first.unmount(); env.emit.mockClear();
      render(<ActiveRoomBanner />);
      act(() => store().answered(true, 1, "m1"));
      act(() => { vi.advanceTimersByTime(60_000); });
      expect(env.emit).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); }
  });

  it("a guest who reopens the site mid-match gets an identity back; one who was in no match, or whose match ended, does not", () => {
    useAuthStore.setState({ status: "anonymous" });
    env.owner = null;
    const none = render(<ActiveRoomBanner />);
    expect(env.guest).not.toHaveBeenCalled();
    none.unmount();
    found("m1");
    const running = render(<ActiveRoomBanner />);
    expect(env.guest).toHaveBeenCalledTimes(1);
    running.unmount(); env.guest.mockClear();
    env.token = null; // a member who signed out: their match never makes a new guest
    render(<ActiveRoomBanner />).unmount();
    env.token = "g";
    act(() => store().ended("m1"));
    render(<ActiveRoomBanner />);
    expect(env.guest).not.toHaveBeenCalled();
  });

  it.each([
    ["Tic Tac Toe", () => useFootballGridStore.setState({ state: { matchId: "g1", phase: "turn", players: [] } as never }), () => useFootballGridStore.getState().clear()],
    ["Auction", () => useAuctionActiveMatchStore.getState().setFromRejoinAvailable({ matchId: "a1" } as never), () => useAuctionActiveMatchStore.getState().clear()],
  ])("a guest who reopens the site during %s gets an identity back, until that match is over", (_game, start, end) => {
    useAuthStore.setState({ status: "anonymous" });
    env.owner = null;
    act(start);
    render(<ActiveRoomBanner />).unmount();
    expect(env.guest).toHaveBeenCalledTimes(1);
    env.guest.mockClear();
    act(end);
    render(<ActiveRoomBanner />).unmount();
    expect(env.guest).not.toHaveBeenCalled();
  });

  it("a failed guest identity is tried again a few times", () => {
    vi.useFakeTimers();
    try {
      useAuthStore.setState({ status: "anonymous" });
      env.owner = null;
      found("m1");
      render(<ActiveRoomBanner />);
      act(() => { vi.advanceTimersByTime(60_000); });
      expect(env.guest).toHaveBeenCalledTimes(4);
    } finally { vi.useRealTimers(); }
  });

  it("a reopened tab that only remembers a match asks until answered, then shows the way back", () => {
    vi.useFakeTimers();
    try {
      found("m1");
      useFriendRoomHandoffStore.setState({ found: null, live: null }); // a new tab: the browser's memory is all it has
      render(<ActiveRoomBanner />);
      act(() => { vi.advanceTimersByTime(5_000); });
      expect(env.emit).toHaveBeenCalledTimes(2);
      act(() => { found("m1"); store().answered(true, 1, "m1"); }); // one answer is enough, and ends the asking
      expect(link()).toHaveAttribute("href", "/sala/m1");
      act(() => { vi.advanceTimersByTime(60_000); });
      expect(env.emit).toHaveBeenCalledTimes(2);
    } finally { vi.useRealTimers(); }
  });

  it("another player signed in on this connection never sees the first one's link", () => {
    found("m1");
    const { rerender } = render(<ActiveRoomBanner />);
    act(() => store().answered(true, 1, "m1"));
    expect(link()).not.toBeNull();
    env.owner = "u2"; rerender(<ActiveRoomBanner />);
    expect(link()).toBeNull();
  });

  it("an online game's match has no friend room behind it and still gets its way back", () => {
    store().setLive({ matchId: "t1", game: "tenable", lobbyId: null } as never);
    render(<ActiveRoomBanner />);
    act(() => store().answered(true, 1, "t1"));
    expect(link()).toHaveAttribute("href", "/sala/t1");
    expect(store().found).toBeNull(); // nothing for the friend room screen to hand off
    act(() => store().leftLive("t1"));
    expect(link()).toBeNull();
  });

  it("no match remembered: the server is not asked", () => {
    render(<ActiveRoomBanner />);
    expect(env.emit).not.toHaveBeenCalled();
  });
});
