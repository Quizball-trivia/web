"use client";

import { lobbyErrorKey } from "@/lib/lobby/lobbyErrors";
import { LobbyHubLayout } from "@/features/social/LobbyHubLayout";
import { SocialNavigation } from "@/features/social/SocialNavigation";
import { useIncomingFriendRequestCount } from "@/lib/queries/social.queries";
import { useEnsureGuestPrincipal } from "@/lib/realtime/realtime-principal";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LobbyBrowsePanel } from "./components/LobbyBrowsePanel";
import { CreateJoinPanel } from "./components/CreateJoinPanel";
import { AlreadyInLobbyModal } from "./components/AlreadyInLobbyModal";
import { useRealtimeConnection } from "@/lib/realtime/useRealtimeConnection";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import { useQueryClient } from "@tanstack/react-query";
import { lobbiesKeys } from "@/lib/queries/lobbies.queries";
import { toast } from "sonner";
import { logger } from "@/utils/logger";
import { useLocale } from "@/contexts/LocaleContext";
import { useLobbyCommandMachine } from "./hooks/useLobbyCommandMachine";

function LobbyNavigation() {
  const { data: count = 0 } = useIncomingFriendRequestCount();
  return <SocialNavigation active="rooms" incomingCount={count} />;
}

export function FriendMatchHubPage() {
  const { t, locale } = useLocale();
  useEnsureGuestPrincipal(locale);
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab");
  const initialAction = tab === "create" || tab === "join" ? tab : null;

  const principal = useRealtimePrincipal();
  const realtimeSelfUserId = principal.userId;
  const queryClient = useQueryClient();

  // Realtime connection (members and resolved guests alike)
  useRealtimeConnection({ enabled: principal.kind !== "none", selfUserId: realtimeSelfUserId });

  const lobby = useRealtimeMatchStore((state) => state.lobby);
  const sessionState = useRealtimeMatchStore((state) => state.sessionState);
  const error = useRealtimeMatchStore((state) => state.error);
  const clearRealtimeError = useRealtimeMatchStore((state) => state.clearError);

  const [isNavigatingToRoom, setIsNavigatingToRoom] = useState(false);
  const [roomNavigationSource, setRoomNavigationSource] = useState<
    "create" | "manual_code" | "public_lobby" | null
  >(null);
  const lobbyCommands = useLobbyCommandMachine();
  const { joinByCode, reset: resetLobbyCommand } = lobbyCommands;
  const isJoiningCode = lobbyCommands.isJoining ? lobbyCommands.state.targetInviteCode : null;

  const resetJoiningCodeState = useCallback(() => {
    resetLobbyCommand();
  }, [resetLobbyCommand]);

  const resetJoinNavigationState = useCallback(() => {
    resetJoiningCodeState();
    setIsNavigatingToRoom(false);
    setRoomNavigationSource(null);
  }, [resetJoiningCodeState]);

  useEffect(() => {
    // Prevent stale realtime errors from previous routes from flashing lobby UI in this screen.
    clearRealtimeError();
  }, [clearRealtimeError]);

  // Only treat CORRUPT_MULTI_STATE as a recovery scenario.
  // sessionState === null just means the first session:state event hasn't arrived yet — normal loading, not an error.
  const isSessionRecovering = sessionState?.state === "CORRUPT_MULTI_STATE";
  const isSessionTransitioning = Boolean(
    error?.code === "TRANSITION_IN_PROGRESS" || sessionState?.state === "IN_QUEUE",
  );

  const handleActionTriggered = (source: "create" | "manual_code" | "public_lobby") => {
    clearRealtimeError();
    setRoomNavigationSource(source);
    setIsNavigatingToRoom(true);
  };

  // Navigate to lobby when lobby state is received (successful join/create),
  // BUT only if we explicitly initiated navigation.
  useEffect(() => {
    if (lobby?.inviteCode && isNavigatingToRoom) {
      resetLobbyCommand();
      const source = roomNavigationSource ?? "manual_code";
      router.push(`/friend/room/${lobby.inviteCode}?source=${source}`);
      // Reset navigation state after push so a re-run doesn't strand the flag.
      // Deferred out of the synchronous effect body to avoid a cascading render.
      queueMicrotask(() => setIsNavigatingToRoom(false));
      return;
    }

    // Safety fallback: if we are verifying "Already In Lobby", we don't redirect.
  }, [lobby, resetLobbyCommand, roomNavigationSource, router, isNavigatingToRoom]);

  const handleJoinPublic = (inviteCode: string) => {
    const currentCode = lobby?.inviteCode?.toUpperCase() ?? null;
    const targetCode = inviteCode.toUpperCase();
    if (currentCode === targetCode) {
      router.push(`/friend/room/${targetCode}?source=public_lobby`);
      return;
    }

    handleActionTriggered("public_lobby");
    const joiningToast = toast.info(t("friend.toastJoiningCode", { code: targetCode }));
    void joinByCode(targetCode).then((result) => {
      toast.dismiss(joiningToast);
      if (!result) {
        resetJoinNavigationState();
        return;
      }
      if (result.ok) {
        // Route straight from the ack — the join result carries the invite
        // code, so we don't have to wait on the lobby:state store update
        // (which won't re-fire the navigation effect if the store was already
        // populated, leaving the button doing nothing).
        resetJoinNavigationState();
        router.push(`/friend/room/${result.inviteCode}?source=public_lobby`);
        return;
      }
      if (["LOBBY_NOT_FOUND", "LOBBY_GAME_STARTED", "LOBBY_ENDED"].includes(result.code)) {
        void queryClient.invalidateQueries({ queryKey: lobbiesKeys.public() });
        toast.error(
          t(
            result.code === "LOBBY_GAME_STARTED"
              ? "friend.inviteInProgressDescription"
              : result.code === "LOBBY_ENDED"
                ? "friend.inviteEndedTitle"
                : "friend.toastLobbyClosed",
          ),
        );
      } else {
        toast.error(t(lobbyErrorKey(result.code, "join")));
      }
      resetJoinNavigationState();
    });
  };

  // Clear joining state if error occurs
  useEffect(() => {
    if (lobby?.inviteCode && isNavigatingToRoom) {
      queueMicrotask(resetJoiningCodeState);
    }
  }, [isNavigatingToRoom, lobby?.inviteCode, resetJoiningCodeState]);

  useEffect(() => {
    if (error) {
      if (isNavigatingToRoom || isJoiningCode) {
        clearRealtimeError();
        return;
      }

      logger.warn("Friend hub observed realtime error", {
        code: error.code,
        message: error.message,
        meta: error.meta ?? null,
        isNavigatingToRoom,
        isJoiningCode,
        lobbyCode: lobby?.inviteCode ?? null,
      });
      queueMicrotask(resetJoinNavigationState);
      clearRealtimeError();
    }
  }, [clearRealtimeError, error, isJoiningCode, isNavigatingToRoom, lobby?.inviteCode, resetJoinNavigationState]);

  return (
    <LobbyHubLayout
      header={
        principal.kind === "member" ? (
          <LobbyNavigation />
        ) : (
          <h1 className="py-4 font-poppins text-2xl font-bold uppercase text-white">{t("navigation.lobbies")}</h1>
        )
      }
      actions={
        <CreateJoinPanel
          initialAction={initialAction}
          disabled={!!isJoiningCode}
          onActionTriggered={handleActionTriggered}
          onFailure={resetJoinNavigationState}
        />
      }
    >
      {(isSessionRecovering || isSessionTransitioning) && (
        <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {isSessionRecovering ? t("friendHub.sessionRecovering") : t("friendHub.sessionTransitioning")}
        </div>
      )}

      <div className="min-h-[400px] pb-6">
        <LobbyBrowsePanel onJoin={handleJoinPublic} isJoiningCode={isJoiningCode} />
      </div>

      {/* Error Modal */}
      <AlreadyInLobbyModal currentLobbyCode={lobby?.inviteCode ?? null} />
    </LobbyHubLayout>
  );
}
