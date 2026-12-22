import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { translate } from "@/lib/i18n/messages";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { PlayHome } from "../PlayHome";

// Keep PlayHome, its mode flow, the real confirmation dialog, query cache and session store together.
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
// The stand-in dialogs below draw their buttons while closed: mount every dialog straight away.
vi.mock("@/components/shared/lazyModal", async () => {
  const { lazy, Suspense } = await import("react");
  return {
    lazyModal: (load: () => Promise<React.ComponentType<object>>) => {
      const Modal = lazy(async () => ({ default: await load() }));
      return (props: object) => <Suspense fallback={null}><Modal {...props} /></Suspense>;
    },
  };
});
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
vi.mock("../PlayModeScreen", async () => {
  const { usePlayModeFlows } = await import("../usePlayModeFlows");
  return {
    PlayModeScreen: (props: Parameters<typeof usePlayModeFlows>[0]) => {
      const flows = usePlayModeFlows(props);
      // Season 3: the Kick Off card starts the search itself (no dialog in between).
      return (
        <>
          <button onClick={flows.openRankedFlow}>Kick Off card</button>
          {flows.modals}
        </>
      );
    },
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.guest = false;
  useAuthPromptStore.getState().close();
  mocks.search = new URLSearchParams();
  // A wallet from a backend that no longer sends any ticket field.
  mocks.wallet.mockResolvedValue({ coins: 0 });
  useGameSessionStore.getState().reset();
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

const playButton = () => screen.findByRole("button", { name: /^play$/i });

it("closes the ranked deep-link confirmation and prompts a signed-out visitor before starting", async () => {
  mocks.guest = true;
  mocks.search.set("mode", "ranked");
  await openPlay();
  fireEvent.click(await playButton());
  expect(useAuthPromptStore.getState()).toMatchObject({ isOpen: true, intent: "signin" });
  expect(screen.queryByRole("button", { name: /^play$/i })).toBeNull();
  expect(mocks.reset).not.toHaveBeenCalled();
  expect(mocks.push).not.toHaveBeenCalled();
});

it("shows the ranked confirmation with a plain Play button and no ticket cost or balance", async () => {
  mocks.search.set("mode", "ranked");
  await openPlay();
  expect(await playButton()).toBeVisible();
  expect(document.body).not.toHaveTextContent(/ticket/i);
  expect(screen.queryByRole("img", { name: /ticket/i })).toBeNull();
});

it.each(["close", "back"])("starts nothing when the ranked confirmation is dismissed by %s", async (action) => {
  const rerender = await openPlay();
  mocks.search.set("mode", "ranked");
  rerender();
  expect(await playButton()).toBeVisible();
  if (action === "close") {
    fireEvent.click(screen.getAllByRole("button", { name: /close/i })[0]);
  } else {
    mocks.search.delete("mode");
    rerender();
  }
  await waitFor(() => expect(screen.queryByRole("button", { name: /^play$/i })).toBeNull());
  expect(mocks.reset).not.toHaveBeenCalled();
  expect(mocks.push).not.toHaveBeenCalled();
});

it("starts one ranked session even with a double click", async () => {
  mocks.search.set("mode", "ranked");
  await openPlay();
  const button = await playButton();
  fireEvent.click(button);
  fireEvent.click(button);
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/game"));
  expect(mocks.push).toHaveBeenCalledTimes(1);
  expect(useGameSessionStore.getState().stage).toBe("matchmaking");
});

it.each([
  ["Auction online", "/auction"],
  ["Grid online", "/tic-tac-toe?source=matchmaking&pack=european"],
  ["Kick Off card", "/game"],
])("starts %s straight away with a wallet that has no ticket field, without checking the wallet", async (button, href) => {
  await openPlay();
  mocks.wallet.mockClear();
  fireEvent.click(await screen.findByText(button));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(href));
  expect(mocks.push).toHaveBeenCalledTimes(1);
  expect(mocks.wallet).not.toHaveBeenCalled();
});
