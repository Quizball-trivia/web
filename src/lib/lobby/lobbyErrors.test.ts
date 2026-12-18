import { expect, it } from "vitest";
import { lobbyErrorKey } from "./lobbyErrors";

it("distinguishes a join throttle from a create throttle", () => {
  expect(lobbyErrorKey("RATE_LIMITED", "join")).toBe("friend.errorTryLater");
  expect(lobbyErrorKey("RATE_LIMITED", "create")).toBe("friend.errorRateLimited");
});
it.each([
  ["LOBBY_FULL", "friend.inviteFullTitle"],
  ["LOBBY_GUEST_LIMIT", "friend.errorGuestLimit"],
  ["MEMBER_BUSY", "friend.errorMemberBusy"],
  ["ROOM_GAME_UNAVAILABLE", "friend.errorRoomGameUnavailable"],
  ["INSUFFICIENT_CATEGORIES", "friend.errorCategories"],
  ["MATCH_CREATE_FAILED", "friend.errorStartFailed"],
])("uses localized recovery copy for %s", (code, key) => {
  expect(lobbyErrorKey(code)).toBe(key);
});
