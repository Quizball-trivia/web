import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { usePlayerStreak } from "../usePlayerStreak";

const state = vi.hoisted(() => ({
  sky: null as { current: number; playedToday: boolean } | null,
  skyFails: false,
  rewards: null as { streak: Record<string, unknown> } | null,
}));

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en" }) }));
vi.mock("@/stores/auth.store", () => ({ useAuthStore: (select: (s: unknown) => unknown) => select({ user: { id: "u1" } }) }));
vi.mock("@/features/wordgames/daily/wordDaily.logic", () => ({ releaseDay: () => "2026-12-21" }));
vi.mock("@/features/rewards/useRewards", () => ({ rewardsQueryKey: (id: string) => ["rewards", id], useRewardsState: () => state.rewards }));
vi.mock("@/features/play/season3/gamePage/skyShotBoardQuery", () => ({
  skyShotStreakQuery: (id: string) => ({
    queryKey: ["sky-shot", "streak", id],
    queryFn: async () => {
      if (state.skyFails) throw new Error("down");
      return state.sky;
    },
    retry: false,
  }),
}));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  state.sky = null;
  state.skyFails = false;
  state.rewards = null;
});

it("counts a Longshot finished before the rewards state caught up", async () => {
  state.rewards = { streak: { rule: "sky_shot", days: 0, today: "2026-12-21", countedToday: false } };
  state.sky = { current: 1, playedToday: true };
  const { result } = renderHook(() => usePlayerStreak(), { wrapper });
  await waitFor(() => expect(result.current.days).toBe(1));
  expect(result.current.playedToday).toBe(true);
  expect(result.current.known).toBe(true);
});

it("keeps the rewards count when it is ahead, and ignores a streak with another rule", async () => {
  state.rewards = { streak: { rule: "sky_shot", days: 5, today: "2026-12-21", countedToday: true } };
  state.sky = { current: 4, playedToday: false };
  const { result, unmount } = renderHook(() => usePlayerStreak(), { wrapper });
  await waitFor(() => expect(result.current.days).toBe(5));
  unmount();

  state.rewards = { streak: { rule: "win", days: 9, today: "2026-12-21", countedToday: true } };
  state.sky = { current: 2, playedToday: false };
  const other = renderHook(() => usePlayerStreak(), { wrapper });
  await waitFor(() => expect(other.result.current.days).toBe(2));
  expect(other.result.current.member).toBeNull();
});

it("is unknown when neither source answered", async () => {
  state.skyFails = true;
  const { result } = renderHook(() => usePlayerStreak(), { wrapper });
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(result.current.known).toBe(false);
  expect(result.current.days).toBe(0);
});
