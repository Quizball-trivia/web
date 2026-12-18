"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { markSeason3Return } from '@/features/season3/season3.repo';
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MatchmakingMapScreen } from "@/components/match/MatchmakingMapScreen";
import { ShowdownScreen } from "@/components/ShowdownScreen";
import { RankedCategoryBlockingScreen } from "@/features/play/RankedCategoryBlockingScreen";
import { RealtimeResultsScreen } from "./RealtimeResultsScreen";
import { ManualAdSlot } from '@/features/ads/ManualAdSlot';
import type { MatchResultSummary } from "./results/results.types";
import { CancelledMatchScreen } from "./CancelledMatchScreen";
import { RealtimePossessionMatchScreen } from "@/features/possession/RealtimePossessionMatchScreen";
import { RealtimePartyQuizScreen } from "@/features/party/RealtimePartyQuizScreen";
import { PartyQuizResultsScreen } from "@/features/party/PartyQuizResultsScreen";
import { usePartyRewards } from "@/features/party/usePartyRewards";
import { getSocket } from "@/lib/realtime/socket-client";
import type { MatchFinalResultsPayload } from "@/lib/realtime/socket.types";
import { logger } from "@/utils/logger";
import { useGameStageTransitions, type RankedJoinRefusal } from "@/lib/match/useGameStageTransitions";
import { useRankedMatchmakingStore } from "@/stores/rankedMatchmaking.store";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import { resolveAvatarUrl } from "@/lib/avatars";
import { LoadingScreen } from "@/components/shared/LoadingScreen";
import { useLocale } from "@/contexts/LocaleContext";
import { tierFromRp } from "@/utils/rankedTier";
import { parseRp } from "@/lib/utils";
import { useEnsureGuestPrincipal } from '@/lib/realtime/realtime-principal';
import { AuctionTrainingScreen } from '@/features/auction-training/AuctionTrainingScreen';
import { GridTrainingScreen } from '@/features/grid-training/GridTrainingScreen';
import { TrainingMatchScreen } from "@/features/training/TrainingMatchScreen";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { QUESTION_COUNT } from "@/lib/constants/game";
import { useGameStageState } from "@/features/game/hooks/useGameStageState";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { RankedTicketOffer } from "@/features/store/tickets/RankedTicketOffer";
import { checkRankedEntry } from "@/features/store/tickets/checkRankedEntry";
import { ticketsOff } from "@/lib/tickets";
import {
  markExitToPlayPending,
  markRankedQueueIntent,
  trackExitToPlayStarted,
  trackRankedPlayAgainClicked,
  trackRankedWinStreakPromptShown,
  trackResultsMainMenuClicked,
  type ExitToPlaySource,
} from "@/lib/analytics/game-events";
import {
  getPostMatchWinStreakCount,
  loadRankedWinStreakExperimentVariant,
  type RankedWinStreakExperimentVariant,
} from "@/lib/experiments/rankedWinStreakExperiment";

const POSSESSION_TOTAL_QUESTIONS_FALLBACK = 12;
const RANKED_BOOT_TIMEOUT_MS = 90_000;
const RANKED_BOOT_NOTICE_DISMISS_MS = 8_000;

function isAiOpponentInfo(opponentInfo: { id?: string; isAiOpponent?: boolean } | null | undefined): boolean {
  if (!opponentInfo) return false;
  if (typeof opponentInfo.isAiOpponent === 'boolean') return opponentInfo.isAiOpponent;
  return typeof opponentInfo.id === 'string' && !/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(opponentInfo.id);
}

/** A partner view (Freecroco) runs ranked here: its own exit and result screen, no tickets, store or rematch. */
export interface GameStageRouterPartnerMode {
  onExit: () => void;
  renderResult: (result: {
    matchId: string | null;
    final: MatchFinalResultsPayload | null;
    /** Null for a cancelled match. */
    summary: MatchResultSummary | null;
    cancelled: boolean;
  }) => ReactNode;
}

