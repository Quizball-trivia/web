import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth.store";
import type { RewardsState } from "@/features/rewards/rewards.api";

const api = vi.hoisted(() => ({ fetchUnlockPending: vi.fn(), claimUnlocks: vi.fn(), markUnlocksSeen: vi.fn() }));
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("../unlocks.api", () => api);
vi.mock("@/features/flair/unlock/BadgeUnlockStrip", () => ({ BadgeUnlockStrip: () => <div data-strip /> }));
vi.mock("@/features/rewards/MatchdayCalendar", () => ({ MatchdayCalendar: () => null }));
vi.mock("@/features/streaks/StreakFlame", () => ({ StreakFlame: () => null }));
vi.mock("@/features/store/components/CoinIcon", () => ({ CoinIcon: () => null }));
vi.mock("@/features/rewards/useRewards", () => ({ nextGoalText: () => "goal" }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (k: string) => k, locale: "en" }) }));
vi.mock("motion/react", async (orig) => ({ ...(await orig<typeof import("motion/react")>()), useReducedMotion: () => true }));

const { RewardSheet } = await import("@/features/rewards/RewardSheet");

const state = {
  enabled: true, timeZone: "UTC", zoneSource: "browser", zoneChangeFrom: null,
  today: { day: "2026-12-04", counted: true, utcDay: "2026-12-04", gamesCounted: 1, gamesCap: 10, dailiesCounted: 0, dailiesCap: 5, coins: 0 },
  calendar: { matchdays: 1, steps: [] },
  streak: { rule: "win", days: 1, countedToday: true, best: 1, freezes: 0, freezesMax: 3 },
  debut: { unlocked: false, at: null }, finish: null, nextGoal: { kind: "none" },
} as unknown as RewardsState;

const sheet = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><RewardSheet state={state} onClose={() => undefined} /></QueryClientProvider>);
const strip = () => document.querySelector("[data-strip]");

beforeEach(() => {
  vi.clearAllMocks();
  act(() => { useAuthStore.setState({ status: "authenticated", user: { id: "user-a" } as never }); });
});

describe("the reward sheet's badge strip beside the unlock feed", () => {
  it("feed on: no strip (the feed announces the badge)", async () => {
    api.fetchUnlockPending.mockResolvedValue({ enabled: true, count: 1 });
    sheet();
    await waitFor(() => expect(api.fetchUnlockPending).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 50));
    expect(strip()).toBeNull();
  });

  it("feed off (or an older server): the strip shows as before; never while still unknown", async () => {
    let resolve: (v: unknown) => void = () => undefined;
    api.fetchUnlockPending.mockImplementation(() => new Promise((r) => { resolve = r; }));
    sheet();
    await waitFor(() => expect(api.fetchUnlockPending).toHaveBeenCalled());
    expect(strip()).toBeNull();
    await act(async () => { resolve({ enabled: false, count: 0 }); });
    await waitFor(() => expect(strip()).not.toBeNull());
  });

  it("signed out: the strip renders as today (it decides on its own)", () => {
    act(() => { useAuthStore.setState({ status: "anonymous", user: null }); });
    sheet();
    expect(strip()).not.toBeNull();
    expect(api.fetchUnlockPending).not.toHaveBeenCalled();
  });
});
