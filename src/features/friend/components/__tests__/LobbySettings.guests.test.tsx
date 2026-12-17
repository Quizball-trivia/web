import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";
import type { LobbyState } from "@/lib/realtime/socket.types";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/lib/analytics/game-events", () => ({ trackCategorySelected: vi.fn() }));
const toastError = vi.fn();
vi.mock("sonner", () => ({ toast: { error: (...a: unknown[]) => toastError(...a), success: vi.fn() } }));

const { LobbySettings } = await import("../LobbySettings");

const lobby = (members: LobbyState["members"]): LobbyState => ({
  lobbyId: "L", mode: "friendly", status: "waiting", inviteCode: "ABC123", displayName: "Room", isPublic: false, hostUserId: "host",
  settings: { gameMode: "football_grid", duelGame: null, friendlyRandom: true, friendlyCategoryAId: null, friendlyCategoryBId: null },
  members,
});
const member = (userId: string, isGuest = false, isHost = false): LobbyState["members"][number] => ({ userId, username: userId, avatarUrl: null, isReady: false, isHost, isGuest });

describe("LobbySettings — guest rooms", () => {
  beforeEach(() => {
    toastError.mockClear();
  });

  it("locks Party quiz when a guest is in the room; a member host gets a toast", async () => {
    useAuthStore.setState({ status: "authenticated", user: { id: "host" } } as never);
    const onUpdateSettings = vi.fn();
    render(<LobbySettings isHost lobby={lobby([member("host", false, true), member("g1", true)])} categories={[]} onUpdateSettings={onUpdateSettings} />);
    const party = screen.getByRole("button", { name: /friend\.partyQuiz/ });
    expect(party.getAttribute("data-guest-locked")).toBe("true");
    // The reason is on screen, not only behind the locked button.
    expect(document.querySelector("[data-guest-lock-note]")).toHaveTextContent("friend.errorModeRequiresAccount");
    fireEvent.click(party);
    expect(toastError).toHaveBeenCalledWith("friend.errorModeRequiresAccount");
    expect(onUpdateSettings).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /friend\.auction/ }));
    await waitFor(() => expect(onUpdateSettings).toHaveBeenCalledWith(expect.objectContaining({ gameMode: "auction" })));
  });
});

it("offers a single Kick Off choice and sends the friendly zone game", async () => {
  const onUpdateSettings = vi.fn();
  render(<LobbySettings isHost lobby={lobby([member("host", false, true), member("g1", true)])} categories={[]} onUpdateSettings={onUpdateSettings} />);
  expect(screen.queryByRole("button", { name: /^friend\.(classic|rankedSim|roomTabZoneMatch)$/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "playSeason3.quizMatch" }));
  await waitFor(() => expect(onUpdateSettings).toHaveBeenCalledWith(expect.objectContaining({ gameMode: "room_game", roomGame: "zone_match" })));
});
