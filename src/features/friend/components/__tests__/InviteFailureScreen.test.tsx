import { describe, expect, it } from "vitest";

import { inviteFailureKind, type InviteFailureView } from "../InviteFailureScreen";

const failure = (reasonCode: string, room: InviteFailureView["room"] = null, retryable = false): InviteFailureView => ({
  inviteCode: "ABC123", reasonCode, messageKey: "friend.toastJoinFailed", retryable, room,
});
const room = (roomState: "open" | "in_progress" | "ended" | "unknown", gameMode: string | null = "auction", hostNickname: string | null = "Lionel") =>
  ({ roomState, gameMode, duelGame: null, hostNickname });

describe("refused invite: a way forward for each reason", () => {
  it("classifies the reason", () => {
    expect(inviteFailureKind(failure("LOBBY_MODE_REQUIRES_ACCOUNT"))).toBe("account");
    expect(inviteFailureKind(failure("LOBBY_FULL"))).toBe("full");
    expect(inviteFailureKind(failure("LOBBY_KICKED"))).toBe("kicked");
    expect(inviteFailureKind(failure("LOBBY_GAME_STARTED"))).toBe("in_progress");
    expect(inviteFailureKind(failure("LOBBY_ENDED"))).toBe("ended");
    expect(inviteFailureKind(failure("LOBBY_NOT_FOUND", room("ended")))).toBe("ended");
    expect(inviteFailureKind(failure("LOBBY_NOT_FOUND", room("in_progress")))).toBe("in_progress");
    expect(inviteFailureKind(failure("LOBBY_NOT_FOUND", room("unknown")))).toBe("expired");
    expect(inviteFailureKind(failure("LOBBY_NOT_FOUND"))).toBe("expired"); // older server: no room info
    expect(inviteFailureKind(failure("LOBBY_JOIN_ERROR"))).toBe("failed");
  });
});
