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
