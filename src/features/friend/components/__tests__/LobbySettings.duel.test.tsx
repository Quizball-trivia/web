import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { DuelGameId, LobbyGameMode, LobbyState } from "@/lib/realtime/socket.types";

vi.mock("@/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/config")>()),
  DUEL_GAMES_ENABLED: ["buscaminas", "pistas", "ultimo"],
}));
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t: (key: string) => key }),
}));
vi.mock("@/lib/analytics/game-events", () => ({ trackCategorySelected: vi.fn() }));
vi.mock("sonner", () => ({ toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() } }));

const { LobbySettings } = await import("../LobbySettings");

function makeLobby(gameMode: LobbyGameMode, duelGame: DuelGameId | null, members: Array<{ guest?: boolean }> = [{}]): LobbyState {
  return {
    lobbyId: "lobby-1",
    mode: "friendly",
    status: "waiting",
    inviteCode: "DUEL01",
    displayName: "Room",
    isPublic: false,
    hostUserId: "user-1",
    settings: { gameMode, duelGame, friendlyRandom: true, friendlyCategoryAId: null, friendlyCategoryBId: null },
    members: members.map((member, index) => ({
      userId: `user-${index + 1}`,
      username: `Player ${index + 1}`,
      avatarUrl: null,
      isReady: false,
      isHost: index === 0,
      isGuest: member.guest === true,
    })),
  };
}

function renderSettings(lobby: LobbyState, onUpdateSettings = vi.fn()) {
  render(<LobbySettings isHost lobby={lobby} categories={[]} onUpdateSettings={onUpdateSettings} />);
  return onUpdateSettings;
}

describe("LobbySettings duel rooms", () => {
  it("duel tabs are open to guest rooms and closed past two players", () => {
    renderSettings(makeLobby("football_grid", null, [{}, { guest: true }]));
    expect(screen.getByRole("button", { name: "friend.duelTabBuscaminas" }).getAttribute("data-guest-locked")).toBeNull();
    expect(screen.getByRole("button", { name: /friend.partyQuiz/ }).getAttribute("data-guest-locked")).toBe("true");
  });
});
