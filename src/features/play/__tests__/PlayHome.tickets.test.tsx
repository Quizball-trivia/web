import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { translate } from "@/lib/i18n/messages";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { PlayHome } from "../PlayHome";

// Keep PlayHome, its mode flow, the real confirmation/offer, query cache and session store together.
const mocks = vi.hoisted(() => ({
  guest: false,
  push: vi.fn(),
  wallet: vi.fn(),
  reset: vi.fn(),
  search: new URLSearchParams(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  useSearchParams: () => mocks.search,
}));
vi.mock("@/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/config")>()),
  SEASON_3_ENABLED: true,
  RANKED_V2_ENABLED: false,
  ZONE_BOT_ENABLED: false,
}));
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: translate.bind(null, "en") }),
}));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: Object.assign(
    (read: (state: object) => unknown) => read(mocks.guest ? { status: "anonymous" } : { status: "authenticated", user: { id: "player" } }),
    { getState: () => ({ user: { id: "player" } }) },
  ),
}));
vi.mock("@/stores/realtimeMatch.store", () => ({
  useRealtimeMatchStore: Object.assign(() => mocks.reset, { getState: () => ({ sessionState: null }) }),
}));
vi.mock("@/lib/auth/useIsGuest", () => ({ useIsGuest: () => mocks.guest }));
vi.mock("@/lib/repositories/store.repo", () => ({ getStoreWallet: mocks.wallet }));
vi.mock("@/lib/queries/categories.queries", () => ({ useCategoriesList: () => ({}) }));
vi.mock("@/lib/queries/featuredCategories.queries", () => ({ useFeaturedCategories: () => ({}) }));
vi.mock("@/lib/queries/stats.queries", () => ({ useMatchStatsSummary: () => ({}) }));
vi.mock("@/lib/queries/ranked.queries", () => ({ useRankedProfile: () => ({}) }));
vi.mock("@/lib/analytics/game-events", () => ({
  markRankedQueueIntent: vi.fn(),
  trackModeSelected: vi.fn(),
}));
vi.mock("@/lib/realtime/socket-client", () => ({ logSocketDebug: vi.fn() }));
vi.mock("@/lib/hooks/useActiveEventMode", () => ({ useActiveEventMode: () => ({ isEventMode: false }) }));
vi.mock("@/hooks/useMobile", () => ({ useIsMobile: () => false }));
vi.mock("@/features/training/hooks/useTrainingCompletion", () => ({
  useTrainingCompletion: () => ({ isComplete: () => true }),
}));
vi.mock("@/features/friend/hooks/useDirectFriendRoom", () => ({ useDirectFriendRoom: () => ({}) }));
vi.mock("@/features/season3/Season3Trailer", () => ({ Season3Trailer: () => null }));
vi.mock("@/features/ads/ManualAdSlot", () => ({ ManualAdSlot: () => null }));
vi.mock("../MobileVerificationReminderExperiment", () => ({
  MobileVerificationReminderExperiment: () => null,
}));
vi.mock("@/components/shared/FriendPlayModal", () => ({ FriendPlayModal: () => null }));
vi.mock("@/features/training/components/TrainingOfferModal", () => ({ TrainingOfferModal: () => null }));
vi.mock("@/features/auction/components/AuctionModeModal", () => ({
  AuctionModeModal: ({ onFindOnline }: { onFindOnline: () => void }) => (
    <button onClick={onFindOnline}>Auction online</button>
  ),
}));
vi.mock("@/features/football-grid/components/FootballGridModeModal", () => ({
  FootballGridModeModal: ({ onFindOnline }: { onFindOnline: (pack: string) => void }) => (
    <button onClick={() => onFindOnline("european")}>Grid online</button>
  ),
}));
vi.mock("@/features/codenames/CodenamesModeModal", () => ({ CodenamesModeModal: () => null }));
vi.mock("@/features/marketing/public/PracticeLayer", () => ({ PracticeDemo: () => null }));
vi.mock("../RankedModeModal", () => ({ RankedModeModal: () => null }));
vi.mock("../season3/GameDialog", () => ({
  GameDialog: ({ onFindOpponent }: { onFindOpponent: () => void }) => (
    <button onClick={onFindOpponent}>Find opponent</button>
  ),
}));
vi.mock("../PlayModeScreen", async () => {
  const { usePlayModeFlows } = await import("../usePlayModeFlows");
  return {
    PlayModeScreen: (props: Parameters<typeof usePlayModeFlows>[0]) => usePlayModeFlows(props).modals,
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.guest = false;
  useAuthPromptStore.getState().close();
  mocks.search = new URLSearchParams();
  mocks.wallet.mockResolvedValue({ coins: 0, tickets: 1 });
  useGameSessionStore.getState().reset();
});
afterEach(() => {
  vi.unstubAllEnvs();
});

async function openPlay() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const page = () => (
    <QueryClientProvider client={client}>
      <PlayHome />
    </QueryClientProvider>
  );
  const view = render(page());
  await waitFor(() => expect(client.isFetching()).toBe(0));
  return () => view.rerender(page());
}

