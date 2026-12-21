import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import { getSocket } from "@/lib/realtime/socket-client";
import type { FriendsCommand, FriendsResult, FriendPreset } from "@/lib/realtime/friend-chat.types";
import type { ErrorPayload, LobbyChallengeCreatedPayload } from "@/lib/realtime/socket.types";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import { trackChallengeInviteSent } from "@/lib/analytics/game-events";
import { queryKeys } from "@/lib/queries/queryKeys";

function subscribe(listener: () => void) {
  const socket = getSocket();
  socket.on("connect", listener).on("disconnect", listener);
  document.addEventListener("visibilitychange", listener);
  return () => {
    socket.off("connect", listener).off("disconnect", listener);
    document.removeEventListener("visibilitychange", listener);
  };
}

async function command(cmd: FriendsCommand) {
  const socket = getSocket();
  if (!socket.connected) throw Error("Disconnected");
  const result: FriendsResult = await socket.timeout(5000).emitWithAck("friends:command", cmd);
  if (!result.ok) throw Error(result.error);
  return result;
}

export function useSocketVisible() {
  return useSyncExternalStore(subscribe, () => getSocket().connected && !document.hidden, () => false);
}

/**
 * Each friend's presence, shared by the friends panel and the Friends page (one cache entry, one fetcher). Only
 * the caller that passes `poll` refreshes it on a timer; every caller refetches when the roster changes.
 */
export function useFriendActivity(viewer: string | null | undefined, rosterVersion: number, poll: boolean) {
  const client = useQueryClient();
  const visible = useSocketVisible();
  const list = useQuery({
    queryKey: ["friend-activity", viewer],
    enabled: visible && !!viewer && !!rosterVersion,
    refetchInterval: poll ? 30_000 : false,
    staleTime: 0,
    retry: 1,
    gcTime: 0,
    queryFn: async () => {
      const result = await command({ op: "list" });
      if (!("friends" in result)) throw Error("Invalid activity");
      return result.friends;
    },
  });
  useEffect(() => {
    if (rosterVersion)
      void client.invalidateQueries({ queryKey: ["friend-activity", viewer] }, { cancelRefetch: false });
  }, [rosterVersion, client, viewer]);
  return { list, visible };
}

export function useLiveFriends(viewer: string, peer: string | null, rosterVersion: number) {
  const client = useQueryClient();
  const { t } = useLocale();
  const { list, visible } = useFriendActivity(viewer, rosterVersion, true);
  const unread = list.data?.find((row) => row.friendId === peer)?.unread;
  const history = useQuery({
    queryKey: ["friend-thread", viewer, peer],
    enabled: visible && !!peer && list.data?.some((a) => a.friendId === peer) === true,
    staleTime: 0,
    retry: 1,
    gcTime: 0,
    queryFn: async () => {
      const result = await command({ op: "history", friendId: peer! });
      if (!("messages" in result)) throw Error("Invalid history");
      return result.messages;
    },
  });
  useEffect(() => {
    const socket = getSocket();
    let refresh: ReturnType<typeof setTimeout> | undefined;
    const changed = (event: { friendId: string; read?: boolean }) => {
      if (document.hidden) return;
      if (!event.read && event.friendId === peer) {
        void client.invalidateQueries({ queryKey: ["friend-thread", viewer, peer] });
      }
      // Coalesce a burst of replies and the following receipt into one presence refresh.
      if (!refresh)
        refresh = setTimeout(() => {
          refresh = undefined;
          void client.invalidateQueries({ queryKey: ["friend-activity", viewer] });
        }, 150);
    };
    socket.on("friends:changed", changed);
    return () => {
      socket.off("friends:changed", changed);
      if (refresh) {
        clearTimeout(refresh);
        void client.invalidateQueries({ queryKey: ["friend-activity", viewer] });
      }
    };
  }, [client, peer, viewer]);
  const through = history.data?.findLast((row) => row.from === peer)?.id;
  useEffect(() => {
    if (
      visible &&
      unread &&
      peer &&
      !history.isFetching &&
      !history.isError &&
      history.dataUpdatedAt < list.dataUpdatedAt
    ) {
      void client.invalidateQueries({ queryKey: ["friend-thread", viewer, peer] });
    }
  }, [
    client,
    peer,
    viewer,
    visible,
    unread,
    history.isFetching,
    history.isError,
    history.dataUpdatedAt,
    list.dataUpdatedAt,
  ]);
  useEffect(() => {
    if (!visible || !peer || !through || !unread) return;
    void command({ op: "read", friendId: peer, through }).catch(() => {
      // A missed receipt is retried on the next presence refresh or reconnect.
    });
  }, [peer, visible, through, unread, list.dataUpdatedAt]);
  useEffect(() => {
    if (history.error?.message === "forbidden") {
      void client.invalidateQueries({ queryKey: queryKeys.social.friends() });
    }
  }, [client, history.error]);
  const send = useMutation({
    mutationFn: (data: { friendId: string; preset: FriendPreset }) => command({ op: "send", ...data }),
    retry: false,
    onSuccess: async (_, data) => {
      const thread = { queryKey: ["friend-thread", viewer, data.friendId] };
      // Also cancel an initial, data-less request that predates the send.
      await client.cancelQueries(thread);
      await client.invalidateQueries(thread);
    },
    onError: () => toast.error(t("errors.INTERNAL_ERROR")),
  });
  return { list, history, send, visible };
}

