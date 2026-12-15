"use client";

import type { ReactNode } from "react";
import { Season3Trailer } from "@/features/season3/Season3Trailer";
import { ManualAdSlot } from '@/features/ads/ManualAdSlot';
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { useAuthStore } from "@/stores/auth.store";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RANKED_V2_ENABLED, SEASON_3_ENABLED, ZONE_BOT_ENABLED } from "@/lib/config";
import { PlayModeScreen } from "@/features/play/PlayModeScreen";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getQuestionsListQuery } from "@/lib/queries/questions.queries";
import { useCategoriesList } from "@/lib/queries/categories.queries";
import { useFeaturedCategories } from "@/lib/queries/featuredCategories.queries";
import { useMatchStatsSummary } from "@/lib/queries/stats.queries";
import { useRankedProfile } from "@/lib/queries/ranked.queries";
import { useStoreWallet, getStoreWalletQuery } from "@/lib/queries/store.queries";
import { ticketsOff } from "@/lib/tickets";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import { useRankedMatchmakingStore } from "@/stores/rankedMatchmaking.store";
import type { CategorySummary, GameQuestion } from "@/lib/domain";
import type { ListQuestionsQuery } from "@/lib/repositories/questions.repo";
import { QUESTION_COUNT } from "@/lib/constants/game";
import { queryKeys } from "@/lib/queries/queryKeys";
import { markRankedQueueIntent, trackModeSelected } from "@/lib/analytics/game-events";
import { shuffleArray } from "@/lib/utils";
import { useLocale } from "@/contexts/LocaleContext";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { logSocketDebug } from "@/lib/realtime/socket-client";
import { MobileVerificationReminderExperiment } from "@/features/play/MobileVerificationReminderExperiment";
import { useTrainingCompletion } from "@/features/training/hooks/useTrainingCompletion";

// Ranked entry costs 1 ticket — mirrors ModeConfirmModal's CONFIG.ranked.entryCost.
const RANKED_TICKET_COST = 1;

