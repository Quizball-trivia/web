import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FriendLobbyScreen } from "../FriendLobbyScreen";
import type { MessageKey } from "@/lib/i18n/messages";

const mocks = vi.hoisted(() => ({
  mobile: false,
  useFriendLobbyLogic: vi.fn(),
  auctionOptions: { data: null as null | { enabled: boolean; maxPlayers: number } },
  lobbyHeader: vi.fn(),
  handleInviteRetry: vi.fn(),
  handleInviteBack: vi.fn(),
}));

vi.mock("@/hooks/useMobile", () => ({ useIsMobile: () => mocks.mobile }));
vi.mock("../../hooks/useFriendLobbyLogic", () => ({
  useFriendLobbyLogic: mocks.useFriendLobbyLogic,
}));

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params ? `${key}|${JSON.stringify(params)}` : key,
  }),
}));

vi.mock("@/lib/queries/auctionFriendly.queries", () => ({ useAuctionFriendlyOptions: () => mocks.auctionOptions }));
vi.mock("../grid/WinterPitch", () => ({
  WinterPitch: ({ paused }: { paused: boolean }) => <div data-testid="pitch" data-paused={paused} />,
}));
vi.mock("../LobbyHeader", () => ({
  LobbyHeader: (props: { maxMembers: number; rosterScene: React.ReactNode }) => {
    mocks.lobbyHeader(props.maxMembers);
    return props.rosterScene;
  },
}));
vi.mock("../LobbySettings", () => ({
  LobbySettings: ({ layout }: { layout: (setup: null, controls: null) => React.ReactNode }) => layout(null, null),
}));
const kick = vi.hoisted(() => vi.fn(async () => true));
vi.mock("../host/useKickMember", () => ({ useKickMember: () => ({ kick, removing: null }) }));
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

  it.each([true, false])("shows the pitch before room confirmation (host=%s)", (host) => {
    mocks.useFriendLobbyLogic.mockReturnValue({
      ...duelRoom([]), lobby: null, isResolvingInvite: !host,
    });
    render(<FriendLobbyScreen roomCode={host ? "new" : "DUEL01"} isHost={host} />);
    expect(screen.getByTestId("pitch")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(host ? "friend.creatingRoom" : "friend.joiningCode");
  });

  it("shows no game, seats or settings until the room itself is here", () => {
    mocks.useFriendLobbyLogic.mockReturnValue({ ...duelRoom([]), lobby: null, isResolvingInvite: false });
    render(<FriendLobbyScreen roomCode="DUEL01" isHost={false} />);
    expect(document.querySelector("[data-lobby-loading]")).not.toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("friend.joiningCode");
    expect(screen.queryByRole("button", { name: "friend.markReady" })).toBeNull();
    expect(screen.getByRole("button", { name: "friend.leaveLobby" })).toBeEnabled();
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

describe("FriendLobbyScreen auction rooms", () => {
  const member = (userId: string, isHost: boolean) => ({ userId, username: userId, avatarUrl: null, isReady: true, isHost });
  function auctionRoom(count: number) {
    const members = Array.from({ length: count }, (_, index) => member(index === 0 ? "host" : `friend-${index}`, index === 0));
    return {
      ...makeHookResult({ inviteCode: "AUCT01", reasonCode: "", messageKey: "friend.toastJoinFailed", retryable: false }),
      inviteJoinFailure: null,
      lobby: {
        lobbyId: "lobby-1", mode: "friendly", status: "waiting", inviteCode: "AUCT01", displayName: "Room", isPublic: false,
        hostUserId: "host",
        settings: { gameMode: "auction", duelGame: null, friendlyRandom: true, friendlyCategoryAId: null, friendlyCategoryBId: null },
        members,
      },
      isDuelLobby: false,
      isAuctionLobby: true,
      isFootballGridLobby: false,
      members,
      me: members[0],
    };
  }
  const start = () => screen.getByRole("button", { name: "friend.startAuction" });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.mobile = false;
    mocks.auctionOptions = { data: null };
  });

  it("desktop: Change host sits in the Ready Check card, only for the host with someone to hand over to", () => {
    mocks.useFriendLobbyLogic.mockReturnValue(auctionRoom(1));
    const alone = render(<FriendLobbyScreen roomCode="AUCT01" isHost />);
    expect(screen.queryByRole("button", { name: "lobbyHost.managePlayers" })).toBeNull();
    alone.unmount();

    const room = auctionRoom(2);
    mocks.useFriendLobbyLogic.mockReturnValue(room);
    const hosting = render(<FriendLobbyScreen roomCode="AUCT01" isHost />);
    expect(document.querySelector("[data-host-strip]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "lobbyHost.managePlayers" }));
    expect(document.querySelector("[data-manage-players-sheet]")).not.toBeNull();
    hosting.unmount();

    mocks.useFriendLobbyLogic.mockReturnValue({ ...room, me: room.members[1] });
    render(<FriendLobbyScreen roomCode="AUCT01" isHost={false} />);
    expect(screen.queryByRole("button", { name: "lobbyHost.managePlayers" })).toBeNull();
  });

  it.each([false, true])("returns focus to Ready after the host hands over (mobile=%s)", async (mobile) => {
    mocks.mobile = mobile;
    const room = auctionRoom(2);
    mocks.useFriendLobbyLogic.mockReturnValue(room);
    const { rerender } = render(<FriendLobbyScreen roomCode="AUCT01" isHost />);
    const opener = screen.getByRole("button", { name: "lobbyHost.managePlayers" });
    opener.focus();
    fireEvent.click(opener);
    const sheet = screen.getByRole("dialog");
    await waitFor(() => expect(sheet.contains(document.activeElement)).toBe(true));
    const members = [member("host", false), member("friend-1", true)];
    mocks.useFriendLobbyLogic.mockReturnValue({
      ...room, members, me: members[0], lobby: { ...room.lobby, members, hostUserId: "friend-1" },
    });
    rerender(<FriendLobbyScreen roomCode="AUCT01" isHost={false} />);
    expect(opener.isConnected).toBe(false);
    expect(screen.getByRole("button", { name: "friend.readyTapToUnready" })).toHaveFocus();
  });

  it.each([false, true])("removing the only other player leaves focus on Ready, once the room update drops them (mobile=%s)", async (mobile) => {
    mocks.mobile = mobile;
    const room = auctionRoom(2);
    mocks.useFriendLobbyLogic.mockReturnValue(room);
    const { rerender } = render(<FriendLobbyScreen roomCode="AUCT01" isHost />);
    const opener = screen.getByRole("button", { name: "lobbyHost.managePlayers" });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.click(document.querySelector('[data-remove-player="friend-1"]')!);
    fireEvent.click(document.querySelector("[data-confirm-remove]")!);
    expect(kick).toHaveBeenCalledWith("friend-1");
    // The server's answer comes first: the sheet closes while the player is still listed.
    await waitFor(() => expect(opener).toHaveFocus());
    const members = [room.members[0]];
    mocks.useFriendLobbyLogic.mockReturnValue({ ...room, members, lobby: { ...room.lobby, members } });
    rerender(<FriendLobbyScreen roomCode="AUCT01" isHost />);
    expect(opener.isConnected).toBe(false);
    await waitFor(() => expect(screen.getByRole("button", { name: "friend.readyTapToUnready" })).toHaveFocus());
  });

  it("the same when the room update comes before the server's answer", async () => {
    const room = auctionRoom(2);
    mocks.useFriendLobbyLogic.mockReturnValue(room);
    let answer!: (done: boolean) => void;
    kick.mockImplementationOnce(() => new Promise<boolean>((resolve) => { answer = resolve; }));
    const { rerender } = render(<FriendLobbyScreen roomCode="AUCT01" isHost />);
    const opener = screen.getByRole("button", { name: "lobbyHost.managePlayers" });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.click(document.querySelector('[data-remove-player="friend-1"]')!);
    fireEvent.click(document.querySelector("[data-confirm-remove]")!);
    const members = [room.members[0]];
    mocks.useFriendLobbyLogic.mockReturnValue({ ...room, members, lobby: { ...room.lobby, members } });
    rerender(<FriendLobbyScreen roomCode="AUCT01" isHost />);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    answer(true);
    await waitFor(() => expect(screen.getByRole("button", { name: "friend.readyTapToUnready" })).toHaveFocus());
  });

  it("shows the animated roster on desktop and lets players pause and resume it", () => {
    mocks.useFriendLobbyLogic.mockReturnValue(auctionRoom(2));
    render(<FriendLobbyScreen roomCode="AUCT01" isHost />);
    expect(screen.getByTestId("pitch")).toHaveAttribute("data-paused", "false");
    fireEvent.click(screen.getByRole("button", { name: "friend.gridPause" }));
    expect(screen.getByTestId("pitch")).toHaveAttribute("data-paused", "true");
    fireEvent.click(screen.getByRole("button", { name: "friend.gridPlay" }));
    expect(screen.getByTestId("pitch")).toHaveAttribute("data-paused", "false");
  });

  it("the legacy auction: three seats, and the host may start alone (bots fill the table)", () => {
    mocks.auctionOptions = { data: { enabled: false, maxPlayers: 0 } };
    mocks.useFriendLobbyLogic.mockReturnValue(auctionRoom(1));
    render(<FriendLobbyScreen roomCode="AUCT01" isHost />);
    expect(start()).not.toBeDisabled();
    expect(mocks.lobbyHeader).toHaveBeenLastCalledWith(3);
  });

  it("Auction 2.0: the room is the table, two to ten, and nobody starts alone", () => {
    mocks.auctionOptions = { data: { enabled: true, maxPlayers: 10 } };
    mocks.useFriendLobbyLogic.mockReturnValue(auctionRoom(1));
    const alone = render(<FriendLobbyScreen roomCode="AUCT01" isHost />);
    expect(start()).toBeDisabled();
    expect(screen.getByText("friend.waitingMorePlayers")).toBeTruthy();
    expect(mocks.lobbyHeader).toHaveBeenLastCalledWith(10);
    alone.unmount();

    for (const count of [2, 7, 10]) {
      mocks.useFriendLobbyLogic.mockReturnValue(auctionRoom(count));
      const room = render(<FriendLobbyScreen roomCode="AUCT01" isHost />);
      expect(start()).not.toBeDisabled();
      room.unmount();
    }
  });

  it("a room of more than three is an Auction 2.0 room even before the server said so", () => {
    mocks.useFriendLobbyLogic.mockReturnValue(auctionRoom(6));
    render(<FriendLobbyScreen roomCode="AUCT01" isHost />);
    expect(start()).not.toBeDisabled();
    expect(mocks.lobbyHeader).toHaveBeenLastCalledWith(10);
  });
});
