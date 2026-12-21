import type { FriendActivity } from "@/lib/realtime/friend-chat.types";
import type { MessageKey } from "@/lib/i18n/messages";
import { gameNames } from "@/lib/lobby/lobbyModes";

export type PresenceTone = "free" | "busy" | "idle" | "offline";

type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

export function presenceTone(activity: FriendActivity | undefined): PresenceTone {
  if (!activity || activity.status === "offline") return "offline";
  // An older server marks a taken seat only with `canInvite: false`, and a full room as `hosting` without a code.
  if (activity.status === "playing" || activity.status === "hosting" || activity.stage || activity.canInvite === false)
    return "busy";
  if (activity.idle) return "idle";
  return "free";
}

/** What a friend row shows: each kind has its own colour and icon. */
export type PresenceKind = "join" | "online" | "searching" | "lobby" | "ranked" | "playing" | "idle" | "offline";

export function presenceKind(activity: FriendActivity | undefined): PresenceKind {
  if (!activity || activity.status === "offline") return "offline";
  if (activity.status === "hosting") return activity.inviteCode ? "join" : "lobby";
  if (activity.stage === "searching" || (activity.stage === "lobby" && activity.mode === "ranked")) return "searching";
  if (activity.stage === "lobby") return "lobby";
  if (activity.status === "playing" || activity.stage === "playing")
    return activity.mode === "ranked" ? "ranked" : "playing";
  if (activity.canInvite === false) return "lobby";
  return activity.idle ? "idle" : "online";
}

/** Join first, then free, busy, idle, offline (most recently seen first); names break ties. */
export function presenceRank(activity: FriendActivity | undefined): number {
  if (activity?.status === "hosting" && activity.inviteCode) return 0;
  return { free: 1, busy: 2, idle: 3, offline: 4 }[presenceTone(activity)];
}

export function lastSeenText(at: number, now: number, t: Translate): string {
  const minutes = Math.max(1, Math.floor((now - at) / 60_000));
  if (minutes < 60) return t("profileScreen.minutesAgo", { count: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t("profileScreen.hoursAgo", { count: hours });
  return t("profileScreen.daysAgo", { count: Math.floor(hours / 24) });
}

/** One line under a friend's name: what they are doing now, or when they were last here. */
export function presenceText(activity: FriendActivity | undefined, t: Translate, now = Date.now()): string {
  if (!activity || activity.status === "offline") {
    return activity?.lastSeenAt
      ? t("friendsPanel.lastSeen", { time: lastSeenText(activity.lastSeenAt, now, t) })
      : t("friendsPanel.offline");
  }
  // `ranked_sim` is the Quiz Match setup; "Ranked" is said by the mode, never by the game name.
  const id = activity.game === "ranked_sim" ? "friendly_possession" : activity.game;
  // Room titles carry the seat range after " · " ("Football Tenable · 2 to 6 players"); a status line names the game only.
  const game = id && gameNames[id] ? t(gameNames[id]).split(" · ")[0] : null;
  const withGame = (key: MessageKey) => (game ? `${t(key)} · ${game}` : t(key));
  const seats = activity.seats ? ` · ${activity.seats.taken}/${activity.seats.total}` : "";
  if (activity.status === "hosting") return withGame("friendsPanel.hostingRoom") + seats;
  if (activity.stage === "searching")
    return withGame(activity.mode === "ranked" ? "friendsPanel.searchingRanked" : "friendsPanel.searching");
  if (activity.stage === "lobby")
    return withGame(activity.mode === "ranked" ? "friendsPanel.searchingRanked" : "friendsPanel.inLobby") + seats;
  if (activity.status === "playing" || activity.stage === "playing") {
    const key: MessageKey =
      activity.mode === "ranked"
        ? "friendsPanel.playingRanked"
        : activity.mode === "online"
          ? "friendsPanel.playingOnline"
          : activity.mode === "friends"
            ? "friendsPanel.playingFriends"
            : "friendsPanel.busy";
    return withGame(key);
  }
  if (activity.canInvite === false) return withGame("friendsPanel.inLobby");
  return t(activity.idle ? "friendsPanel.idle" : "playSeason3.online");
}

export const FRIEND_CHAT_EVENT = "quizball:friend-chat";
let pendingChat: { friendId: string; at: number } | null = null;

/** Opens the friends panel on this friend's chat; a panel still loading picks it up when it mounts. */
export function openFriendChat(friendId: string) {
  pendingChat = { friendId, at: Date.now() };
  window.dispatchEvent(new CustomEvent<string>(FRIEND_CHAT_EVENT, { detail: friendId }));
}

export function takePendingFriendChat(): string | null {
  const pending = pendingChat;
  pendingChat = null;
  // A click the panel could not take (no panel on that screen) must not open a chat much later.
  return pending && Date.now() - pending.at < 5000 ? pending.friendId : null;
}