export function GameStageRouter({ partner }: { partner?: GameStageRouterPartnerMode } = {}) {
  const router = useRouter();
  const leaveGame = useCallback((mode: "push" | "replace") => {
    if (partner) partner.onExit();
    else if (mode === "push") router.push("/play");
    else router.replace("/play");
  }, [partner, router]);
  const { t, locale } = useLocale();
  useEnsureGuestPrincipal(locale);
  const {
    player,
    authUser,
    selfUserId,
    stage,
    config,
    setStage,
    resetGameSession,
    realtimeLobby,
    realtimeDraft,
    realtimeMatch,
    realtimeError,
    sessionState,
    partyDropout,
    cancelledMatch,
    exitCompletedMatchToLobby,
    resetRealtime,
    clearRankedMatchmaking,
    rankedSearching,
    rankedSearchDurationMs,
    rankedSearchStartedAt,
    rankedFoundOpponent,
    rankedQueueLeftAt,
    rankedQueueLeftSeq,
    rankedQueueLeftSource,
    rankedProfile,
    socket,
    socketConnected,
    socketId,
    isMultiplayer,
    opponent,
    matchType,
    isPartyQuizMatch,
    playerGameAvatar,
    opponentGameAvatar,
    stableRankedProfile,
    stableProgression,
  } = useGameStageState();

  // Ranked replay costs a ticket. match:final_results invalidates the wallet
  // query, so while the refetch is in flight the cached count may be stale —
  // we gray the button out during that window (without the "no tickets" hint,
  // since the real count isn't known yet) and the click handler additionally
  // revalidates against a live fetch before entering matchmaking.
  const queryClient = useQueryClient();
  const { data: storeWallet, isFetching: walletFetching } = useStoreWallet({ enabled: !partner });
  const noTickets = ticketsOff(storeWallet);
  const hasRankedTicket = noTickets || (storeWallet?.tickets ?? 0) >= 1;
  const [ticketOfferOpen, setTicketOfferOpen] = useState(false);
  if (ticketOfferOpen && stage === "matchmaking") setTicketOfferOpen(false);
  const startSession = useGameSessionStore(state => state.startSession);
  const replayPending = useRef(false);
  useEffect(() => () => { replayPending.current = false; }, [stage]);
  const replayRanked = async () => {
    if (replayPending.current) return;
    replayPending.current = true;
    try {
      const entry = await checkRankedEntry(queryClient, storeWallet);
      if (!replayPending.current) return;
      if (entry === "unavailable") {
        toast.error(t("modeConfirm.packsUnavailable"));
        return;
      }
      if (entry === "empty") {
        setTicketOfferOpen(true);
        return;
      }
      markRankedQueueIntent("play_again");
      resetRealtime();
      clearRankedMatchmaking();
      // Replayed results after a reload have no local session to advance.
      if (!config) startSession({ mode: "ranked", matchType: "ranked", questionCount: QUESTION_COUNT });
      else setStage("matchmaking");
    } finally {
      replayPending.current = false;
    }
  };
  const playAgainDisabled = matchType === "ranked" && !noTickets && walletFetching;
  const playAgainHint =
    matchType === "ranked" && !walletFetching && storeWallet && !hasRankedTicket
      ? t("modeConfirm.notEnoughTickets")
      : null;

  const finalResults = realtimeMatch.finalResults;
  const resultMatchId = finalResults?.matchId ?? realtimeMatch.matchId ?? null;
  const partyRewards = usePartyRewards(resultMatchId, selfUserId, isPartyQuizMatch && Boolean(finalResults));
  const eligibleWinStreakCount = getPostMatchWinStreakCount({
    matchType,
    winnerId: finalResults?.winnerId,
    selfUserId,
    cancelledNoContest: finalResults?.cancelledNoContest === true,
    preMatchWinStreak: stableRankedProfile?.currentWinStreak,
  });
  const winStreakAssignmentKey =
    resultMatchId && eligibleWinStreakCount != null
      ? `${resultMatchId}:${eligibleWinStreakCount}`
      : null;
  const [resolvedWinStreakAssignment, setResolvedWinStreakAssignment] = useState<{
    key: string;
    variant: RankedWinStreakExperimentVariant;
  } | null>(null);
  const winStreakExperimentVariant =
    resolvedWinStreakAssignment?.key === winStreakAssignmentKey
      ? resolvedWinStreakAssignment.variant
      : 'not_enrolled';
  const winStreakAssignmentRef = useRef<{
    key: string;
    promise: Promise<RankedWinStreakExperimentVariant>;
  } | null>(null);
  const trackedWinStreakPromptRef = useRef<string | null>(null);

  useEffect(() => {
    if (!winStreakAssignmentKey || eligibleWinStreakCount == null) return;

    let assignment = winStreakAssignmentRef.current;
    if (assignment?.key !== winStreakAssignmentKey) {
      assignment = {
        key: winStreakAssignmentKey,
        promise: loadRankedWinStreakExperimentVariant({
          streakCount: eligibleWinStreakCount,
          createdAt: authUser?.created_at,
        }),
      };
      winStreakAssignmentRef.current = assignment;
    }

    let active = true;
    void assignment.promise.then((variant) => {
      if (active) {
        setResolvedWinStreakAssignment({
          key: winStreakAssignmentKey,
          variant,
        });
      }
    });
    return () => {
      active = false;
    };
  }, [authUser?.created_at, eligibleWinStreakCount, winStreakAssignmentKey]);

  useEffect(() => {
    if (
      winStreakExperimentVariant !== 'test'
      || !resultMatchId
      || eligibleWinStreakCount == null
    ) {
      return;
    }

    const promptKey = `${resultMatchId}:${eligibleWinStreakCount}`;
    if (trackedWinStreakPromptRef.current === promptKey) return;
    trackedWinStreakPromptRef.current = promptKey;
    trackRankedWinStreakPromptShown({
      matchId: resultMatchId,
      winStreakCount: eligibleWinStreakCount,
    });
  }, [eligibleWinStreakCount, resultMatchId, winStreakExperimentVariant]);

  const exitNavigationRef = useRef(false);
  const forfeitedMatchIdRef = useRef<string | null>(null);
  const showingFinalResultsFromReplay = stage === "idle" && Boolean(realtimeMatch.finalResults);
  const [rankedBootNotice, setRankedBootNotice] = useState<{ id: string; message: string } | null>(null);
  const rankedBootHadPairingRef = useRef(false);
  const rankedBootAbortHandledRef = useRef(false);
  const lastRankedQueueLeftSeqRef = useRef(rankedQueueLeftSeq);
  const lastRankedBootSessionStateRef = useRef(sessionState?.state ?? null);
  const hasLiveLobby = Boolean(realtimeLobby && realtimeLobby.status !== "closed");
  const isRankedCategoryStage = stage === "categoryBlocking" && matchType === "ranked";
  const hasActiveRankedPairingEvidence = Boolean(
    realtimeDraft ||
      hasLiveLobby ||
      realtimeMatch.matchId ||
      sessionState?.activeMatchId ||
      sessionState?.waitingLobbyId ||
      (sessionState?.openLobbyIds?.length ?? 0) > 0
  );
  const isRankedBootPreparing =
    isRankedCategoryStage &&
    !realtimeMatch.matchId &&
    (!realtimeDraft || !hasLiveLobby);

  // Declared before the hook so its ranked guard can leave matchmaking; exitToPlay is defined below.
  const exitToPlayRef = useRef<(source?: ExitToPlaySource) => void>(() => {});
  const handleRankedBlocked = useCallback((reason: RankedJoinRefusal) => {
    // The search never started: leave the screen only. No queue/lobby leave — that would pull the player out of their room.
    // The same refusal can reach both players. The ranked dialog checks this player’s wallet.
    if (reason === "active_match") toast.error(t("matchmaking.alreadyInGame"));
    exitToPlayRef.current(reason === "no_tickets" ? "ranked_no_tickets" : "ranked_blocked");
  }, [t]);

  useGameStageTransitions({
    isMultiplayer,
    stage,
    config,
    socket,
    realtimeDraft,
    realtimeMatch,
    setStage,
    onRankedBlocked: handleRankedBlocked,
  });

  const showdownType = matchType === "ranked" ? "ranked" : "friendly";

  const exitToPlay = useCallback((source: ExitToPlaySource = "generic") => {
    replayPending.current = false;
    // The idle-stage fallback must not replace the chosen destination after reset.
    exitNavigationRef.current = true;
    const final = realtimeMatch.finalResults;
    const finalResultVersion = typeof final?.resultVersion === "number" ? final.resultVersion : null;
    const exitAnalytics = {
      source,
      matchId: final?.matchId ?? realtimeMatch.matchId ?? null,
      matchType,
      mode: (realtimeMatch as { mode?: string | null }).mode ?? config?.mode ?? matchType,
      variant: realtimeMatch.variant ?? config?.matchType ?? null,
      resultVersion: finalResultVersion,
      hadFinalResults: Boolean(final),
      finalResultsAckSent: Boolean(final),
      stage,
    };
    if (source === "results_main_menu" || source === "party_results_main_menu") {
      trackResultsMainMenuClicked(exitAnalytics);
    }
    trackExitToPlayStarted(exitAnalytics);
    markExitToPlayPending(exitAnalytics);
    if (final) {
      socket.emit("match:final_results_ack", {
        matchId: final.matchId,
        resultVersion: final.resultVersion,
      });
      logger.info("Socket emit match:final_results_ack before exit", {
        matchId: final.matchId,
        resultVersion: final.resultVersion,
      });
    }
    resetRealtime();
    clearRankedMatchmaking();
    resetGameSession();
    if (source === "ranked_no_tickets" && !partner) router.replace("/play?mode=ranked");
    else if (source === "ranked_play_friends" && !partner) router.replace("/play/friend");
    else leaveGame("push");
  }, [
    router,
    partner,
    clearRankedMatchmaking,
    config?.matchType,
    config?.mode,
    leaveGame,
    matchType,
    realtimeMatch,
    resetGameSession,
    resetRealtime,
    socket,
    stage,
  ]);
  useEffect(() => { exitToPlayRef.current = exitToPlay; }, [exitToPlay]);

  const showRankedBootAbortNotice = useCallback(() => {
    const message = t("matchmaking.opponentNoShow");
    setRankedBootNotice({ id: `ranked-boot-abort-${Date.now()}`, message });
    toast.info(message);
  }, [t]);

  const recoverRankedBoot = useCallback(() => {
    if (rankedBootAbortHandledRef.current) return;
    rankedBootAbortHandledRef.current = true;
    showRankedBootAbortNotice();
    resetRealtime();
    clearRankedMatchmaking();
    markRankedQueueIntent("recovery");
    setStage("matchmaking");
  }, [clearRankedMatchmaking, resetRealtime, setStage, showRankedBootAbortNotice]);

  useEffect(() => {
    if (!rankedBootNotice) return;
    const timeoutId = window.setTimeout(() => {
      setRankedBootNotice(null);
    }, RANKED_BOOT_NOTICE_DISMISS_MS);
    return () => window.clearTimeout(timeoutId);
  }, [rankedBootNotice]);

  useEffect(() => {
    if (!isRankedCategoryStage) {
      rankedBootHadPairingRef.current = false;
      rankedBootAbortHandledRef.current = false;
      return;
    }
    if (hasActiveRankedPairingEvidence) {
      rankedBootHadPairingRef.current = true;
      rankedBootAbortHandledRef.current = false;
    }
  }, [hasActiveRankedPairingEvidence, isRankedCategoryStage]);

  useEffect(() => {
    if (lastRankedQueueLeftSeqRef.current === rankedQueueLeftSeq) return;
    lastRankedQueueLeftSeqRef.current = rankedQueueLeftSeq;
    if (
      rankedQueueLeftAt !== null &&
      rankedQueueLeftSource === "server_event" &&
      isRankedCategoryStage &&
      rankedBootHadPairingRef.current
    ) {
      queueMicrotask(recoverRankedBoot);
    }
  }, [
    isRankedCategoryStage,
    rankedQueueLeftAt,
    rankedQueueLeftSeq,
    rankedQueueLeftSource,
    recoverRankedBoot,
  ]);

  useEffect(() => {
    const previousSessionState = lastRankedBootSessionStateRef.current;
    lastRankedBootSessionStateRef.current = sessionState?.state ?? null;
    if (
      isRankedCategoryStage &&
      rankedBootHadPairingRef.current &&
      previousSessionState === "IN_ACTIVE_MATCH" &&
      sessionState !== null &&
      sessionState.state !== "IN_ACTIVE_MATCH"
    ) {
      queueMicrotask(recoverRankedBoot);
    }
  }, [isRankedCategoryStage, recoverRankedBoot, sessionState, sessionState?.state]);

  useEffect(() => {
    if (!isRankedBootPreparing || rankedBootAbortHandledRef.current) return;
    if (!rankedBootHadPairingRef.current) return;
    if (hasActiveRankedPairingEvidence) return;

    const pairingDied = sessionState !== null && sessionState.state !== "IN_ACTIVE_MATCH";
    if (!pairingDied) return;

    queueMicrotask(recoverRankedBoot);
  }, [
    hasActiveRankedPairingEvidence,
    isRankedBootPreparing,
    recoverRankedBoot,
    sessionState,
    sessionState?.state,
  ]);

  useEffect(() => {
    if (!isRankedBootPreparing) return;
    const timeoutId = window.setTimeout(() => {
      rankedBootAbortHandledRef.current = true;
      showRankedBootAbortNotice();
      exitToPlay("generic");
    }, RANKED_BOOT_TIMEOUT_MS);
    return () => window.clearTimeout(timeoutId);
  }, [exitToPlay, isRankedBootPreparing, showRankedBootAbortNotice]);

  useEffect(() => {
    const inviteCode = realtimeLobby?.inviteCode;
    if (
      stage !== "finalResults" ||
      matchType !== "friendly" ||
      !realtimeMatch.finalResults ||
      realtimeLobby?.status !== "waiting" ||
      !inviteCode
    ) {
      return;
    }

    exitNavigationRef.current = true;
    exitCompletedMatchToLobby();
    resetGameSession();
    router.push(`/friend/room/${inviteCode}?source=rematch`);
  }, [
    exitCompletedMatchToLobby,
    matchType,
    realtimeLobby?.inviteCode,
    realtimeLobby?.status,
    realtimeMatch.finalResults,
    resetGameSession,
    router,
    stage,
  ]);

  useEffect(() => {
    if (
      stage === "idle" &&
      !exitNavigationRef.current &&
      !realtimeMatch.finalResults &&
      !cancelledMatch
    ) {
      leaveGame("replace");
    }
  }, [cancelledMatch, realtimeMatch.finalResults, stage, leaveGame]);

  useEffect(() => {
    const isDeadMatchStage =
      stage === "showdown" ||
      stage === "roundIntro" ||
      stage === "playing" ||
      stage === "roundResult" ||
      stage === "roundTransition" ||
      stage === "finalResults";
    if (
      sessionState?.state !== "IDLE" ||
      !isDeadMatchStage ||
      realtimeMatch.matchId ||
      realtimeMatch.finalResults ||
      cancelledMatch
    ) {
      return;
    }
    resetRealtime();
    clearRankedMatchmaking();
    resetGameSession();
    leaveGame("replace");
  }, [
    cancelledMatch,
    clearRankedMatchmaking,
    leaveGame,
    realtimeMatch.finalResults,
    realtimeMatch.matchId,
    resetGameSession,
    resetRealtime,
    sessionState?.state,
    stage,
  ]);

  useEffect(() => {
    if (!partyDropout || realtimeMatch.finalResults) return;
    resetGameSession();
    leaveGame("replace");
  }, [partyDropout, realtimeMatch.finalResults, resetGameSession, leaveGame]);

  const realtimeMatchId = realtimeMatch?.matchId;
  const handleQuit = useCallback(() => {
    if (realtimeMatchId) {
      // Intentional exit: a trailing match:rejoin_available must not
      // auto-pull the user back into this match.
      useRealtimeMatchStore.getState().suppressAutoRejoin(realtimeMatchId);
      getSocket().emit("match:leave", { matchId: realtimeMatchId });
      logger.info("Socket emit match:leave", { matchId: realtimeMatchId });
    } else {
      logger.info("Socket emit match:leave skipped (missing matchId)");
    }
    exitToPlay("match_quit");
  }, [realtimeMatchId, exitToPlay]);

  const handleForfeit = useCallback(() => {
    if (realtimeMatchId) {
      useRealtimeMatchStore.getState().suppressAutoRejoin(realtimeMatchId);
      forfeitedMatchIdRef.current = realtimeMatchId;
      getSocket().emit("match:forfeit", { matchId: realtimeMatchId });
      logger.info("Socket emit match:forfeit", { matchId: realtimeMatchId });
    } else {
      logger.info("Socket emit match:forfeit skipped (missing matchId)");
    }
    // Keep the forfeiter on the game route and drop them into the same
    // "match settling" loading screen a normal match end shows. We do NOT
    // reset the realtime store or navigate away — doing so threw away the
    // incoming match:final_results and bounced the player to /play, where the
    // result only surfaced later as a badge they had to click. Moving to the
    // finalResults stage renders the LoadingScreen ("Updating rank…") until
    // match:final_results lands, then the full results screen with real RP.
    setStage("finalResults");
  }, [realtimeMatchId, setStage]);

  // Self-heal for a lost match:final_results after forfeit. Gated on the
  // forfeit intent ref — the finalResults stage is also entered on normal
  // match end, and a retry there would forfeit a legitimately completing
  // match. If the server's forfeit emit was lost in flight (restart,
  // transient error), nothing would ever arrive — re-emit match:forfeit,
  // which the server answers on a non-active match by replaying the stored
  // terminal results.
  const finalResultsArrived = Boolean(realtimeMatch.finalResults);
  useEffect(() => {
    if (stage !== "finalResults" || finalResultsArrived || !realtimeMatchId) return;
    if (forfeitedMatchIdRef.current !== realtimeMatchId) return;
    let attempts = 0;
    const intervalId = setInterval(() => {
      attempts += 1;
      if (attempts > 3) {
        clearInterval(intervalId);
        return;
      }
      getSocket().emit("match:forfeit", { matchId: realtimeMatchId });
      logger.info("Retrying match:forfeit for missing final results", {
        matchId: realtimeMatchId,
        attempt: attempts,
      });
    }, 6000);
    return () => clearInterval(intervalId);
  }, [stage, finalResultsArrived, realtimeMatchId]);

  const handleMatchmakingExit = useCallback(() => {
    if (matchType === "ranked") {
      useRankedMatchmakingStore.getState().markRankedCancelRequested();
      getSocket().emit("ranked:queue_leave");
      logger.info("Socket emit ranked:queue_leave");
      // A partner socket has no lobby commands; the queue leave closes its ranked lobby server-side.
      if (!partner) {
        getSocket().emit("lobby:leave");
        logger.info("Socket emit lobby:leave during ranked matchmaking cleanup");
      }
    } else {
      getSocket().emit("lobby:leave");
      logger.info("Socket emit lobby:leave");
    }
    exitToPlay("matchmaking_exit");
  }, [exitToPlay, matchType, partner]);

  const matchmakingDebugInfo = useMemo(
    () => ({
      socketConnected,
      socketId,
      sessionState: sessionState?.state ?? "NO_SESSION",
      activeMatchId: sessionState?.activeMatchId ?? null,
      waitingLobbyId: sessionState?.waitingLobbyId ?? null,
      queueSearchId: sessionState?.queueSearchId ?? null,
      rankedSearching,
      rankedSearchStartedAt,
      rankedSearchDurationMs,
      hasLobby: Boolean(realtimeLobby && realtimeLobby.status !== "closed"),
      hasMatch: Boolean(realtimeMatch.matchId),
      errorCode: realtimeError?.code ?? null,
    }),
    [
      rankedSearchDurationMs,
      rankedSearchStartedAt,
      rankedSearching,
      realtimeError?.code,
      realtimeLobby,
      realtimeMatch,
      sessionState?.activeMatchId,
      sessionState?.queueSearchId,
      sessionState?.state,
      sessionState?.waitingLobbyId,
      socketConnected,
      socketId,
    ]
  );

  if (cancelledMatch && partner) {
    return <>{partner.renderResult({ matchId: cancelledMatch.matchId, final: null, summary: null, cancelled: true })}</>;
  }

  const ticketOffer = ticketOfferOpen && !hasRankedTicket && (
    <RankedTicketOffer
      onClose={() => setTicketOfferOpen(false)}
      onPlayFriends={() => exitToPlay("ranked_play_friends")}
    />
  );
  if (cancelledMatch) {
    return (
      <>
        {ticketOffer}
        <CancelledMatchScreen
          ticketRefunded={cancelledMatch.ticketRefunded && !noTickets}
          onPlayAgain={matchType === "ranked" ? replayRanked : () => exitToPlay("generic")}
          onReturnToPlay={() => exitToPlay("generic")}
        />
      </>
    );
  }

  if (config?.mode === "training") {
    if (config.trainingGame === "auction") return <AuctionTrainingScreen onComplete={() => exitToPlay("training_complete")} />;
    if (config.trainingGame === "grid") return <GridTrainingScreen onComplete={() => exitToPlay("training_complete")} />;
    return <TrainingMatchScreen onComplete={() => exitToPlay("training_complete")} />;
  }

  if (stage === "idle" && !showingFinalResultsFromReplay) {
    return <LoadingScreen />;
  }

  if (isMultiplayer || showingFinalResultsFromReplay) {
    if (stage === "matchmaking") {
      // Friendly matches skip matchmaking — match data arrives before navigation.
      // Show bouncing ball instead of the map/searching screen for that brief transition frame.
      if (realtimeMatch.matchId) {
        return <LoadingScreen />;
      }
      return (
        <MatchmakingMapScreen
          matchType={matchType}
          rankedSearchDurationMs={rankedSearchDurationMs}
          rankedSearchStartedAt={rankedSearchStartedAt}
          rankedFoundOpponent={rankedFoundOpponent}
          notice={rankedBootNotice}
          selfUsername={player.username}
          selfAvatarCustomization={player.avatarCustomization}
          debugInfo={matchmakingDebugInfo}
          onCancel={handleMatchmakingExit}
          onRestart={handleMatchmakingExit}
        />
      );
    }

    if (stage === "categoryBlocking") {
      return <RankedCategoryBlockingScreen />;
    }

    if (stage === "playing") {
      if (isPartyQuizMatch) {
        return (
          <RealtimePartyQuizScreen
            onQuit={handleQuit}
            onForfeit={handleForfeit}
            mobileStandingsPlacement="leader-pill"
          />
        );
      }

      // Resolve opponent country from match/matchmaking data so the halftime
      // avatars can show the flag badge (same derivation as showdown).
      const playingOppInfo = realtimeMatch?.opponent ?? rankedFoundOpponent;
      const playingOppGeo = playingOppInfo?.geo && typeof playingOppInfo.geo === 'object' ? playingOppInfo.geo : null;
      const playingOppCountryCode =
        playingOppInfo?.countryCode
        ?? playingOppInfo?.country
        ?? playingOppGeo?.countryCode
        ?? playingOppGeo?.country_code
        ?? null;

      return (
        <RealtimePossessionMatchScreen
          playerAvatar={playerGameAvatar}
          playerAvatarCustomization={authUser?.avatar_customization ?? player.avatarCustomization}
          playerUsername={player.username}
          opponentAvatar={opponentGameAvatar}
          opponentAvatarCustomization={opponent.avatarCustomization}
          opponentUsername={opponent.username}
          playerCountryCode={authUser?.country ?? null}
          opponentCountryCode={playingOppCountryCode}
          playerFavoriteClub={authUser?.favorite_club ?? null}
          playerRankPoints={
            rankedProfile?.placementStatus === 'placed'
              ? (rankedProfile?.rp ?? player.rankPoints)
              : 0
          }
          opponentRankPoints={parseRp(playingOppInfo?.rp) ?? 0}
          matchType={matchType === "ranked" ? "ranked" : "friendly"}
          onQuit={handleQuit}
          onForfeit={handleForfeit}
        />
      );
    }

    if (stage === "finalResults" || showingFinalResultsFromReplay) {
      const final = realtimeMatch.finalResults;
      if (!isPartyQuizMatch && !final) {
        return (
          <LoadingScreen
            text={matchType === "ranked" ? t("possession.updatingRank") : t("possession.finalizingResults")}
          />
        );
      }
      const unlockedAchievements = selfUserId
        ? final?.unlockedAchievements?.[selfUserId] ?? []
        : [];
      if (isPartyQuizMatch && final) {
        return (
          <PartyQuizResultsScreen
            showStadium
            finalResults={final}
            participants={realtimeMatch?.participants ?? []}
            selfUserId={selfUserId}
            unlockedAchievements={unlockedAchievements}
            preMatchProgression={stableProgression}
            rewards={partyRewards}
            onPlayAgain={() => {
              if (!realtimeMatch?.matchId) {
                logger.warn("Play Again clicked for friendly party quiz without an active match id");
                return;
              }
              socket.emit("match:play_again", { matchId: realtimeMatch.matchId });
              logger.info("Socket emit match:play_again", { matchId: realtimeMatch.matchId });
            }}
            onMainMenu={() => {
              exitToPlay("party_results_main_menu");
            }}
          />
        );
      }

      const myStats = selfUserId && final ? final.players[selfUserId] : undefined;
      const opponentEntry = selfUserId && final
        ? Object.entries(final.players).find(([userId]) => userId !== selfUserId)
        : undefined;
      const opponentStats = opponentEntry?.[1];
      const finalOpponentUserId = opponentEntry?.[0] ?? opponent.id;
      const opponentParticipant = realtimeMatch?.participants?.find((participant) => participant.userId === finalOpponentUserId)
        ?? realtimeMatch?.participants?.find((participant) => participant.userId !== selfUserId);
      const opponentRankPoints = parseRp(
        realtimeMatch?.opponent?.rp
        ?? rankedFoundOpponent?.rp
        ?? opponentParticipant?.rankPoints
      );

      // Regulation goals are 0 when the match went to penalty shootout. To
      // avoid the "0:0 VICTORY" confusion, include penalty goals in the
      // displayed score whenever penalties decided it.
      const wentToPenalties = (final?.winnerDecisionMethod === 'penalty_goals' || final?.winnerDecisionMethod === 'draw')
        || (myStats?.penaltyGoals ?? 0) > 0
        || (opponentStats?.penaltyGoals ?? 0) > 0;
      const playerDisplayScore = (myStats?.goals ?? 0)
        + (wentToPenalties ? (myStats?.penaltyGoals ?? 0) : 0);
      const opponentDisplayScore = (opponentStats?.goals ?? 0)
        + (wentToPenalties ? (opponentStats?.penaltyGoals ?? 0) : 0);
      const knownQuestionCount = realtimeMatch?.questions
        ? Math.max(0, ...Object.keys(realtimeMatch.questions).map((key) => Number(key) + 1).filter(Number.isFinite))
        : 0;
      const firstPositiveQuestionCount = [
        final?.totalQuestions,
        realtimeMatch.currentQuestionTotal,
      ].find((value): value is number => typeof value === 'number' && value > 0);
      const totalQuestionsPlayed = firstPositiveQuestionCount
        ?? Math.max(knownQuestionCount, POSSESSION_TOTAL_QUESTIONS_FALLBACK);

      // Per-question dot strip: read the correctness flags captured by
      // round_result for each qIndex. `undefined` → not yet reached (renders
      // as a hollow yellow ring in the strip).
      const toResult = (v: boolean | undefined): 'correct' | 'wrong' | null =>
        v === undefined ? null : v ? 'correct' : 'wrong';
      const buildQuestionResults = (
        userId: string | undefined,
        readLocalFlag: (qIndex: number) => boolean | undefined
      ): Array<'correct' | 'wrong' | null> => {
        const finalResults = userId ? final?.questionResults?.[userId] : undefined;
        return Array.from({ length: totalQuestionsPlayed }, (_, i) => (
          finalResults?.[i] ?? toResult(readLocalFlag(i))
        ));
      };
      const playerQuestionResults = buildQuestionResults(selfUserId, (i) =>
        realtimeMatch?.questions?.[i]?.selfIsCorrect
      );
      const opponentQuestionResults = buildQuestionResults(finalOpponentUserId, (i) =>
        realtimeMatch?.questions?.[i]?.opponentIsCorrect
      );

      const matchSummary: MatchResultSummary = {
        selfUserId,
        playerUsername: player.username,
        playerAvatar: playerGameAvatar,
        playerAvatarCustomization: authUser?.avatar_customization ?? player.avatarCustomization,
        opponentUsername: opponent.username,
        opponentAvatar: opponentGameAvatar,
        opponentAvatarCustomization: opponent.avatarCustomization,
        playerScore: playerDisplayScore,
        opponentScore: opponentDisplayScore,
        playerCorrect: myStats?.correctAnswers ?? 0,
        opponentCorrect: opponentStats?.correctAnswers ?? 0,
        totalQuestions: totalQuestionsPlayed,
        playerQuestionResults,
        opponentQuestionResults,
        finalWinnerId: final?.winnerId,
        isDraw: final?.isDraw,
        winnerDecisionMethod: final?.winnerDecisionMethod ?? null,
      };

      if (partner && !isPartyQuizMatch) {
        const cancelled = final?.cancelledNoContest === true;
        return (
          <>
            {partner.renderResult({
              matchId: final?.matchId ?? null,
              final,
              summary: cancelled ? null : matchSummary,
              cancelled,
            })}
          </>
        );
      }

      return (
        <>
          {ticketOffer}
        <RealtimeResultsScreen
          afterActionsSlot={<ManualAdSlot placement="results" />}
          {...matchSummary}
          matchType={matchType}
          cancelledNoContest={final?.cancelledNoContest === true}
          preMatchRp={stableRankedProfile?.placementStatus === 'placed' ? stableRankedProfile.rp : undefined}
          opponentId={finalOpponentUserId}
          opponentRankPoints={opponentRankPoints ?? null}
          rankedOutcome={final?.rankedOutcome ?? null}
          preMatchRankedProfile={stableRankedProfile}
          preMatchProgression={stableProgression}
          unlockedAchievements={unlockedAchievements}
          playAgainDisabled={playAgainDisabled}
          playAgainHint={playAgainHint}
          ticketsOff={noTickets}
          winStreakCount={
            winStreakExperimentVariant === 'test' ? eligibleWinStreakCount : null
          }
          onPlayAgain={async () => {
            if (matchType === "ranked") {
              trackRankedPlayAgainClicked({
                matchId: final?.matchId ?? realtimeMatch.matchId ?? null,
                matchType,
                mode: (realtimeMatch as { mode?: string | null }).mode ?? config?.mode ?? matchType,
                stage,
                cachedTickets: storeWallet?.tickets ?? null,
                walletFetching,
                playAgainDisabled,
                winStreakExperimentVariant,
                winStreakCount: eligibleWinStreakCount,
              });
              return replayRanked();
            }
            if (!realtimeMatch.matchId) {
              logger.warn("Play Again clicked for friendly without an active match id");
              return;
            }
            socket.emit("match:play_again", { matchId: realtimeMatch.matchId });
            logger.info("Socket emit match:play_again", { matchId: realtimeMatch.matchId });
          }}
          onMainMenu={() => {
            if(matchType==='ranked' && selfUserId && resultMatchId && !finalResults?.cancelledNoContest) {
              markSeason3Return(selfUserId,resultMatchId);
            }
            exitToPlay("results_main_menu");
          }}
        />
        </>
      );
    }
  }

  if (stage === "showdown") {
    const oppInfo = realtimeMatch?.opponent ?? rankedFoundOpponent;
    const isPlaced = rankedProfile?.placementStatus === 'placed';
    const playerRankPoints = isPlaced ? (rankedProfile?.rp ?? player.rankPoints) : undefined;
    const opponentRankPoints = parseRp(oppInfo?.rp);
    const showdownOpponentUsername = oppInfo?.username ?? opponent.username;
    const opponentIsAi = isAiOpponentInfo(oppInfo);
    const showdownOpponentAvatar = resolveAvatarUrl(
      oppInfo?.avatarUrl ?? opponent.avatar);
    // Extract opponent country from various possible fields
    const oppGeo = oppInfo?.geo && typeof oppInfo.geo === 'object' ? oppInfo.geo : null;
    const oppCountry = oppInfo?.country ?? oppGeo?.country ?? oppGeo?.countryName ?? oppGeo?.country_name;
    const oppCountryCode = oppInfo?.countryCode ?? oppGeo?.countryCode ?? oppGeo?.country_code;
    return (
      <ShowdownScreen
        matchType={showdownType}
        playerUsername={player.username}
        playerAvatar={playerGameAvatar}
        opponentUsername={showdownOpponentUsername}
        opponentAvatar={showdownOpponentAvatar}
        onComplete={() => setStage("roundIntro")}
        playerInfo={{
          username: player.username,
          avatar: playerGameAvatar,
          avatarCustomization: authUser?.avatar_customization ?? player.avatarCustomization,
          rankPoints: playerRankPoints ?? 0,
          level: player.level,
          tier: tierFromRp(playerRankPoints ?? 0),
          country: authUser?.country ?? undefined,
          countryCode: authUser?.country ?? undefined,
          favoriteClub: authUser?.favorite_club ?? null,
          recentForm: realtimeMatch?.myRecentForm,
        }}
        opponentInfo={oppInfo ? {
          username: oppInfo.username,
          avatar: showdownOpponentAvatar,
          avatarCustomization: oppInfo.avatarCustomization,
          ballId: oppInfo.ballId,
          rankPoints: opponentRankPoints ?? 0,
          tier: tierFromRp(opponentRankPoints ?? 0),
          country: oppCountry,
          countryCode: oppCountryCode,
          flag: oppInfo.flag,
          favoriteClub: oppInfo.favoriteClub ?? null,
          recentForm: oppInfo.recentForm,
          pingMs: oppInfo.pingMs,
          isAi: opponentIsAi,
        } : undefined}
      />
    );
  }

  return <LoadingScreen />;
}
