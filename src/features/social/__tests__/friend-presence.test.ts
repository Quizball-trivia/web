import { describe, expect, it } from "vitest";
import { messages } from "@/lib/i18n/messages";
import type { MessageKey } from "@/lib/i18n/messages";
import type { FriendActivity } from "@/lib/realtime/friend-chat.types";
import { presenceKind, presenceRank, presenceText, presenceTone } from "../friendPresence";

const en = messages.en as unknown as Record<string, Record<string, string>>;
const t = (key: MessageKey, params: Record<string, string | number> = {}) => {
  const [ns, name] = key.split(".");
  return en[ns][name].replace(/\{(\w+)\}/g, (_, p: string) => String(params[p]));
};
const now = Date.UTC(2026, 11, 21, 12);
const text = (activity: Partial<FriendActivity> | undefined) =>
  presenceText(activity && ({ friendId: "f", status: "online", ...activity } as FriendActivity), t, now);

describe("friend presence", () => {
  it("says what a friend is doing, by stage and mode", () => {
    expect(text({ stage: "searching", mode: "ranked", game: "football_grid" })).toBe(
      "Finding a ranked match · Football Tic-Tac-Toe",
    );
    expect(text({ stage: "searching", mode: "online", game: "auction" })).toBe("Finding a match · Auction");
    expect(text({ stage: "lobby", mode: "friends", game: "tenable", seats: { taken: 3, total: 8 } })).toBe(
      "In a lobby · Football Tenable · 3/8",
    );
    expect(text({ status: "playing", stage: "playing", mode: "online", game: "football_treble" })).toMatch(
      /^Playing online · /,
    );
    expect(text({ status: "playing", stage: "playing", mode: "friends", game: "codenames" })).toMatch(
      /^Playing with friends · /,
    );
    expect(text({ status: "playing", stage: "playing", mode: "ranked", game: "ranked_sim" })).toBe(
      "Playing ranked · Kick Off",
    );
    expect(text({ status: "hosting", game: "auction", inviteCode: "A" })).toBe("Hosting a room · Auction");
  });

  it("drops the game when the web does not know its name", () => {
    expect(text({ status: "playing", stage: "playing", mode: "ranked", game: "future_game" })).toBe("Playing ranked");
  });

  it("reads an older server's statuses", () => {
    expect(text({ status: "playing", game: "auction" })).toBe("Playing · Auction");
    expect(text({ canInvite: false })).toBe("In a lobby");
    expect(text({})).toBe("Online");
  });

  it("shows idle and last seen", () => {
    expect(text({ idle: true })).toBe("Idle");
    expect(text({ status: "offline", lastSeenAt: now - 5 * 60_000 })).toBe("Last seen 5m ago");
    expect(text({ status: "offline", lastSeenAt: now - 26 * 3_600_000 })).toBe("Last seen 1d ago");
    expect(text({ status: "offline" })).toBe("Offline");
    expect(text(undefined)).toBe("Offline");
  });

  it("puts joinable rooms first and idle friends after busy ones", () => {
    const rows: Array<Partial<FriendActivity>> = [
      { status: "offline" },
      { idle: true },
      { status: "playing", stage: "playing" },
      { status: "hosting", inviteCode: "X" },
      {},
    ];
    const ranked = rows
      .map((row) => ({ friendId: "f", status: "online", ...row }) as FriendActivity)
      .sort((a, b) => presenceRank(a) - presenceRank(b))
      .map(presenceTone);
    expect(ranked).toEqual(["busy", "free", "busy", "idle", "offline"]);
    expect(presenceRank({ friendId: "f", status: "hosting", inviteCode: "X" })).toBe(0);
    expect(presenceTone({ friendId: "f", status: "online", canInvite: false })).toBe("busy");
    expect(presenceTone({ friendId: "f", status: "hosting" })).toBe("busy");
    expect(presenceTone({ friendId: "f", status: "online", stage: "searching", idle: true })).toBe("busy");
  });

  it("gives each state its own kind, so each gets its own colour", () => {
    const kind = (activity: Partial<FriendActivity> | undefined) =>
      presenceKind(activity && ({ friendId: "f", status: "online", ...activity } as FriendActivity));
    expect(kind(undefined)).toBe("offline");
    expect(kind({ status: "offline" })).toBe("offline");
    expect(kind({ status: "hosting", inviteCode: "ABC" })).toBe("join");
    expect(kind({ status: "hosting" })).toBe("lobby");
    expect(kind({ stage: "searching", mode: "online" })).toBe("searching");
    expect(kind({ stage: "lobby", mode: "ranked" })).toBe("searching");
    expect(kind({ stage: "lobby", mode: "friends" })).toBe("lobby");
    expect(kind({ status: "playing", stage: "playing", mode: "ranked" })).toBe("ranked");
    expect(kind({ status: "playing", stage: "playing", mode: "friends" })).toBe("playing");
    expect(kind({ status: "playing" })).toBe("playing");
    expect(kind({ canInvite: false })).toBe("lobby");
    expect(kind({ idle: true })).toBe("idle");
    expect(kind({})).toBe("online");
  });
});
