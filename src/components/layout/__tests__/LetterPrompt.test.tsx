import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LetterPrompt } from "@/components/layout/LetterPrompt";
import { useLetterPromptStore } from "@/stores/letterPrompt.store";

const markRead = vi.fn();
let items: unknown[] = [];

vi.mock("@/lib/queries/notifications.queries", () => ({
  useNotifications: () => ({ data: { items, unreadCount: 0 } }),
  useMarkNotificationRead: () => ({ mutate: markRead }),
}));
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t: (key: string) => key, locale: "en" }),
}));

const letter = {
  id: "letter-1",
  type: "announcement",
  title: { en: "Thank you, Nick" },
  body: { en: "Hi Nick,\n\nWe are listening.\n\nP.S. Big update soon" },
  data: { display: "letter", eyebrow: "From the Quizball team", highlight: 1 },
  readAt: null,
  createdAt: "2026-12-19T10:00:00.000Z",
};

describe("LetterPrompt", () => {
  beforeEach(() => {
    markRead.mockClear();
    useLetterPromptStore.getState().clear();
  });

  it("shows nothing to a player with no letter", () => {
    items = [{ ...letter, id: "plain", data: {} }, { ...letter, id: "fr", type: "friend_request" }];
    render(<LetterPrompt paused={false} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens an unread letter and marks it read once when closed", () => {
    items = [letter];
    render(<LetterPrompt paused={false} />);
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Thank you, Nick")).toBeTruthy();
    expect(screen.getByText("From the Quizball team")).toBeTruthy();
    expect(screen.getByText("Big update soon")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "common.close" }));
    expect(markRead).toHaveBeenCalledTimes(1);
    expect(markRead).toHaveBeenCalledWith("letter-1");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("waits while a game is on screen", () => {
    items = [letter];
    render(<LetterPrompt paused />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does not reopen a read letter by itself, but the bell can reopen it", () => {
    items = [{ ...letter, readAt: "2026-12-19T11:00:00.000Z" }];
    const view = render(<LetterPrompt paused={false} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    useLetterPromptStore.getState().reopen("letter-1");
    view.rerender(<LetterPrompt paused={false} />);
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "common.close" }));
    expect(markRead).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
