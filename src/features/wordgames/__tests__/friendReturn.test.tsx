import { vi, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { RoomGameShell, type RoomConnection, type RoomGameScreens } from "../RoomGameShell";

const { push, state } = vi.hoisted(() => ({
  push: vi.fn(),
  state: { lobby: null as { lobbyId: string; inviteCode: string } | null },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en" }) }));
vi.mock("@/stores/realtimeMatch.store", () => ({ useRealtimeMatchStore: (select: (s: typeof state) => unknown) => select(state) }));
vi.mock("@/lib/config", async load => ({
  ...await load<typeof import("@/lib/config")>(), SEASON_3_ENABLED: true, RANKED_V2_ENABLED: true, ZONE_BOT_ENABLED: true,
}));

it.each([
  { lobby: null, dest: "/play/friend", lobbyId: "friendly" },
  { lobby: { lobbyId: "friendly", inviteCode: "ABC123" }, dest: "/friend/room/ABC123?source=rematch", lobbyId: "friendly" },
  { lobby: null, dest: "/ranked2", lobbyId: null },
])("returns a Kick Off result to $dest", ({ lobby, dest, lobbyId }) => {
  state.lobby = lobby;
  const room = { snapshot: {
    game: "zone_match", lobbyId, status: "completed", view: {}, me: { active: true, admitted: true }, seats: [],
  } } as unknown as RoomConnection<never>;
  const screens = {
    wide: () => false, Results: ({ onRoom }) => <button onClick={onRoom}>Again</button>,
    Board: () => null, brand: () => ["Kick", "Off"],
  } satisfies RoomGameScreens<object, never>;
  render(<RoomGameShell room={room} screens={screens} />);
  fireEvent.click(screen.getByText("Again"));
  expect(push).toHaveBeenLastCalledWith(dest);
});

it.each([
  { game: "football_treble", lobbyId: null, label: "Find a new table", dest: "/online/football-treble" },
  { game: "tenable", lobbyId: null, label: "Find new opponent", dest: "/online/tenable" },
  { game: "football_treble", lobbyId: "friendly", label: "Back to the room", dest: "/play/friend" },
])("out of $game ($lobbyId): the button says $label and leads there", ({ game, lobbyId, label, dest }) => {
  state.lobby = null;
  const room = { snapshot: {
    game, lobbyId, status: "active", view: {}, me: { active: false, admitted: true }, seats: [],
  } } as unknown as RoomConnection<never>;
  const screens = { wide: () => false, Results: () => null, Board: () => null, brand: () => ["A", "B"] } satisfies RoomGameScreens<object, never>;
  render(<RoomGameShell room={room} screens={screens} />);
  fireEvent.click(screen.getByText(label));
  expect(push).toHaveBeenLastCalledWith(dest);
});

it.each([
  { queued: true, label: "Find new opponent", dest: "/ranked2" },
  { queued: false, label: "Back to the room", dest: "/friend/room/QUEUE1?source=rematch" },
])("a cancelled Kick Off match (queued: $queued) leads to $dest", ({ queued, label, dest }) => {
  state.lobby = { lobbyId: "queue-lobby", inviteCode: "QUEUE1" };
  sessionStorage.clear();
  if (queued) sessionStorage.setItem("zone-queued-match", "m-cancelled");
  const room = { snapshot: {
    matchId: "m-cancelled", game: "zone_match", lobbyId: "queue-lobby", status: "cancelled", view: {}, me: { active: true, admitted: true }, seats: [],
  } } as unknown as RoomConnection<never>;
  const screens = { wide: () => false, Results: () => null, Board: () => null, brand: () => ["Kick", "Off"] } satisfies RoomGameScreens<object, never>;
  render(<RoomGameShell room={room} screens={screens} />);
  fireEvent.click(screen.getByText(label));
  expect(push).toHaveBeenLastCalledWith(dest);
});

it("a cancelled queued Kick Off match leads back to the queue in the native app too (Ranked 2.0 web flag off)", async () => {
  vi.resetModules();
  vi.doMock("@/lib/config", async load => ({
    ...await load<typeof import("@/lib/config")>(), SEASON_3_ENABLED: true, RANKED_V2_ENABLED: false, ZONE_BOT_ENABLED: true,
  }));
  const { RoomGameShell: Shell } = await import("../RoomGameShell");
  state.lobby = null;
  sessionStorage.setItem("zone-queued-match", "m-native");
  const room = { snapshot: {
    matchId: "m-native", game: "zone_match", lobbyId: "queue-lobby", status: "cancelled", view: {}, me: { active: true, admitted: true }, seats: [],
  } } as unknown as RoomConnection<never>;
  const screens = { wide: () => false, Results: () => null, Board: () => null, brand: () => ["Kick", "Off"] } satisfies RoomGameScreens<object, never>;
  render(<Shell room={room} screens={screens} />);
  fireEvent.click(screen.getByText("Find new opponent"));
  expect(push).toHaveBeenLastCalledWith("/ranked2");
  vi.doUnmock("@/lib/config");
});
