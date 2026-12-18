import { describe, expect, it } from "vitest";
import type { NotificationItem } from "@/lib/repositories/notifications.repo";
import { findUnreadLetter, isLetterNotification, parseLetterBody } from "../letter";

function item(overrides: Partial<NotificationItem>): NotificationItem {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    type: "announcement",
    title: { en: "Thank you" },
    body: { en: "Hi" },
    data: { display: "letter" },
    readAt: null,
    createdAt: "2026-12-19T10:00:00.000Z",
    ...overrides,
  } as NotificationItem;
}

describe("letter notifications", () => {
  it("treats only announcements flagged as a letter as letters", () => {
    expect(isLetterNotification(item({}))).toBe(true);
    expect(isLetterNotification(item({ data: {} }))).toBe(false);
    expect(isLetterNotification(item({ type: "friend_request" }))).toBe(false);
  });

  it("finds the first unread letter and skips read or dismissed ones", () => {
    const read = item({ id: "a", readAt: "2026-12-19T11:00:00.000Z" });
    const dismissed = item({ id: "b" });
    const plain = item({ id: "c", data: {} });
    const unread = item({ id: "d" });
    expect(findUnreadLetter([read, dismissed, plain, unread], new Set(["b"]))?.id).toBe("d");
    expect(findUnreadLetter([read, plain], new Set())).toBeNull();
  });

  it("splits the body into paragraphs and marks the highlight and the postscript", () => {
    const body = "Hi Nick,\n\nFirst.\n\nSecond line one\nline two\n\nP.S. One more thing";
    expect(parseLetterBody(body, 2)).toEqual([
      { text: "Hi Nick,", kind: "plain" },
      { text: "First.", kind: "plain" },
      { text: "Second line one\nline two", kind: "highlight" },
      { text: "One more thing", kind: "postscript" },
    ]);
  });

  it("ignores a highlight that is not a paragraph index", () => {
    expect(parseLetterBody("A\n\nB", "1").every((p) => p.kind === "plain")).toBe(true);
  });
});
