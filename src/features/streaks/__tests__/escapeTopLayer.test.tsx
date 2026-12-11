import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { RewardsState, StreakState } from "@/features/rewards/rewards.api";
import { useMomentStore } from "@/stores/moment.store";

vi.mock("@/features/unlock/useUnlockFeed", () => ({ useUnlockFeedEnabled: () => true }));
vi.mock("@/features/flair/unlock/BadgeUnlockStrip", () => ({ BadgeUnlockStrip: () => null }));
vi.mock("@/features/rewards/MatchdayCalendar", () => ({ MatchdayCalendar: () => null }));
vi.mock("@/features/streaks/StreakFlame", () => ({ StreakFlame: () => null }));
vi.mock("@/features/store/components/CoinIcon", () => ({ CoinIcon: () => null }));
vi.mock("@/features/rewards/useRewards", () => ({ nextGoalText: () => "goal" }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (k: string) => k, locale: "en" }) }));
vi.mock("motion/react", async (orig) => ({ ...(await orig<typeof import("motion/react")>()), useReducedMotion: () => true }));

const { RewardSheet } = await import("@/features/rewards/RewardSheet");
const { StreakMoment } = await import("../StreakMoment");

const week = ["win", "win", "today", "future", "future", "future", "future"].map((state, i) => ({ day: `2026-12-0${i + 1}`, state })) as StreakState["week"];
const rewards = {
  enabled: true, timeZone: "UTC", zoneSource: "browser", zoneChangeFrom: null,
  today: { day: "2026-12-04", counted: true, utcDay: "2026-12-04", gamesCounted: 1, gamesCap: 10, dailiesCounted: 0, dailiesCap: 5, coins: 0 },
  calendar: { matchdays: 1, steps: [] },
  streak: { rule: "win", days: 1, countedToday: true, best: 1, freezes: 0, freezesMax: 3 },
  debut: { unlocked: false, at: null }, finish: null, nextGoal: { kind: "none" },
} as unknown as RewardsState;

const sheets = {
  "reward sheet": (onClose: () => void) => (
    <QueryClientProvider client={new QueryClient()}><RewardSheet state={rewards} onClose={onClose} /></QueryClientProvider>
  ),
  "streak moment": (onClose: () => void) => (
    <StreakMoment data={{ kind: "extended", days: 3, rule: "win", week, revealDay: null, freezes: 1, freezesMax: 3 }} onClose={onClose} />
  ),
};

beforeEach(() => {
  act(() => useMomentStore.setState({ layers: [] }));
});

describe("Escape belongs to the top layer", () => {
  for (const [name, draw] of Object.entries(sheets)) {
    it(`${name}: with another layer over it, Escape (focus still inside) leaves it open; on top again, Escape closes it`, () => {
      const onClose = vi.fn();
      const { baseElement } = render(draw(onClose));
      const dialog = baseElement.querySelector<HTMLElement>("[role='dialog']")!;
      let over = 0;
      act(() => { over = useMomentStore.getState().open("unlock"); });
      fireEvent.keyDown(dialog, { key: "Escape" });
      expect(onClose).not.toHaveBeenCalled();
      act(() => useMomentStore.getState().close(over));
      fireEvent.keyDown(dialog, { key: "Escape" });
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  }
});
