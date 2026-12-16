import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreateJoinPanel } from "../CreateJoinPanel";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";

const mocks = vi.hoisted(() => ({
  socketEmit: vi.fn(),
  trackFriendInviteAccepted: vi.fn(),
  toastInfo: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params ? `${key}|${JSON.stringify(params)}` : key,
  }),
}));

vi.mock("@/lib/realtime/socket-client", () => ({
  connectSocket: () => ({ emit: mocks.socketEmit }),
  getSocket: () => ({ emit: mocks.socketEmit }),
}));

vi.mock("@/lib/analytics/game-events", () => ({
  trackFriendInviteAccepted: (...args: unknown[]) => mocks.trackFriendInviteAccepted(...args),
}));

vi.mock("sonner", () => ({
  toast: {
    info: mocks.toastInfo,
    dismiss: vi.fn(),
    error: mocks.toastError,
  },
}));

describe("CreateJoinPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useRealtimeMatchStore.getState().reset();
    mocks.socketEmit.mockImplementation((event: string, payload?: unknown, ack?: (result: unknown) => void) => {
      if (typeof ack !== "function") return;
      const correlationId =
        payload && typeof payload === "object" && "correlationId" in payload
          ? String((payload as { correlationId: unknown }).correlationId)
          : "test-correlation";

      if (event === "lobby:create") {
        ack({
          ok: true,
          lobbyId: "created-lobby",
          inviteCode: "CRE8ED",
          correlationId,
        });
      }

      if (event === "lobby:join_by_code") {
        ack({
          ok: true,
          lobbyId: "joined-lobby",
          inviteCode:
            payload && typeof payload === "object" && "inviteCode" in payload
              ? String((payload as { inviteCode: unknown }).inviteCode)
              : "JOINED",
          alreadyMember: false,
          correlationId,
        });
      }
    });
  });

  it("opens a linked create form and lets you dismiss it without creating a room", () => {
    render(<CreateJoinPanel initialAction="create" />);
    expect(screen.getByRole("switch")).not.toBeChecked();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(mocks.socketEmit).not.toHaveBeenCalled();
  });

  it("only makes the room public when explicitly selected", () => {
    render(<CreateJoinPanel initialAction="create" />);
    fireEvent.click(screen.getByRole("switch"));
    expect(screen.getByRole("switch")).toBeChecked();
    expect(screen.getByText("friend.publicAnyoneCanFind")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "friend.createRoom" }));
    expect(mocks.socketEmit).toHaveBeenCalledWith(
      "lobby:create",
      expect.objectContaining({ isPublic: true }),
      expect.any(Function),
    );
  });

  it("creates a lobby through the ack-driven command machine", () => {
    const onActionTriggered = vi.fn();
    render(<CreateJoinPanel onActionTriggered={onActionTriggered} />);

    fireEvent.click(screen.getByRole("button", { name: "friend.createRoom" }));
    expect(mocks.socketEmit).not.toHaveBeenCalled();
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.queryByRole("textbox")).toBeNull();
    fireEvent.click(dialog.getByRole("button", { name: "friend.createRoom" }));

    expect(onActionTriggered).toHaveBeenCalledOnce();
    expect(mocks.socketEmit).toHaveBeenCalledWith(
      "lobby:create",
      {
        mode: "friendly",
        gameMode: "room_game",
        roomGame: "zone_match",
        isPublic: false,
        correlationId: expect.any(String),
      },
      expect.any(Function),
    );
  });

  it("joins a manually entered code through the ack-driven command machine", () => {
    const onActionTriggered = vi.fn();
    render(<CreateJoinPanel onActionTriggered={onActionTriggered} />);

    fireEvent.click(screen.getByRole("button", { name: "friendHub.joinByCode" }));
    expect(screen.queryByRole("switch")).toBeNull();
    fireEvent.change(screen.getByPlaceholderText("friend.roomCodePlaceholder"), {
      target: { value: "abc123" },
    });
    fireEvent.click(screen.getByText("friend.joinLobby"));

    expect(onActionTriggered).toHaveBeenCalledOnce();
    expect(mocks.trackFriendInviteAccepted).toHaveBeenCalledWith("ABC123");
    expect(mocks.socketEmit).toHaveBeenCalledWith(
      "lobby:join_by_code",
      {
        inviteCode: "ABC123",
        correlationId: expect.any(String),
      },
      expect.any(Function),
    );
  });

  it("joins when a full invite link is pasted into the code field", () => {
    const onActionTriggered = vi.fn();
    render(<CreateJoinPanel onActionTriggered={onActionTriggered} />);

    fireEvent.click(screen.getByRole("button", { name: "friendHub.joinByCode" }));
    expect(screen.queryByRole("switch")).toBeNull();
    fireEvent.change(screen.getByPlaceholderText("friend.roomCodePlaceholder"), {
      target: { value: "https://quizball.test/friend/room/abc123?from=share" },
    });
    fireEvent.click(screen.getByText("friend.joinLobby"));

    expect(onActionTriggered).toHaveBeenCalledOnce();
    expect(mocks.trackFriendInviteAccepted).toHaveBeenCalledWith("ABC123");
    expect(mocks.socketEmit).toHaveBeenCalledWith(
      "lobby:join_by_code",
      {
        inviteCode: "ABC123",
        correlationId: expect.any(String),
      },
      expect.any(Function),
    );
  });
});