export function useInviteFriend(existingLobbyId: string | undefined, onInvited: (code: string) => void) {
  const invites = useRealtimeMatchStore((s) => s.sentChallenges);
  const sent = invites.filter((item) => item.lobbyId === existingLobbyId).map((item) => item.toUserId);
  const { t } = useLocale();
  const [pending, setPending] = useState<string | null>(null);
  const inSession = useRealtimeMatchStore((s) =>
    Boolean(
      s.lobby ||
      s.sessionState?.openLobbyIds.length ||
      s.sessionState?.activeMatchId ||
      s.sessionState?.activeDuel ||
      s.sessionState?.queueSearchId,
    ),
  );
  // The server sends lobby:state before challenge_created. Keep the room we
  // invited from, since the live roster can already show us as the new host.
  const target = useRef<{ user: string; room?: string } | null>(null);
  useEffect(() => {
    const socket = getSocket();
    function reset() {
      if (target.current && !target.current.room) {
        useRealtimeMatchStore.getState().clearLobbyBannerSuppression();
      }
      target.current = null;
      setPending(null);
    }
    function created(payload: LobbyChallengeCreatedPayload) {
      const request = target.current;
      if (!request || request.user !== payload.toUserId) return;
      if (request.room && request.room !== payload.lobbyId) return;
      target.current = null;
      setPending(null);
      // Never reopen a room the host left while the invitation was in flight.
      const current = useRealtimeMatchStore.getState().lobby;
      if (
        request.room &&
        (current?.lobbyId !== request.room ||
          current.status !== "waiting" ||
          request.room !== existingLobbyId)
      )
        return;
      useRealtimeMatchStore.getState().recordSentChallenge({
        lobbyId: payload.lobbyId,
        toUserId: payload.toUserId,
        invitationId: payload.invitationId,
        expiresAt: Date.now() + 5 * 60_000,
      });
      onInvited(payload.inviteCode);
    }
    function failed(error: ErrorPayload) {
      if (
        !target.current ||
        !(error.code.startsWith("LOBBY_CHALLENGE") || error.code === "TRANSITION_IN_PROGRESS")
      )
        return;
      reset();
      toast.error(t("socialScreen.challengeFailed"));
    }
    socket.on("lobby:challenge_created", created).on("error", failed).on("disconnect", reset);
    return () => {
      socket.off("lobby:challenge_created", created).off("error", failed).off("disconnect", reset);
    };
  }, [existingLobbyId, onInvited, t]);
  useEffect(() => {
    if (!pending) return;
    const timeout = setTimeout(() => {
      if (!target.current) return;
      if (!target.current.room) useRealtimeMatchStore.getState().clearLobbyBannerSuppression();
      target.current = null;
      setPending(null);
      toast.error(t("socialScreen.challengeFailed"));
    }, 12000);
    return () => clearTimeout(timeout);
  }, [pending, t]);
  return {
    pending,
    inSession,
    sent,
    invite(id: string) {
      const socket = getSocket();
      if (target.current || (inSession && !existingLobbyId) || !socket.connected) return;
      target.current = { user: id, room: existingLobbyId };
      if (!existingLobbyId) useRealtimeMatchStore.getState().suppressLobbyBanner(12000, "challenge");
      setPending(id);
      trackChallengeInviteSent(id);
      if (existingLobbyId) socket.emit("lobby:invite_friend", { toUserId: id, existingLobbyId });
      else socket.emit("lobby:challenge", { toUserId: id, requireIdle: true });
    },
  };
}
