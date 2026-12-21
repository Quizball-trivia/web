import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RoomGameShell, type RoomConnection, type RoomGameScreens } from "../RoomGameShell";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en" }) }));
vi.mock("@/stores/realtimeMatch.store", () => ({ useRealtimeMatchStore: (select: (s: { lobby: null }) => unknown) => select({ lobby: null }) }));
vi.mock("@/lib/config", async (load) => ({ ...(await load<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("@/features/showdown/RoomShowdown", () => ({
  RoomShowdown: ({ snapshot }: { snapshot: { seats: Array<{ username: string }> } }) => <div>showdown {snapshot.seats.map((s) => s.username).join(" v ")}</div>,
}));

const seat = (userId: string, slot: number) => ({ userId, username: userId, slot, seat: null, active: true, ready: false, connected: true });
const roomAt = (status: string, seats: number, game = "darts501", extra: { error?: string; ready?: boolean; lobbyId?: string } = {}) => ({
  snapshot: {
    matchId: "m1", game, lobbyId: extra.lobbyId ?? null, status, phaseDeadlineAt: null, view: status === "active" ? {} : null,
    me: { userId: "u1", active: true, admitted: status === "active", ready: extra.ready ?? false },
    seats: Array.from({ length: seats }, (_, i) => seat(i === 0 ? "u1" : `u${i + 1}`, i)),
  },
  nowMs: () => Date.now(), error: extra.error ?? null, fatal: null, clearError: () => {}, resync: () => {}, leave: () => {},
}) as unknown as RoomConnection<never>;
const screens = {
  wide: () => false, Results: () => null, Board: () => <div>board</div>, brand: () => ["Darts", "501"],
} satisfies RoomGameScreens<object, never>;

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => vi.useRealTimers());

it("a 1v1 at the gate shows the showdown, and the board once the match starts", () => {
  const { rerender } = render(<RoomGameShell room={roomAt("ready", 2)} screens={screens} />);
  expect(screen.getByText("showdown u1 v u2")).toBeTruthy();
  rerender(<RoomGameShell room={roomAt("active", 2)} screens={screens} />);
  expect(screen.queryByText(/showdown/)).toBeNull();
  expect(screen.getByText("board")).toBeTruthy();
});

it("a gate still open long after the showdown shows the usual gate (its clock and Leave)", () => {
  render(<RoomGameShell room={roomAt("ready", 2)} screens={screens} />);
  act(() => { vi.advanceTimersByTime(8_000); });
  expect(screen.queryByText(/showdown/)).toBeNull();
});

it("a table of three, and Kick Off (its own ready gate and showdown), keep their gates", () => {
  render(<RoomGameShell room={roomAt("ready", 3)} screens={screens} />);
  expect(screen.queryByText(/showdown/)).toBeNull();
  const Gate = () => <div>kick off gate</div>;
  render(<RoomGameShell room={roomAt("ready", 2, "zone_match")} screens={{ ...screens, ReadyGate: Gate }} />);
  expect(screen.getByText("kick off gate")).toBeTruthy();
});

it("an error at the gate ends the showdown for good (the gate shows it, with Leave)", () => {
  const { rerender } = render(<RoomGameShell room={roomAt("ready", 2)} screens={screens} />);
  expect(screen.getByText("showdown u1 v u2")).toBeTruthy();
  rerender(<RoomGameShell room={roomAt("ready", 2, "darts501", { error: "room_unavailable" })} screens={screens} />);
  expect(screen.queryByText(/showdown/)).toBeNull();
  rerender(<RoomGameShell room={roomAt("ready", 2)} screens={screens} />);
  expect(screen.queryByText(/showdown/)).toBeNull();
});

it("a seat already ready when the match opens (a reopened page), and a friend room, skip the showdown", () => {
  render(<RoomGameShell room={roomAt("ready", 2, "darts501", { ready: true })} screens={screens} />);
  expect(screen.queryByText(/showdown/)).toBeNull();
  render(<RoomGameShell room={roomAt("ready", 2, "darts501", { lobbyId: "lobby-1" })} screens={screens} />);
  expect(screen.queryByText(/showdown/)).toBeNull();
});
