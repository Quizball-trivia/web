import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { useRoomHost } from "@/features/wordgames/roomHost";

const room = vi.hoisted(() => ({ snapshot: null as unknown, fatal: null as string | null }));
const socket = vi.hoisted(() => ({ handlers: new Map<string, (p: unknown) => void>(), connected: true, connect: vi.fn() }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/lib/realtime/socket-client", () => ({
  getSocket: () => ({ on: (e: string, f: (p: unknown) => void) => socket.handlers.set(e, f), off: (e: string) => socket.handlers.delete(e), emit: vi.fn(), connected: socket.connected, active: false }),
  connectSocket: socket.connect,
}));
vi.mock("@/features/room/useRoomConnection", () => ({ useRoomConnection: () => room }));
vi.mock("@/features/zone-match/ZoneMatchRoom", () => ({ zoneMatchRoomRules: {}, zoneMatchScreens: {} }));
vi.mock("@/features/wordgames/RoomGameShell", () => ({
  RoomGameShell: ({ matchId, room: r }: { matchId: string; room: { snapshot: { seats: Array<{ avatarCustomization: { jersey: string } | null }> } | null } }) => (
    <div data-testid="match" data-id={matchId} data-shirts={r.snapshot?.seats.map((s) => s.avatarCustomization?.jersey).join()}>{useRoomHost()?.result}</div>
  ),
}));
vi.mock("@/features/zone-match/ZoneMatchQueueScreen", () => ({
  ZoneMatchQueueScreen: () => {
    const host = useRoomHost()!;
    return <><button onClick={() => host.onMatched("r-1")}>matched</button><button onClick={() => host.onRefused("PARTNER_QUOTA_EXHAUSTED")}>none left</button></>;
  },
}));
vi.mock("../../../PartnerSessionProvider", () => ({ usePartnerSession: () => ({ state: { status: "ready", player: { displayName: "fc_player" } } }) }));

import { PartnerKickOffScreen } from "../PartnerKickOffScreen";

const seat = (userId: string) => ({ userId, avatarCustomization: null });
const snapshot = (over: object) => ({ matchId: "r-1", status: "active", me: { userId: "u", active: true }, seats: [seat("u"), seat("v")], view: { end: { reason: "score", winner: "you" } }, ...over });
const result = (over: object) => ({ playId: "p", matchId: "r-1", state: "settled", score: 150, outcome: "win", refunded: false, ...over });
const onFinished = vi.fn();
function open(answer: object, resumeMatchId: string | null = "r-1") {
  const api = { post: vi.fn(), get: vi.fn().mockResolvedValue(answer) };
  render(<PartnerKickOffScreen api={api} resumeMatchId={resumeMatchId} onFinished={onFinished} onExit={vi.fn()} />);
  return api;
}
const settle = () => act(async () => { await Promise.resolve(); });
beforeEach(() => { room.snapshot = null; room.fatal = null; onFinished.mockClear(); });
afterEach(cleanup);

describe("Freecroco's Kick Off", () => {
  it("goes from the search into its match, or into one the server points at", async () => {
    open(result({}), null);
    act(() => screen.getByText("matched").click());
    expect(screen.getByTestId("match").dataset.id).toBe("r-1");
    cleanup();
    open(result({}), null);
    act(() => socket.handlers.get("room:active")!({ matchId: "r-2", game: "zone_match" }));
    expect(screen.getByTestId("match").dataset.id).toBe("r-2");
  });

  it("connects again by itself, and says so when it cannot", () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "performance"] });
    socket.connected = false;
    open(result({}), null);
    act(() => vi.advanceTimersByTime(6_500));
    expect(socket.connect).toHaveBeenCalledTimes(2);
    expect(screen.getByText("matched")).toBeTruthy();
    act(() => vi.advanceTimersByTime(25_000));
    expect(screen.getByText(/not available right now/)).toBeTruthy();
    socket.connected = true;
    vi.useRealTimers();
  });

  it("says when there are no plays left", () => {
    open(result({}), null);
    act(() => screen.getByText("none left").click());
    expect(screen.getByText(/no plays left today/)).toBeTruthy();
  });

  it("asks for the points only once the match is over, and tells the host once", async () => {
    room.snapshot = snapshot({});
    const api = open(result({}));
    await settle();
    expect(api.get).not.toHaveBeenCalled();
    expect(screen.getByTestId("match").dataset.shirts).toBe("jersey_violet,jersey_red");
    cleanup();
    room.snapshot = snapshot({ status: "completed" });
    open(result({}));
    await settle();
    expect(screen.getByTestId("partner-result-points").dataset.points).toBe("150");
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(onFinished).toHaveBeenCalledWith({ playId: "p", score: 150 }, { ownResultScreen: true });
  });

  it("a match somebody left shows no winner until it is settled: it may have been called off", async () => {
    room.snapshot = snapshot({ status: "completed", view: { end: { reason: "left" } } });
    open({ ...result({}), state: "playing", score: null });
    await settle();
    expect(screen.queryByTestId("match")).toBeNull();
    expect(screen.getByText("Back to games")).toBeTruthy();
    cleanup();
    open(result({ state: "cancelled", score: null, refunded: true }));
    await settle();
    expect(screen.getByText(/play was returned/)).toBeTruthy();
  });

  it("says what was paid when the match itself names another winner", async () => {
    room.snapshot = snapshot({ status: "completed", view: { end: { reason: "idle", winner: "them" } } });
    open(result({ score: 100, outcome: "win" }));
    await settle();
    expect(screen.queryByTestId("match")).toBeNull();
    expect(screen.getByText("Victory")).toBeTruthy();
    expect(screen.getByTestId("partner-result-points").dataset.points).toBe("100");
  });

  it("a match that was called off says whether the play came back", async () => {
    for (const [refunded, text] of [[true, /play was returned/], [false, /counts as used/]] as const) {
      room.snapshot = snapshot({ status: "cancelled", view: null });
      open(result({ state: "cancelled", score: null, refunded }));
      await settle();
      expect(screen.getByText(text)).toBeTruthy();
      cleanup();
    }
    expect(onFinished).not.toHaveBeenCalled();
  });
});
