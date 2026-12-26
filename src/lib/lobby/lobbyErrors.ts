import type { MessageKey } from "@/lib/i18n/messages";

const LOBBY_ERROR_COPY_KEYS: Record<string, MessageKey> = {
  LOBBY_MODE_CAPACITY: "friend.errorModeCapacity",
  LOBBY_NOT_READY: "friend.waitingEveryoneReady",
  MATCH_START_LOCKED: "friend.errorTryLater",
  MEMBER_BUSY: "friend.errorMemberBusy",
  LOBBY_GUEST_LIMIT: "friend.errorGuestLimit",
  LOBBY_FULL: "friend.inviteFullTitle",
  LOBBY_KICKED: "friend.inviteKickedTitle",
  LOBBY_GAME_STARTED: "friend.inviteInProgressDescription",
  LOBBY_ENDED: "friend.inviteEndedTitle",
  LOBBY_MODE_REQUIRES_ACCOUNT: "friend.errorModeRequiresAccount",
  RATE_LIMITED: "friend.errorTryLater",
  TRANSITION_IN_PROGRESS: "friend.errorTryLater",
  LOBBY_BUSY: "friend.errorTryLater",
  ALREADY_IN_LOBBY: "friend.errorAlreadySeated",
  MATCH_CREATE_FAILED: "friend.errorStartFailed",
  INSUFFICIENT_CATEGORIES: "friend.errorCategories",
  LOBBY_NOT_FOUND: "friend.inviteExpiredReason",
  LOBBY_STATE_TIMEOUT: "friend.inviteStateTimeoutReason",
  CAPABILITY_REQUIRED: "friend.errorCapabilityRequired",
  GAME_NEEDS_RELOAD: "friend.errorNeedsReload",
  DUEL_UNAVAILABLE: "friend.errorDuelUnavailable",
  ROOM_GAME_UNAVAILABLE: "friend.errorRoomGameUnavailable",
  LOBBY_READY_LOCKED: "friend.errorReadyLocked",
  LOBBY_SETTINGS_CHANGED: "friend.errorSettingsChanged",
  LOBBY_SETTINGS_LOCKED: "friend.errorSettingsBusy",
};

export function lobbyErrorKey(code: string, action?: "join" | "create" | "leave"): MessageKey {
  if (action === "create" && code === "RATE_LIMITED") return "friend.errorRateLimited";
  return LOBBY_ERROR_COPY_KEYS[code] ?? (action === "join" ? "friend.toastJoinFailed"
    : action === "create" ? "friend.toastCreateFailed"
    : action === "leave" ? "friend.toastLeaveFailed" : "friend.toastLobbyError");
}