it("opens the ticket sheet on an empty live balance and keeps the player's room intact", async () => {
  vi.stubEnv("NODE_ENV", "development");
  await openPlay();
  mocks.wallet.mockResolvedValue({ coins: 0, tickets: 0 });
  fireEvent.click(screen.getByText("Find opponent"));
  expect(await screen.findByText(/out of tickets/i)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Get Premium" }));
  expect(screen.getByText(/Preview only/)).toBeVisible();
  expect(mocks.reset).not.toHaveBeenCalled();
  expect(mocks.push).not.toHaveBeenCalled();
});

it("closes the ranked deep-link confirmation and prompts a signed-out visitor before starting", async () => {
  mocks.guest = true;
  mocks.search.set("mode", "ranked");
  await openPlay();
  fireEvent.click(screen.getByRole("button", { name: /Play for/i }));
  expect(useAuthPromptStore.getState()).toMatchObject({ isOpen: true, intent: "signin" });
  expect(screen.queryByRole("button", { name: /Play for/i })).toBeNull();
  expect(mocks.reset).not.toHaveBeenCalled();
  expect(mocks.push).not.toHaveBeenCalled();
});

it.each(["close", "back"])("cancels a pending ranked start on %s", async (action) => {
  const rerender = await openPlay();
  mocks.search.set("mode", "ranked");
  rerender();
  let finish!: (wallet: { tickets: number; coins: number }) => void;
  mocks.wallet.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: /Play for/i }));
  if (action === "close") {
    fireEvent.click(screen.getAllByRole("button", { name: /close/i })[0]);
  } else {
    mocks.search.delete("mode");
    rerender();
  }
  await act(async () => finish({ tickets: 1, coins: 0 }));
  expect(mocks.reset).not.toHaveBeenCalled();
  expect(mocks.push).not.toHaveBeenCalled();
});

it("starts one ranked session after a refill even with a double click", async () => {
  mocks.wallet.mockResolvedValue({ coins: 0, tickets: 0 });
  await openPlay();
  mocks.wallet.mockResolvedValue({ coins: 0, tickets: 1 });
  const button = screen.getByText("Find opponent");
  fireEvent.click(button);
  fireEvent.click(button);
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/game"));
  expect(mocks.push).toHaveBeenCalledTimes(1);
  expect(useGameSessionStore.getState().stage).toBe("matchmaking");
});

it.each(["Auction online", "Grid online", "Find opponent"])(
  "offers test billing from %s at zero tickets",
  async (button) => {
    mocks.wallet.mockResolvedValue({ coins: 0, tickets: 0, premium: { active: false, state: "none" } });
    await openPlay();
    fireEvent.click(screen.getByText(button));
    fireEvent.click(await screen.findByRole("button", { name: "Get Premium" }));
    expect(screen.getByText(/Stripe test mode/)).toBeVisible();
    expect(mocks.push).not.toHaveBeenCalled();
  },
);

it.each([
  ["Auction online", "/auction"],
  ["Grid online", "/tic-tac-toe?source=matchmaking&pack=european"],
  ["Find opponent", "/game"],
])("lets a subscriber play %s with no tickets", async (button, href) => {
  mocks.wallet.mockResolvedValue({ coins: 0, tickets: 0, premium: { active: true, state: "active" } });
  await openPlay();
  fireEvent.click(screen.getByText(button));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(href));
});
