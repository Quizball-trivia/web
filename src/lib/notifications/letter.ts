import type { NotificationItem } from "@/lib/repositories/notifications.repo";

/**
 * A "letter" is an announcement notification the team wants one player to see
 * as a pop-up instead of a bell row. It is ordinary notification data: the row
 * carries `data.display === "letter"`, so sending one needs no deploy.
 */
export function isLetterNotification(item: NotificationItem): boolean {
  const data = (item.data ?? {}) as Record<string, unknown>;
  return item.type === "announcement" && data.display === "letter";
}

/** The newest unread letter that has not been closed in this session. */
export function findUnreadLetter(
  items: readonly NotificationItem[],
  dismissedIds: ReadonlySet<string>,
): NotificationItem | null {
  return (
    items.find((item) => isLetterNotification(item) && !item.readAt && !dismissedIds.has(item.id)) ?? null
  );
}

export type LetterParagraph = { text: string; kind: "plain" | "highlight" | "postscript" };

const POSTSCRIPT = /^P\.\s?S\.\s*/i;

/**
 * Blank lines separate paragraphs. `highlightIndex` (from `data.highlight`)
 * marks one paragraph as the boxed one; a paragraph that opens with "P.S."
 * becomes the postscript, with that prefix removed so the view can style it.
 */
export function parseLetterBody(body: string, highlightIndex: unknown): LetterParagraph[] {
  return body
    .split(/\n\s*\n/)
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text, index) => {
      if (POSTSCRIPT.test(text)) return { text: text.replace(POSTSCRIPT, ""), kind: "postscript" as const };
      return { text, kind: index === highlightIndex ? ("highlight" as const) : ("plain" as const) };
    });
}