/** The Play screen body, shared by /play (members) and the locale hubs (guests). */
export function PlayHome({ intro, beforeFooter }: { intro?: ReactNode; beforeFooter?: ReactNode } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const introBelowGames = SEASON_3_ENABLED && !searchParams.get("layout");
  // Public pages send guests here with ?signin=1: open the sign-in dialog at once.
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  const authStatus = useAuthStore((state) => state.status);
  useEffect(() => {
    if (searchParams.get("signin") === "1" && authStatus === "anonymous") openAuthPrompt();
  }, [searchParams, authStatus, openAuthPrompt]);
  const { t } = useLocale();
  const startSession = useGameSessionStore((state) => state.startSession);
  const resetRealtime = useRealtimeMatchStore((state) => state.reset);
  const queryClient = useQueryClient();
  // Categories and the wallet only matter for starting a match; a signed-out
  // visitor on the hub never gets there, so the guest page makes no such calls.
  const isGuest = useIsGuest();
  const { data: featuredData } = useFeaturedCategories({ enabled: !isGuest });
  const { data: matchStatsSummary = null } = useMatchStatsSummary();
  const { data: rankedProfile, isLoading: rankedProfileLoading } = useRankedProfile();

  // New-player training gate: offer the guided training match before the very
  // first ranked qualifier — only for members with zero placement matches who
  // have not played or skipped it. `trainingSeen` mirrors the stored flag in
  // state so skipping stops the offer immediately.
  const trainingCompletion = useTrainingCompletion();
  const [trainingSeen, setTrainingSeen] = useState(false);
  const skipTraining = () => {
    trainingCompletion.markComplete();
    setTrainingSeen(true);
  };
  const shouldOfferTraining =
    !isGuest
    && !trainingSeen
    && !rankedProfileLoading
    && rankedProfile != null
    && rankedProfile.placementStatus !== "placed"
    && (rankedProfile.placementPlayed ?? 0) === 0
    && !trainingCompletion.isComplete();
  const startTraining = () => {
    resetRealtime();
    useRankedMatchmakingStore.getState().clearRankedMatchmaking();
    startSession({ mode: "training" });
    router.push("/game");
  };
  // Auction tutorial gate: offered once before the first "Find opponents" in
  // the Auction dialog; playing or skipping it marks the auction tutorial seen.
  const auctionTrainingCompletion = useTrainingCompletion("auction");
  const [auctionTrainingSeen, setAuctionTrainingSeen] = useState(false);
  const shouldOfferAuctionTraining = !isGuest && !auctionTrainingSeen && !auctionTrainingCompletion.isComplete();
  const startAuctionTraining = () => {
    resetRealtime();
    startSession({ mode: "training", trainingGame: "auction" });
    router.push("/game");
  };
  const skipAuctionTraining = () => {
    auctionTrainingCompletion.markComplete();
    setAuctionTrainingSeen(true);
  };
  const gridTrainingCompletion = useTrainingCompletion("grid");
  const [gridTrainingSeen, setGridTrainingSeen] = useState(false);
  const shouldOfferGridTraining = !isGuest && !gridTrainingSeen && !gridTrainingCompletion.isComplete();
  const startGridTraining = () => {
    resetRealtime();
    startSession({ mode: "training", trainingGame: "grid" });
    router.push("/game");
  };
  const skipGridTraining = () => {
    gridTrainingCompletion.markComplete();
    setGridTrainingSeen(true);
  };
  const { data: storeWallet } = useStoreWallet();
  const { data: categoriesData } = useCategoriesList({
    limit: 100,
    page: 1,
    is_active: "true",
  }, { enabled: !isGuest });

  const defaultCategory: CategorySummary | undefined =
    featuredData?.items[0]?.category ?? categoriesData?.items[0];

  // Refresh the ticket balance whenever the Play screen opens so the ranked
  // confirm modal shows the correct insufficient-tickets state up front (the
  // cached wallet seeded from localStorage can otherwise be stale).
  useEffect(() => {
    if (isGuest) return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
  }, [queryClient, isGuest]);

  const fetchQuestions = async (categoryId?: string) => {
    const filters: ListQuestionsQuery = {
      category_id: categoryId,
      status: "published",
      page: 1,
      limit: QUESTION_COUNT,
    };

    const result = await queryClient.fetchQuery(
      getQuestionsListQuery(filters),
    );

    const items = result.items.slice(0, QUESTION_COUNT);
    return items;
  };

  const startMatch = async (params: {
    mode: "solo" | "ranked" | "quizball" | "buzzer";
    matchType?: "ranked" | "friendly";
  }) => {
    // Always clear stale realtime state before opening a new game flow.
    const previousSessionState = useRealtimeMatchStore.getState().sessionState;
    resetRealtime();
    if (params.mode === "ranked" && previousSessionState) {
      useRealtimeMatchStore.getState().setSessionState(previousSessionState);
      logSocketDebug("ranked preserved session state after realtime reset", {
        state: previousSessionState.state,
        queueSearchId: previousSessionState.queueSearchId,
        waitingLobbyId: previousSessionState.waitingLobbyId,
        activeMatchId: previousSessionState.activeMatchId,
      });
    }
    useRankedMatchmakingStore.getState().clearRankedMatchmaking();

    // For ranked mode, start matchmaking without pre-fetching questions
    // Questions will be fetched after category blocking
    if (params.mode === "ranked") {
      // Gate on the LIVE ticket balance before entering the search screen — the
      // cached wallet (seeded from localStorage) can be stale and let a 0-ticket
      // player into matchmaking, where the server then rejects the queue join and
      // strands them on the searching map. Refetch fresh; if they can't afford it,
      // bounce to the store instead of starting.
      let liveTickets = storeWallet?.tickets ?? 0;
      let noTickets = ticketsOff(storeWallet);
      try {
        const fresh = await queryClient.fetchQuery(getStoreWalletQuery());
        liveTickets = fresh.tickets;
        noTickets = ticketsOff(fresh);
      } catch {
        // Network hiccup — fall back to the cached value rather than hard-blocking.
      }
      if (!noTickets && liveTickets < RANKED_TICKET_COST) {
        logSocketDebug("ranked start blocked before navigation", {
          cachedTickets: storeWallet?.tickets ?? null,
          liveTickets,
          requiredTickets: RANKED_TICKET_COST,
        });
        toast.error(t("modeConfirm.notEnoughTickets"));
        router.push("/store");
        return;
      }

      logSocketDebug("ranked start requested from play screen", {
        cachedTickets: storeWallet?.tickets ?? null,
        liveTickets,
        requiredTickets: RANKED_TICKET_COST,
      });
      markRankedQueueIntent("mode_select");
      startSession({
        ...params,
        matchType: "ranked",
        questionCount: QUESTION_COUNT,
      });
      router.push("/game");
      return;
    }

    // For other modes, use default category
    const selectedCategory = defaultCategory;

    if (!selectedCategory) {
      toast.error(t('play.toastCategoriesLoadFail'));
      return;
    }

    // Invalidate questions cache to ensure fresh data each game
    await queryClient.invalidateQueries({
      queryKey: queryKeys.questions.all,
    });

    let questions: GameQuestion[] = [];
    try {
      const fetched = await fetchQuestions(selectedCategory.id);
      // Shuffle questions for randomized order
      const shuffledQuestions = shuffleArray(fetched);
      questions = shuffledQuestions.map((question) => ({
        ...question,
        categoryName: selectedCategory.name,
      }));
    } catch {
      toast.error(t('play.toastQuestionsLoadFail'));
      return;
    }

    if (questions.length === 0) {
      toast.error(t('play.toastNoQuestions'));
      return;
    }

    const baseConfig = {
      categoryId: selectedCategory.id,
      categoryName: selectedCategory.name,
      categoryIcon: selectedCategory.icon || "⚽",
      questionCount: QUESTION_COUNT,
    };

    startSession({ ...params, ...baseConfig }, questions);
    router.push("/game");
  };

  return (
    <div className="relative min-h-full overflow-clip">
      <div className="relative z-10">
        {!introBelowGames && intro}
        <PlayModeScreen
          playHomeNotice={
            <>
              <MobileVerificationReminderExperiment />
              {!searchParams.get("view") && !searchParams.get("layout") && <Season3Trailer />}
            </>
          }
          initialMode={searchParams.get("mode") === "ranked" ? "ranked" : undefined}
          onSelectMode={(mode) => {
            trackModeSelected(mode);
            if (mode === "solo") {
              void startMatch({ mode: "solo" });
              return;
            }
            if (mode === "ranked") {
              // Ranked 2.0 (zone match) beta queue: both flags, the same condition the /ranked2 page checks.
              if (RANKED_V2_ENABLED && ZONE_BOT_ENABLED) {
                router.push("/ranked2");
                return;
              }
              void startMatch({ mode: "ranked", matchType: "ranked" });
              return;
            }
            void startMatch({ mode: "quizball", matchType: "friendly" });
          }}
          ticketsRemaining={storeWallet?.tickets}
          matchStatsSummary={matchStatsSummary}
          rankedProfile={rankedProfile ?? null}
          rankedProfileLoading={rankedProfileLoading}
          beforeFooter={introBelowGames && intro ? <>{intro}{beforeFooter}</> : beforeFooter}
          adSlot={<ManualAdSlot placement="lobby" />}
          trainingOffer={{ shouldOffer: shouldOfferTraining, onPlayTraining: startTraining, onSkip: skipTraining }}
          auctionTraining={{ shouldOffer: shouldOfferAuctionTraining, onPlay: startAuctionTraining, onSkip: skipAuctionTraining }}
          gridTraining={{ shouldOffer: shouldOfferGridTraining, onPlay: startGridTraining, onSkip: skipGridTraining }}
        />
      </div>
    </div>
  );
}
