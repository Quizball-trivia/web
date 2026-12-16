import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { translate } from "@/lib/i18n/messages";
import type { RewardsState, StreakState } from "@/features/rewards/rewards.api";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: never, params?: Record<string, string | number>) => translate("en", key, params) }),
}));
vi.mock("@/features/streaks/StreakNotices", () => ({ StreakNotices: () => null }));

const { PlayStreak } = await import("../Season3Play");

const streak = {
  rule: "win", days: 4, countedToday: false, best: 9, freezes: 2, freezesMax: 3, freezeCoins: 500,
  todayEndsAt: "2026-12-03T20:00:00Z", week: [], saved: null, lost: null, nextCelebration: 7,
  milestones: [], every: { days: 30, coins: 1500 },
} as unknown as StreakState;

describe("Play page streak strip (Season 3)", () => {
  it("is not rendered without the rewards state: no legacy daily-challenge streak under the online-win copy", () => {
    const { container } = render(<PlayStreak rewards={null} />);
    expect(container.innerHTML).toBe("");
  });

  it("shows the rewards streak with the Sky Shot rule even for older payloads", () => {
    const { container } = render(<PlayStreak rewards={{ streak } as unknown as RewardsState} />);
    expect(container.querySelector("[data-streak-days]")?.getAttribute("data-streak-days")).toBe("4");
    expect(container.textContent).toContain("Finish today’s Sky Shot");
  });
});
