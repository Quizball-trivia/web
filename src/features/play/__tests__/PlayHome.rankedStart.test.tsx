import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  startSession: vi.fn(),
  resetRealtime: vi.fn(),
  clearRankedMatchmaking: vi.fn(),
  markRankedQueueIntent: vi.fn(),
  fetchQuery: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ fetchQuery: mocks.fetchQuery, invalidateQueries: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { error: mocks.toastError } }));
vi.mock("@/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/config")>()),
  RANKED_V2_ENABLED: false,
  ZONE_BOT_ENABLED: false,
}));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key }) }));
vi.mock("@/features/ads/ManualAdSlot", () => ({ ManualAdSlot: () => null }));
vi.mock("@/features/play/MobileVerificationReminderExperiment", () => ({ MobileVerificationReminderExperiment: () => null }));
vi.mock("@/stores/authPrompt.store", () => ({
  useAuthPromptStore: (selector: (state: { open: () => void }) => unknown) => selector({ open: vi.fn() }),
}));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (state: { status: string }) => unknown) => selector({ status: "authenticated" }),
}));
vi.mock("@/stores/gameSession.store", () => ({
  useGameSessionStore: (selector: (state: { startSession: typeof mocks.startSession }) => unknown) =>
    selector({ startSession: mocks.startSession }),
}));
vi.mock("@/stores/realtimeMatch.store", () => ({
  useRealtimeMatchStore: Object.assign(
    (selector: (state: { reset: typeof mocks.resetRealtime }) => unknown) => selector({ reset: mocks.resetRealtime }),
    { getState: () => ({ sessionState: null, setSessionState: vi.fn() }) },
  ),
}));
vi.mock("@/stores/rankedMatchmaking.store", () => ({
  useRankedMatchmakingStore: { getState: () => ({ clearRankedMatchmaking: mocks.clearRankedMatchmaking }) },
}));
vi.mock("@/lib/queries/categories.queries", () => ({ useCategoriesList: () => ({ data: undefined }) }));
vi.mock("@/lib/queries/featuredCategories.queries", () => ({ useFeaturedCategories: () => ({ data: undefined }) }));
vi.mock("@/lib/queries/stats.queries", () => ({ useMatchStatsSummary: () => ({ data: null }) }));
vi.mock("@/lib/queries/ranked.queries", () => ({
  useRankedProfile: () => ({ data: { placementStatus: "placed", placementPlayed: 3 }, isLoading: false }),
}));
vi.mock("@/lib/analytics/game-events", () => ({
  markRankedQueueIntent: mocks.markRankedQueueIntent,
  trackModeSelected: vi.fn(),
}));
vi.mock("@/lib/auth/useIsGuest", () => ({ useIsGuest: () => false }));
vi.mock("@/lib/realtime/socket-client", () => ({ logSocketDebug: vi.fn() }));
vi.mock("@/features/training/hooks/useTrainingCompletion", () => ({
  useTrainingCompletion: () => ({ isComplete: () => true, markComplete: vi.fn() }),
}));
vi.mock("@/features/play/PlayModeScreen", () => ({
  PlayModeScreen: (props: { onSelectMode: (mode: "ranked") => void }) => (
    <button type="button" onClick={() => props.onSelectMode("ranked")}>Play ranked</button>
  ),
}));

import { PlayHome } from "../PlayHome";

describe("PlayHome ranked start", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("starts the ranked queue without a wallet check or a store redirect", async () => {
    render(<PlayHome />);

    fireEvent.click(screen.getByRole("button", { name: "Play ranked" }));

    await vi.waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/game"));
    expect(mocks.startSession).toHaveBeenCalledWith(
      expect.objectContaining({ mode: "ranked", matchType: "ranked" }),
    );
    expect(mocks.markRankedQueueIntent).toHaveBeenCalledWith("mode_select");
    expect(mocks.fetchQuery).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalledWith("/store");
    expect(mocks.toastError).not.toHaveBeenCalled();
  });
});
