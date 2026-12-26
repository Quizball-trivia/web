import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { candidateDays } from "@/features/grid-daily/gridDaily.logic";
import { liveScore } from "@/features/tenable/tenable.view";

const { TodayMissingNote, boardHeading } = await import("../TodayMissingNote");
const { DailyEnd } = await import("../WordDailyShell");

describe("a day that was never stored", () => {
  it("says so with the older day's date, in every language", () => {
    for (const locale of ["en", "es", "ka", "tr", "ru", "pt", "de", "fr", "el", "it"]) {
      const { container, unmount } = render(<TodayMissingNote locale={locale} day="2026-12-09" />);
      expect(container.querySelector("[data-today-missing]")).toHaveTextContent("2026");
      unmount();
    }
  });

  it("dates an older day's ranking and leaves today's as it is", () => {
    expect(boardHeading("Today", "2026-12-16", "2026-12-16", "en")).toBe("Today");
    expect(boardHeading("Today", "2026-12-09", "2026-12-16", "en")).toBe("Ranking of 9 December 2026");
  });

  it("lets a guest have the latest Grid day once it is over", () => {
    const days = { "2026-12-08": 1, "2026-12-09": 1 };
    expect(candidateDays(days, false, "2026-12-09")[0]).toBe("2026-12-08");
    expect(candidateDays(days, false, "2026-12-16")[0]).toBe("2026-12-09");
  });
});

it("cheers a rank only after a win", () => {
  const props = { game: "tenable" as never, report: "tenable" as const, locale: "en", day: "2026-12-16", shareText: "x", guestOnPastBoard: false, ranked: true, rank: 1, leaderboard: null, onArchive: vi.fn(), friends: <i /> };
  const { rerender } = render(<DailyEnd {...props}>end</DailyEnd>);
  expect(screen.getByText(/#1/)).toBeInTheDocument();
  rerender(<DailyEnd {...props} lost>end</DailyEnd>);
  expect(screen.queryByText(/#1/)).toBeNull();
});

it("counts the slots of the list being played, once", () => {
  const seats = [{ seat: 0, score: 12 }, { seat: 1, score: 0 }];
  const slots = [{ rank: 10, by: 0 }, { rank: 3, by: 1 }, { rank: 2, by: null }];
  expect(liveScore({ phase: "turn", seats, slots } as never, 0)).toBe(22);
  expect(liveScore({ phase: "turn", seats, slots } as never, 1)).toBe(3);
  expect(liveScore({ phase: "roundEnd", seats, slots } as never, 0)).toBe(12);
});
