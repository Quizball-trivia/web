import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FriendLobbyScreen } from "../FriendLobbyScreen";
import type { MessageKey } from "@/lib/i18n/messages";

const mocks = vi.hoisted(() => ({
  useFriendLobbyLogic: vi.fn(),
  handleInviteRetry: vi.fn(),
  handleInviteBack: vi.fn(),
}));

vi.mock("../../hooks/useFriendLobbyLogic", () => ({
  useFriendLobbyLogic: mocks.useFriendLobbyLogic,
}));

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params ? `${key}|${JSON.stringify(params)}` : key,
  }),
}));

vi.mock("../LobbyHeader", () => ({ LobbyHeader: () => null }));
vi.mock("../LobbySettings", () => ({ LobbySettings: () => null }));
vi.mock("../AlreadyInLobbyModal", () => ({ AlreadyInLobbyModal: () => null }));

function makeHookResult(
  failure: { inviteCode: string; reasonCode: string; messageKey: MessageKey; retryable: boolean; room?: null },
) {
  return {
    lobby: null,
    members: [],
    lobbyCode: failure.inviteCode,
    isResolvingInvite: false,
    isPreparingMatch: false,
    inviteJoinFailure: failure,
    targetInviteCode: failure.inviteCode,
    me: undefined,
    opponent: undefined,
    h2hSummary: null,
    allCategories: [],
    settingsErrorVersion: 0,
    isStartingMatch: false,
    isLeaving: false,
    optimisticReady: null,
    actions: {
      copyCode: vi.fn(),
      handleReadyToggle: vi.fn(),
      handleUpdateSettings: vi.fn(),
      handleStartMatch: vi.fn(),
      handleLeaveLobby: vi.fn(),
      handleInviteRetry: mocks.handleInviteRetry,
      handleInviteBack: mocks.handleInviteBack,
    },
  };
}

describe("FriendLobbyScreen duel rooms", () => {
  const member = (userId: string, isHost: boolean, isReady: boolean) => ({
    userId, username: userId, avatarUrl: null, isReady, isHost,
  });
  function duelRoom(members: ReturnType<typeof member>[]) {
    const lobby = {
      lobbyId: "lobby-1", mode: "friendly", status: "waiting", inviteCode: "DUEL01", displayName: "Room", isPublic: false,
      hostUserId: "host",
      settings: { gameMode: "duel", duelGame: "buscaminas", friendlyRandom: true, friendlyCategoryAId: null, friendlyCategoryBId: null },
      members,
    };
    return {
      ...makeHookResult({ inviteCode: "DUEL01", reasonCode: "", messageKey: "friend.toastJoinFailed", retryable: false }),
      inviteJoinFailure: null,
      lobby,
      isDuelLobby: true,
      isAuctionLobby: false,
      isFootballGridLobby: false,
      members,
      me: members[0],
    };
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("keeps Start disabled until the second seat is taken and ready", () => {
    mocks.useFriendLobbyLogic.mockReturnValue(duelRoom([member("host", true, true)]));
    const { unmount } = render(<FriendLobbyScreen roomCode="DUEL01" isHost />);
    expect(screen.getByRole("button", { name: "friend.startDuel" })).toBeDisabled();
    unmount();

    mocks.useFriendLobbyLogic.mockReturnValue(duelRoom([member("host", true, true), member("guest", false, false)]));
    render(<FriendLobbyScreen roomCode="DUEL01" isHost />);
    expect(screen.getByRole("button", { name: "friend.startDuel" })).toBeDisabled();
  });
});
