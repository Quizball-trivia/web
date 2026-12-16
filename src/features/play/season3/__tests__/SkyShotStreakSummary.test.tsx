import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SkyShotStreakSummary } from "../gamePage/SkyShotDailyBoard";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({
    locale: "en",
    t: (key: string, values?: { count?: number; days?: number }) => values?.count ?? values?.days ?? key,
  }),
}));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (select: (state: unknown) => unknown) => select({ user: { id: "member" } }),
}));
vi.mock("@/features/sky-shot/skyShot.game", () => ({
  loadSkyShotStreak: async () => ({ current: 4, best: 12, playedToday: true }),
}));

it("shows the member's Sky Shot streak, record and completion status", async () => {
  const view = render(
    <QueryClientProvider client={new QueryClient()}>
      <SkyShotStreakSummary />
    </QueryClientProvider>,
  );
  expect(await view.findByText("4")).toBeInTheDocument();
  expect(view.getByText("12")).toBeInTheDocument();
  expect(view.getByText("playSeason3.dailyDone")).toBeInTheDocument();
});
